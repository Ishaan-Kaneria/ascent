"use strict";
/* Deterministic planner shared by the offline dashboard and AI conversation. */
const Coach = (() => {
  const DAY = 86400000;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const label = p => p.plat === "CF" ? p.id : p.name;

  // An official badge is stronger evidence than a guessed rating cutoff.
  function goals(D) {
    const profile = D.leetcode.profile;
    const cf = D.me.cf_rating;
    const next = [1200, 1400, 1600, 1900, 2100, 2300, 2400, 2600, 3000, D.target]
      .filter(x => x <= D.target && x > (cf ?? 0)).sort((a, b) => a - b)[0];
    return {
      cf, target: D.target, next,
      rating: profile?.contest_rating ?? D.me.lc_rating,
      top: profile?.top_percentage, badge: profile?.badge,
      guardian: profile?.badge?.toLowerCase() === "guardian"
    };
  }

  // Only change settings on an explicit local request. AI text never changes app state.
  function parse(text, tags) {
    const s = text.toLowerCase();
    const patch = {};
    const time = s.match(/\b(\d{1,3})\s*(min(?:ute)?s?|m|hours?|hrs?|h)\b/);
    if (time) patch.minutes = clamp(+time[1] * (time[2][0] === "h" ? 60 : 1), 10, 240);
    if (/\b(tired|sleepy|light|drained|exhausted|overwhelmed|burnt out|low energy)\b/.test(s)) patch.energy = "Light";
    else if (/\b(push|harder|intense|high energy|stretch)\b/.test(s)) patch.energy = "Push";
    else if (/\b(steady|normal|regular)\b/.test(s)) patch.energy = "Steady";
    const cf = /\b(cf|codeforces)\b/.test(s), lc = /\b(lc|leetcode)\b/.test(s);
    if ((cf && lc) || /\b(both|mixed|mix)\b/.test(s)) patch.platform = "Both";
    else if (cf || lc) patch.platform = cf ? "CF" : "LC";
    const words = " " + s.replace(/dynamic programming/g, "dp").replace(/[^a-z0-9 ]/g, " ") + " ";
    const tag = [...tags].sort((a, b) => b.length - a.length).find(t => words.includes(" " + t + " "));
    if (tag && patch.platform !== "LC") {
      patch.topic = tag;
      patch.platform ||= "CF";
    } else if (/\b(any topic|auto|all topics)\b/.test(s)) patch.topic = "";
    return patch;
  }

  function plan(D, problems, byPid, prefs, logs, today, now = Date.now(), timer = null, practice = null) {
    const { platform, energy, topic } = prefs;
    const last = new Map(logs.map(x => [x.pid, x]));
    const trader = prefs.track === "trader" && practice;
    const spent = logs.filter(x => x.day === today).reduce((n, x) => n + x.minutes, practice?.minutes || 0);
    let left = Math.max(0, prefs.minutes - spent);
    const items = [], contests = new Set();
    const allowed = p => p && !p.special && (platform === "Both" || p.plat === platform)
      && (!topic || p.plat === "LC" || p.tags.includes(topic));
    function add(p, minutes, reason, review = false) {
      items.push({ p, minutes, reason, review });
      if (p.cid) contests.add(p.cid);
      left -= minutes;
    }
    // Pin a running attempt even if a live verdict arrives or the filters change.
    if (timer && byPid[timer.pid]) {
      const p = byPid[timer.pid];
      add(p, timer.minutes, p.status === "solved" && !timer.review
        ? "Accepted! Log how it went to finish the timer."
        : "Timer running. Choose an outcome when you finish.", timer.review);
      left = Math.max(0, left);
    }
    // Reserve up to ten minutes once, leaving short coding sessions intact.
    const reserved = trader && trader.answered < 5 && prefs.minutes >= 30
      ? Math.max(0, Math.min(10 - trader.minutes, left - 10)) : 0;
    left -= reserved;
    // A check-in supersedes a stale review in the downloaded queue.
    const retry = [...last.values()].find(x => x.outcome !== "Clean" && now - x.at >= DAY && allowed(byPid[x.pid]));
    const queue = D.reviews.filter(x => !last.has(x.pid) && allowed(byPid[x.pid]) &&
      !(byPid[x.pid].status === "solved" && x.reason === "attempted, not solved"));
    const due = queue.find(x => byPid[x.pid].rating >= D.me.level) || queue[0];
    if (!items.length && left >= 10 && (retry || due) && !logs.some(x => x.day === today && x.review)) {
      const p = byPid[(retry || due).pid];
      add(p, Math.min(left, left < 35 ? left : 20), retry
        ? "You logged “" + retry.outcome + "”. Rebuild the key idea from memory."
        : "Due for review · " + due.reason + ". Try it without notes.", true);
    }
    const recent = logs.filter(x => now - x.at < 14 * DAY);
    const latest = recent.at(-1);
    const previous = items[0]?.p.plat || latest?.pid.slice(0, 2);
    const start = previous === "CF" ? "LC" : "CF";
    const platforms = platform === "Both" ? [start, start === "CF" ? "LC" : "CF"] : [platform];
    const base = { CF: D.me.level, LC: Math.round(goals(D).rating ?? D.leetcode.level) };
    const candidates = problems.filter(p => allowed(p) && !p.status && !last.has(p.pid)
      && p.rating && p.rating >= base[p.plat] && p.rating <= base[p.plat] + 400
      && (p.plat !== "CF" || p.cid >= D.min_contest_id));
    const focus = topic ? [topic] : D.me.weak;
    const interviewTags = trader && !topic ? trader.tags : [];
    const slot = { Light: 25, Steady: 40, Push: 50 }[energy];
    let turn = 0;
    while (left >= 10) {
      let found = false;
      for (let i = 0; i < platforms.length; i++) {
        const plat = platforms[(turn + i) % platforms.length];
        const results = recent.filter(x => x.pid.startsWith(plat + ":")).slice(-2);
        const ease = results.length > 0 && results.at(-1).outcome !== "Clean";
        const raise = results.length === 2 && results.every(x => x.outcome === "Clean");
        const delta = energy === "Light" || ease ? 0 : (energy === "Push" ? 250 : 100) + (raise ? 100 : 0);
        const want = base[plat] + delta;
        let best, high = -Infinity;
        for (const p of candidates) {
          if (p.plat !== plat || contests.has(p.cid) || items.some(x => x.p.pid === p.pid)) continue;
          const hit = p.tags.some(t => focus.includes(t));
          const match = interviewTags.findIndex(t => p.tags.includes(t));
          const bonus = match === 0 ? 85 : match > 0 ? 45 : 0;
          const score = -Math.abs(p.rating - want) + (hit ? 70 : 0) + bonus - (p.source === "estimated" ? 25 : 0);
          if (score > high) { best = p; high = score; }
        }
        if (!best) continue;
        const tag = focus.find(t => best.tags.includes(t));
        const link = interviewTags.find(t => best.tags.includes(t));
        const reason = ease ? "Consolidate after your last " + plat + " check-in."
          : raise && energy !== "Light" ? "Two clean " + plat + " attempts. Try a step up."
          : link ? "Quant practice · " + link + ". Explain your assumptions before coding."
          : tag ? (topic ? "Your focus" : "Priority topic") + " · " + tag + "."
          : plat === "LC" ? "Practice contest pacing. Write down the complexity first."
          : "State the invariant before you code.";
        add(best, left < slot + 10 ? left : slot, reason);
        turn += i + 1;
        found = true;
        break;
      }
      if (!found) break;
    }
    return { items, spent, left, reserved };
  }

  function week(D, day, logs) {
    const totals = [0, 0];
    for (const [date, count] of Object.entries(D.daily || {})) {
      const age = (Date.parse(day) - Date.parse(date)) / DAY;
      if (age >= 0 && age < 14) totals[Math.floor(age / 7)] += count;
    }
    const recent = logs.filter(x => {
      const age = (Date.parse(day) - Date.parse(x.day)) / DAY;
      return age >= 0 && age < 7;
    });
    return { trackedSolves7d: totals[0], previous7d: totals[1], checkIns7d: recent.length,
      clean7d: recent.filter(x => x.outcome === "Clean").length };
  }

  function progress(D) {
    const g = goals(D);
    const cf = g.cf == null ? "Start with a rated Codeforces round."
      : g.next ? "Your next Codeforces milestone is " + g.next + " (" + (g.next - g.cf) + " points away)."
      : "You’ve reached your Codeforces rating goal. Let’s work on consistency.";
    const lc = g.guardian ? "LeetCode reports your Guardian badge."
      : g.rating == null ? "Finish a rated LeetCode Weekly or Biweekly to get a baseline."
      : "LeetCode rating " + Math.round(g.rating) + (g.top != null ? ", top " + g.top + "%" : "") +
        ". For Guardian, track your contest standing and upsolve the first problem you missed.";
    return cf + " " + lc;
  }

  function debrief(D) {
    const round = D.history.at(-1), delta = D.me.last_delta;
    const timed = (D.recent_cf || []).filter(x => x.timed && x.minutes != null &&
      x.pid.match(/^CF:(\d+)/)?.[1] === String(round?.id));
    const slow = timed.sort((a, b) => b.minutes - a.minutes)[0];
    const change = delta != null && round?.r === D.me.cf_rating ? " (" + (delta > 0 ? "+" : "") + delta + ")" : "";
    return (round ? round.name + " ended at " + round.r + change + ". " : "") +
      (slow ? "You spent about " + slow.minutes + " min on " + slow.pid.slice(3) +
        ". Rebuild it and identify where the time went." :
        "Pick the first problem you missed. Spend 15 minutes reconstructing your reasoning, then label the bottleneck as idea, proof, code or time.");
  }

  function reply(text, D, session, prefs, logs, changed, selected, day) {
    const first = session.items[0], last = logs.at(-1);
    const next = first ? "Give " + label(first.p) + " " + first.minutes + " minutes. " + first.reason
      : session.left < 10 ? "You’ve done enough for today. Write down one idea to keep for tomorrow."
      : "No matching problems left. Try a different focus or sync the catalog.";
    const intro = prefs.name ? prefs.name + ", " : "";
    if (changed) return "Updated your session. " + next;
    if (/\b(stuck|hint|help|wrong|debug)\b/i.test(text)) {
      const problem = selected || first?.p;
      const cues = {
        dp: "What is the smallest state that tells you everything needed for the next decision?",
        "binary search": "Which yes-or-no question changes its answer at most once as the candidate increases?",
        "two pointers": "When your window is invalid, which boundary can move without losing a valid answer?",
        greedy: "Can you exchange the first move in an optimal solution for your choice without making it worse?",
        bitmasks: "Draw only one bit position. Which operations can change it, and can you handle each position independently?",
        graphs: "Draw the smallest useful graph. What information must a visited state remember?"
      };
      const cue = problem?.tags.map(t => cues[t]).find(Boolean);
      if (cue) return "For " + label(problem) + ", try this question based on its topic tags. " + cue +
        " Test the idea on a tiny example before you code.";
      return "Start with the smallest case you can solve by hand. What changes when you add one element? Compare your prediction to a brute-force version and find the first mismatch. For a specific hint, share your approach and constraints in AI chat.";
    }
    if (/\b(contest|round|review|debrief)\b/i.test(text)) {
      return debrief(D) + " One round is feedback. It doesn’t define your level.";
    }
    if (/\b(progress|goal|guardian|rating|master|milestone|week)\b/i.test(text)) {
      const w = week(D, day, logs);
      const checkIns = w.checkIns7d ? " You marked " + w.clean7d + " of " + w.checkIns7d + " check-ins clean." : "";
      return "The dashboard tracked " + w.trackedSolves7d + " solves in the last 7 days and " +
        w.previous7d + " in the previous 7." + checkIns + "\n\n" + progress(D);
    }
    if (/\b(why|focus|weakness|weak)\b/i.test(text)) {
      return "Your estimated CF training level is " + D.me.level + ". " +
        (D.me.weak.length ? "Focus topics include " + D.me.weak.slice(0, 3).join(", ") +
          ". A topic can show up because you have few attempts there or because your results lag your overall level. " : "") + next;
    }
    if (/\b(plan|next|start|today|practice)\b/i.test(text)) return next;
    if (/\b(motivate|sad|bad|failed|discouraged|struggling|reset)\b/i.test(text))
      return intro + "one hard day doesn’t erase your progress. Try ten minutes on a tiny example. If you can explain one new observation, that counts." +
        (last ? " Your last check-in was " + last.outcome + " on " + last.pid + "." : "");
    return "Local mode can plan a session, check your progress or debrief a contest. Try “30 min of CF dp” or switch to AI for an open-ended question.";
  }

  return { goals, parse, plan, week, progress, debrief, reply, label };
})();
if (typeof module !== "undefined") module.exports = Coach;
