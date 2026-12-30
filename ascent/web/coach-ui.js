function mountCoach({ D, problems, byPid, $, esc, dayKey, rankOf }) {
  const el = key => $("coach-" + key);
  const key = "ascent-coach-v1:" + JSON.stringify([D.handle, D.lc_handle]);
  const today = () => dayKey(Date.now() / 1000);
  const defaults = { track: "trader", minutes: Math.min(240, Math.max(10, D.daily_minutes || 120)), energy: "Steady",
    platform: "Both", topic: "", name: "", tone: "Supportive", notes: "" };
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* optional storage */ }
  let prefs = { ...defaults, ...saved?.prefs };
  let logs = Array.isArray(saved?.logs) ? saved.logs : [];
  let timer = byPid[saved?.timer?.pid] ? saved.timer : null;
  let day = saved?.day, session, selected, pending = false;
  const thread = [];
  const tags = D.tag_names.filter(t => !t.startsWith("*")).sort();
  for (const tag of tags) el("topic").add(new Option(tag, tag));
  const notice = text => { el("notice").textContent = text; };
  const trader = mountTrader({ $, saved: saved?.trader, today, energy: () => prefs.energy,
    changed() { save(); refresh(); } });
  function save() {
    try { localStorage.setItem(key, JSON.stringify({ prefs, logs, day, timer, trader: trader.snapshot() })); }
    catch { notice("Browser storage unavailable. Changes are temporary."); }
  }
  function syncControls() {
    for (const k in defaults) el(k).value = prefs[k];
    el("topic").disabled = prefs.platform === "LC";
  }
  function tick() {
    if (!timer || !el("elapsed")) return;
    const seconds = Math.max(0, Math.floor((Date.now() - timer.start) / 1000));
    el("elapsed").textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }
  function refresh() {
    if (day !== today()) {
      day = today(); timer = null;
      prefs.energy = defaults.energy;
      prefs.minutes = defaults.minutes;
      syncControls();
      save();
    }
    const g = Coach.goals(D);
    el("date").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    el("hello").textContent = "Welcome back, " + (prefs.name.trim() || D.handle || D.lc_handle || "friend") + ".";
    const lc = g.rating != null ? Math.round(g.rating) : "Unrated";
    const standing = g.top != null ? " · Top " + g.top + "%" : "";
    el("goals").innerHTML = `<div><b>Codeforces · ${esc(rankOf(g.target)[1])}</b>
      <span>${g.cf ?? "Unrated"} → ${g.target} ${g.next ? " · Next " + g.next : " ✓"}</span></div>
      <div><b>LeetCode · Guardian${g.guardian ? " ✓" : ""}</b>
      <span>${lc}${esc(standing)} · ${D.leetcode.profile?.solved?.All ?? D.leetcode.tracked} ${D.leetcode.profile?.solved ? "solved" : "tracked"}</span></div>`;
    const quant = trader.summary();
    $("trader-card").hidden = prefs.track !== "trader";
    session = Coach.plan(D, problems, byPid, prefs, logs, day, Date.now(), timer, quant);
    trader.refresh(session.reserved, timer);
    el("time").textContent = session.spent + " / " + prefs.minutes + " min logged";
    el("plan").innerHTML = session.items.map(({ p, review, minutes, reason }, i) => `
      <article class="coach-task">
        <span class="coach-index">${String(i + 1).padStart(2, "0")}</span>
        <div>
          <div class="task-meta">${review ? "Review · " : ""}${p.plat === "CF" ? "CF " + esc(p.id) : "LeetCode"}
            · ${p.rating ?? "Unrated"}${p.source === "estimated" ? " est." : p.plat === "LC" ? " zerotrac" : ""}</div>
          <h3><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)} <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 10 10 2M3 2H10V9" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></a></h3>
          <p class="sub">${esc(reason)}</p>
          <div class="coach-actions">
            ${!timer ? `<button data-start="${i}">Start timer</button>`
              : !i ? '<button data-cancel>Cancel timer</button>' : ""}
            ${!timer || !i ? `<button data-log="${i}" data-outcome="Clean">Clean</button>
            <button data-log="${i}" data-outcome="Hint">Used hint</button>
            <button data-log="${i}" data-outcome="Stuck">Stuck</button>` : ""}
            <a href="#oracle/${encodeURIComponent(p.pid)}">Oracle</a>
          </div>
        </div>
        <strong>${timer && !i ? '<span id="coach-elapsed" role="timer"></span>' : minutes + " min"}</strong>
      </article>`).join("");
    tick();
    if (session.left >= 10) el("plan").insertAdjacentHTML("beforeend",
      '<p class="sub">No more matching picks. Try Auto focus, change platforms or sync your catalog.</p>');
    else if (!session.items.length) el("plan").innerHTML = '<p>Session complete. Take a breather and jot down one idea worth remembering.</p>';
    const last = logs.at(-1);
    el("log").innerHTML = (session.items.length ? '<p class="sub">Check-ins use elapsed time with the timer, or planned minutes without it.</p>' : "") +
      (last ? `<p class="sub">Last check-in · ${esc(last.pid)} · ${esc(last.outcome)} · ${last.minutes} min
        <button class="text-btn" id="coach-undo">Undo</button></p>` : "");
    if (last) el("undo").onclick = () => { logs.pop(); save(); refresh(); };
    const errors = Object.entries(D.sync_status || {}).filter(([, s]) => !s.ok).map(([k]) => k);
    el("freshness").textContent = "Model snapshot · " + D.generated + "." +
      (errors.length ? " Sync issue · " + errors.join(", ") + ". Using saved data." : "") +
      (g.rating == null ? " LeetCode picks use a starting level of 1500." : "");
    renderChat();
  }

  function renderChat() {
    const first = session.items[0];
    const last = logs.at(-1);
    const intro = last?.day === day ? {
      Clean: "Nice work on " + last.pid + ". Before moving on, can you explain why your solution works?",
      Hint: "A hint is useful feedback. Close the explanation and try to recreate that step tomorrow.",
      Stuck: "It’s okay to pause. Write down the first step you couldn’t justify. We’ll revisit it tomorrow."
    }[last.outcome] : D.me.last_delta < 0 && D.history.at(-1)?.r === D.me.cf_rating
      ? "One tough round doesn’t erase your work. " + Coach.debrief(D) : Coach.progress(D);
    const next = timer ? "You’re working on " + Coach.label(first.p) + ". Can you explain your idea on a small example?"
      : first ? (first.review ? "Start by revisiting " : "Start with ") + Coach.label(first.p) +
      ". Set a " + first.minutes + "-minute timer and talk me through your first idea." : "Take a moment to reflect on today’s work.";
    const quant = trader.summary();
    let preparation = next;
    if (prefs.track === "trader" && !timer && quant.answered >= 5) {
      preparation = "Today’s interview practice · " + quant.clean + "/" + quant.answered + " unaided. " + quant.advice;
    } else if (session.reserved && !timer) {
      const remaining = 5 - quant.answered;
      preparation = "Start with " + remaining + (remaining === 1 ? " interview drill. " : " interview drills. ") +
        (first ? "Then give " + Coach.label(first.p) + " " + first.minutes + " minutes." : "");
    }
    const messages = [{ name: "Coach", content: intro + "\n\n" + preparation }, ...thread];
    el("thread").innerHTML = messages.map(m => `<div class="coach-message ${m.role === "user" ? "mine" : ""}"><b>${esc(m.name)}</b>${esc(m.content)}</div>`).join("");
    el("thread").scrollTop = el("thread").scrollHeight;
  }

  for (const k in defaults) {
    el(k).onchange = () => {
      prefs[k] = k === "minutes" ? Math.min(240, Math.max(10, Math.round(+el(k).value || defaults.minutes))) : el(k).value;
      syncControls(); save(); refresh();
    };
  }
  el("plan").onclick = e => {
    if (e.target.hasAttribute("data-start")) {
      const { p, minutes, review } = session.items[e.target.dataset.start];
      timer = { pid: p.pid, minutes, review, start: Date.now() };
      save(); refresh(); return;
    }
    if (e.target.hasAttribute("data-cancel")) {
      timer = null; save(); refresh(); return;
    }
    const b = e.target.closest("[data-log]");
    if (!b) return;
    const { p, minutes, review } = session.items[b.dataset.log];
    const actual = timer ? Math.max(1, Math.round((Date.now() - timer.start) / 60000)) : minutes;
    logs.push({ day, pid: p.pid, review, outcome: b.dataset.outcome, minutes: actual, timed: !!timer, at: Date.now() });
    timer = null;
    logs = logs.slice(-200);
    save(); refresh();
  };

  function context() {
    return {
      currentProblem: selected && { pid: selected.pid, name: selected.name, rating: selected.rating,
        source: selected.source, status: selected.status, tags: selected.tags },
      today: day, snapshot: D.generated, syncFailures: Object.keys(D.sync_status || {}).filter(k => !D.sync_status[k].ok),
      preferences: prefs, codeforcesGoal: rankOf(D.target)[1], leetcodeGoal: "Guardian", standings: Coach.goals(D),
      quantTrader: prefs.track === "trader" ? trader.context() : undefined,
      activity: Coach.week(D, day, logs), solvedLC: D.leetcode.profile?.solved,
      trainingLevelCF: D.me.level, prioritiesCF: D.me.weak,
      topicEvidenceCF: D.tags.filter(t => D.me.weak.includes(t.tag)), contestsCF: D.history.slice(-5),
      contestsLC: D.lc_history.slice(-5), recentLC: D.leetcode.recent.slice(0, 5).map(x => x.pid),
      recentCF: (D.recent_cf || []).slice(0, 8).map(x => ({ ...x, tags: byPid[x.pid]?.tags })),
      readinessCF: D.gates.map(g => [g.name, g.passed, g.have]),
      activeTimer: timer, checkIns: logs.slice(-8), minutesLogged: session.spent,
      session: session.items.map(({ p, ...item }) => ({ ...item, pid: p.pid, title: p.name,
        rating: p.rating, source: p.source, tags: p.tags }))
    };
  }
  function chatHistory() {
    return thread.slice(-8).map(({ role, content }) => ({ role, content: content.slice(0, 1800) }));
  }
  el("copy").onclick = async () => {
    const prompt = "Be my supportive competitive programming coach. Use this training context. Give me one concrete next step and use hints before solutions.\n" +
      JSON.stringify(context()) + "\nRecent chat: " + JSON.stringify(chatHistory()) + "\n" + (el("input").value || "What should I practice next?");
    try { await navigator.clipboard.writeText(prompt); notice("Copied your context and question. Paste into your preferred AI chat."); }
    catch {
      const box = document.createElement("textarea");
      box.value = prompt; box.readOnly = true;
      el("notice").replaceChildren("Select and copy the prompt below.", box);
      box.select();
    }
  };
  el("clear").onclick = () => {
    thread.length = 0; selectProblem(null); el("input").value = ""; notice(""); renderChat();
  };
  el("reset").onclick = () => {
    if (!confirm("Forget this profile’s coaching preferences, chat and check-ins on this device?")) return;
    trader.reset(); logs = []; timer = null; prefs = { ...defaults }; el("token").value = "";
    el("clear").click(); syncControls(); save(); refresh();
  };

  // The browser Prompt API is optional. Only use an already available model.
  async function deviceAvailable() {
    try { return await globalThis.LanguageModel?.availability() === "available"; }
    catch { return false; }
  }
  const unavailable = "No installed browser model is available here. Use Local guide for free drills and planning, or Copy for AI.";
  async function deviceReply(text) {
    if (!await deviceAvailable()) throw Error();
    const c = context();
    const profile = {
      preferences: c.preferences, cfGoal: c.codeforcesGoal, lcGoal: c.leetcodeGoal,
      standings: c.standings, trainingLevel: c.trainingLevelCF, priorityTopics: c.prioritiesCF,
      practice: c.activity, quantTrader: c.quantTrader, currentProblem: c.currentProblem,
      recentCheckIns: c.checkIns.slice(-4), nextTasks: c.session.slice(0, 3)
    };
    const signal = AbortSignal.timeout(60000);
    const model = await globalThis.LanguageModel.create({ signal });
    try {
      const reply = await model.prompt(
        "Be my supportive competitive programming and quant interview coach. Respect my goals and tone. " +
        "Use the summary only as evidence. Never invent results or claim to change the app. Give one useful " +
        "next step or a small hint before a full solution. For live contests give only general pacing advice. " +
        "For a trading interview, ask about assumptions, expected value and downside. Use plain text under 150 words.\n" +
        "Practice summary: " + JSON.stringify(profile) + "\nRecent chat: " +
        JSON.stringify(chatHistory().slice(-4)) + "\nMy question: " + text, { signal });
      if (!reply.trim()) throw Error();
      return reply.trim();
    } finally { model.destroy(); }
  }

  el("mode").onchange = async () => {
    const ai = el("mode").value === "ai";
    const device = el("mode").value === "device";
    el("connect").hidden = !(ai || device);
    el("auth").hidden = true;
    el("input").placeholder = ai || device ? "Ask for a hint, paste code or describe a setback…" : "Try “45 min of CF dp” or “What’s next?”";
    notice("");
    if (!ai) el("token").value = "";
    if (device) {
      el("status").textContent = "Checking for an installed browser model…";
      const available = await deviceAvailable();
      if (el("mode").value === "device") el("status").textContent = available
        ? "Runs locally with your training summary. AI replies may contain mistakes." : unavailable;
      return;
    }
    if (!ai) return;
    el("status").textContent = "Checking AI availability…";
    try {
      if (!/^https?:$/.test(location.protocol)) throw Error();
      const r = await fetch("/api/coach", { signal: AbortSignal.timeout(6000) });
      if (!r.ok) throw Error();
      const { models } = await r.json();
      if (el("mode").value !== "ai") return;
      el("model").replaceChildren(...models.map(x => new Option(x, x)));
      el("auth").hidden = false;
      el("status").textContent = "Send shares your training summary, preferences and recent chat with the configured AI provider. Replies may contain mistakes.";
    } catch {
      if (el("mode").value !== "ai") return;
      el("status").textContent = "AI chat requires a configured Netlify site. Use Copy for AI with your own chat, or switch to Local guide.";
    }
  };
  function lock(value) {
    pending = value;
    for (const id of ["submit", "mode", "clear", "reset", "input", "model"]) el(id).disabled = value;
    el("submit").textContent = value ? "Thinking…" : "Send ↑";
  }
  el("form").onsubmit = async e => {
    e.preventDefault();
    const text = el("input").value.trim();
    if (!text || pending) return;
    const ai = el("mode").value === "ai";
    const device = el("mode").value === "device";
    const msg = { role: "user", content: text };
    notice("");
    let content;
    if (device) {
      lock(true);
      try { content = await deviceReply(text); }
      catch {
        notice("On-device AI couldn’t reply. Your draft is saved in the input. Try a shorter message or switch to Local guide.");
        return;
      } finally { lock(false); }
    } else if (ai) {
      if (el("auth").hidden || !el("token").value) {
        notice("AI chat needs a connected site and a coach access code. Never enter a provider key here.");
        return;
      }
      lock(true);
      try {
        const res = await fetch("/api/coach", {
          method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + el("token").value },
          body: JSON.stringify({ model: el("model").value, context: context(), messages: [...chatHistory(), msg] })
        });
        const body = await res.json();
        if (!res.ok || !body.reply) { notice(body.error || "AI unavailable."); return; }
        content = body.reply;
      } catch { notice("No AI response. Your draft is safe. Retry or switch to Local guide."); return; }
      finally { lock(false); }
    } else {
      const quant = /\b(quant|trader|trading|market making|mental math|expected value|probability|counting)\b/i.test(text);
      const patch = /\b(progress|goal|guardian|rating|master|milestone|contest|round|debrief|hint|debug|help|why|week|stuck|wrong|weakness)\b/i.test(text)
        ? {} : Coach.parse(text, tags);
      if (quant) {
        patch.track = "trader";
        if (!/\b(cf|codeforces)\b/i.test(text)) {
          delete patch.topic;
          delete patch.platform;
        }
      } else if (/\b(contests only|coding only)\b/i.test(text)) patch.track = "contests";
      if (patch.minutes && /\b(more|another|extra)\b/i.test(text))
        patch.minutes = Math.min(240, session.spent + patch.minutes);
      const changed = Object.keys(patch).length > 0;
      if (changed) { Object.assign(prefs, patch); syncControls(); save(); refresh(); }
      if (quant) {
        const skill = Trader.keys.find(k => text.toLowerCase().includes(Trader.skills[k].name.toLowerCase()));
        const stats = trader.summary();
        content = Trader.advice(trader.snapshot().history, skill) + "\n\n" +
          (timer ? "Finish your coding timer first." : "Use " + (skill ? "the " + Trader.skills[skill].name + " option in " : "") +
            "the quant warm-up for a timed question. You have " + stats.clean + " unaided answers from " + stats.answered + " attempts today.");
      } else {
        content = Coach.reply(text, D, session, prefs, logs, changed, selected, day);
        if (prefs.track === "trader" && /\b(progress|week)\b/i.test(text)) content += "\n\n" + trader.summary().advice;
      }
    }
    thread.push({ ...msg, name: "You" }, { name: device ? "On-device AI" : ai ? "AI · " + el("model").value : "Local guide", role: "assistant", content });
    if (thread.length > 40) thread.splice(0, 2);
    el("input").value = ""; renderChat();
  };
  el("input").onkeydown = e => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); el("form").requestSubmit(); }
  };
  el("prompts").onclick = e => {
    if (!pending && e.target.dataset.prompt) {
      el("input").value = e.target.dataset.prompt;
      el("input").focus();
    }
  };
  function selectProblem(p) {
    selected = p;
    el("selected").hidden = !p;
    el("selected").textContent = p ? "Discussing " + p.name + " ×" : "";
  }
  el("selected").onclick = () => selectProblem(null);
  function discuss(p) {
    selectProblem(p);
    location.hash = "#coach";
    if (!el("input").value) el("input").value = "Give me a small hint for " + Coach.label(p) + ".";
    requestAnimationFrame(() => {
      el("input").focus({ preventScroll: true });
      el("form").scrollIntoView({ block: "center" });
    });
  }
  el("jump").onclick = () => el("input").focus();
  syncControls(); refresh();
  setInterval(tick, 1000);
  setInterval(() => { if (today() !== day) refresh(); }, 30000);
  return { refresh, discuss, busy: () => trader.busy() || pending || thread.length || el("input").value || el("token").value };
}
