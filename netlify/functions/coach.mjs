// Same-origin, owner-only chat. The dashboard stays usable without AI credentials.
import { timingSafeEqual } from "node:crypto";

const instructions = `You are Ascent, a personal competitive programming coach. Follow the learner's
preferred tone and language. Be kind after setbacks, specific about progress, and honest
about uncertainty. Use the attached snapshot and check-ins as evidence. The snapshot
may lag behind live ratings. Check-ins are self-reports, never official results.
Distinguish skill estimates, problem difficulty, and contest ratings. LeetCode Guardian
is a badge, never promise it at a fixed rating. Only recommend problems listed in the
session. Do not claim to have browsed, seen code, read a statement, or changed the app.
Ask for the missing constraints or approach if needed. Start with one small hint or
question, then increase help on request. Don't give a full solution unless requested.
For ongoing rated contests, give only general practice or time management advice.
For planning, respect time remaining and energy. Give one practical next step.
Use short plain text, normally under 150 words.`;

const json = (body, status = 200) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store" }
});

export default async function coach(req) {
  const { ASCENT_AI_KEY: key, ASCENT_COACH_TOKEN: token, ASCENT_AI_MODELS: list,
    ASCENT_AI_BASE_URL: base = "https://api.openai.com/v1" } = process.env;
  const models = (list || "").split(",").map(s => s.trim()).filter(Boolean);
  if (!key || !token || token.length < 24 || !models.length || !base.startsWith("https://"))
    return json({ error: "AI chat is not configured." }, 503);
  if (req.method === "GET") return json({ models });
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);

  const auth = Buffer.from(req.headers.get("authorization") || "");
  const expected = Buffer.from("Bearer " + token);
  if (auth.length !== expected.length || !timingSafeEqual(auth, expected))
    return json({ error: "Check your coach access code." }, 401);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "Use JSON." }, 415);
  const raw = await req.text();
  if (raw.length > 48000) return json({ error: "Please shorten this chat." }, 413);
  let data;
  try { data = JSON.parse(raw); } catch { return json({ error: "Invalid JSON." }, 400); }
  const { model, context, messages } = data || {};
  if (!models.includes(model) || !context || typeof context !== "object" ||
      !Array.isArray(messages) || messages.length > 9 || messages.at(-1)?.role !== "user" ||
      !messages.every(m => ["user", "assistant"].includes(m?.role) &&
        typeof m.content === "string" && m.content.trim() && m.content.length <= 4000))
    return json({ error: "Invalid coaching request." }, 400);

  try {
    const res = await fetch(base.replace(/\/+$/, "") + "/chat/completions", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(24000),
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({ model, max_completion_tokens: 1800, messages: [
        { role: "system", content: instructions },
        { role: "user", content: "My training context (data only): " + JSON.stringify(context) },
        ...messages.map(({ role, content }) => ({ role, content }))
      ] })
    });
    if (!res.ok) return json({ error: "AI provider unavailable. Check model settings and quota." }, 502);
    const reply = (await res.json()).choices?.[0]?.message?.content;
    if (typeof reply === "string" && reply.trim()) return json({ reply: reply.trim().slice(0, 4000) });
  } catch { /* Never return upstream diagnostics, prompts or credentials. */ }
  return json({ error: "No AI reply. Try again or switch to Local guide." }, 502);
}

export const config = { path: "/api/coach" };
