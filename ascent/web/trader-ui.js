function mountTrader({ $, saved, changed, today, energy }) {
  const el = id => $("trader-" + id);
  const dialog = el("dialog");
  let history = saved?.history || [];
  let current = saved?.current || null;
  let focus = saved?.focus || "";
  let started = null;

  function snapshot() { return { history, current, focus }; }
  function reset() {
    history = []; current = null; focus = ""; started = null;
    dialog.close();
  }
  function summary() {
    const rows = history.filter(x => x.day === today());
    const minutes = Math.ceil(rows.reduce((s, x) => s + x.seconds, 0) / 60);
    const skill = Trader.next(history, focus);
    return { minutes, answered: rows.length, clean: Trader.count(rows), skill,
      tags: Trader.skills[skill.key].tags, advice: Trader.advice(history, focus) };
  }
  function refresh(reserved, timer) {
    const s = summary();
    el("score").textContent = s.answered + " today · " + s.clean + " unaided" + (reserved ? " · " + reserved + " min planned" : "");
    el("focus").value = focus;
    el("advice").textContent = timer ? "Finish your coding timer to start a drill." : s.advice;
    el("open").disabled = !!timer;
    el("open").textContent = current ? "Resume" : s.answered >= 5 ? "Practice more" : "Start drills";
    el("stats").innerHTML = Trader.report(history).map(s => `<tr>
      <td>${Trader.skills[s.key].name}</td><td>${s.attempts ? s.clean + "/" + s.attempts : "–"}</td>
      <td>${s.pace == null ? "–" : s.pace + "s"}</td><td>${s.confidentMisses}</td></tr>`).join("");
  }
  function elapsed() {
    return (current?.ms || 0) + (started == null ? 0 : performance.now() - started);
  }
  function pause() {
    if (started != null) current.ms = elapsed();
    started = null;
  }
  function resume() {
    if (current && !current.result && !document.hidden && dialog.open && started == null) started = performance.now();
  }
  function tick() {
    if (dialog.open) el("elapsed").textContent = Math.floor(elapsed() / 1000) + "s";
  }
  function start() {
    const { key, level } = Trader.next(history, focus);
    const tier = energy() === "Light" ? 1 : level;
    let q = Trader.question(key, tier);
    for (let n = 0; n < 8 && history.slice(-5).some(x => x.prompt === q.prompt); n++) q = Trader.question(key, tier);
    current = { q, ms: 0, hint: false };
    changed();
  }
  function show() {
    if (!current) start();
    const { q, result } = current;
    const skill = Trader.skills[q.key];
    const done = summary().answered;
    el("progress").textContent = (done < 5 || (done === 5 && result) ? "Daily set · " + (done + (result ? 0 : 1)) + " / 5" : "Extra practice") +
      " · Level " + q.level;
    el("title").textContent = skill.name;
    el("prompt").textContent = q.prompt;
    el("hint").hidden = !current.hint;
    el("hint").textContent = q.hint || skill.tip;
    el("hint-btn").hidden = current.hint;
    el("form").hidden = !!result;
    el("feedback").hidden = !result;
    el("error").textContent = "";
    if (result) {
      const label = result.correct ? current.hint ? "Correct with a hint" : "Correct" : "Let’s work through it";
      el("result").textContent = label + " · " + Trader.display(q.answer);
      el("explain").textContent = "You entered " + result.raw + ". " + q.why;
      el("follow").textContent = q.follow;
      el("next").textContent = done === 5 ? "Finish set" : "Next question";
      el("next").focus();
    } else {
      el("answer").value = current.draft || "";
      el("sure").checked = !!current.sure;
      el("answer").focus();
    }
    tick(); resume();
  }
  for (const k of Trader.keys) el("focus").add(new Option(Trader.skills[k].name, k));
  el("focus").onchange = () => {
    focus = el("focus").value;
    if (current && current.q.key !== focus) current = null;
    changed();
  };
  el("open").onclick = () => { dialog.showModal(); show(); };
  el("close").onclick = () => dialog.close();
  dialog.onclose = () => {
    pause();
    if (current && !current.result) {
      current.draft = el("answer").value;
      current.sure = el("sure").checked;
    }
    changed();
  };
  document.addEventListener("visibilitychange", () => {
    if (!dialog.open) return;
    if (document.hidden) pause(); else resume();
  });
  el("hint-btn").onclick = () => {
    current.hint = true;
    el("hint-btn").hidden = true;
    el("hint").hidden = false;
    el("answer").focus();
    changed();
  };
  el("form").onsubmit = e => {
    e.preventDefault();
    if (!current || current.result) return;
    const raw = el("answer").value.trim();
    const n = Trader.parse(raw);
    if (n === null) {
      el("error").textContent = "Enter a number, a fraction like 3/8, or a percentage like 37.5%.";
      return;
    }
    pause();
    const { q, hint } = current;
    const correct = Trader.correct(n, q.answer);
    current.result = { raw, correct };
    history.push({ key: q.key, level: q.level, prompt: q.prompt, day: today(), correct, hint,
      sure: el("sure").checked, seconds: Math.max(1, Math.round(elapsed() / 1000)) });
    history = history.slice(-500);
    changed(); show();
  };
  el("next").onclick = () => {
    current = null;
    if (summary().answered === 5) dialog.close();
    else show();
  };
  setInterval(tick, 1000);
  return { summary, snapshot, reset, refresh, busy: () => dialog.open,
    context: () => ({ ...summary(), scores: Trader.report(history) }) };
}
