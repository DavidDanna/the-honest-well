import { json, checkKey, checkAdmin, safeId } from "../../../lib/voice.js";

// GET  /api/voice/script   (X-Record-Key or ?k=)  -> today's script for David's page
export async function onRequestGet({ request, env }) {
  const deny = checkKey(request, env.RECORD_KEY);
  if (deny) return deny;
  const cur = await env.VOICE.get("script:current", "json");
  if (!cur) return json({ ok: true, script: null });
  return json({ ok: true, script: cur });
}

// PUT  /api/voice/script   (X-Admin-Key)  body: {id, title, text, date}
export async function onRequestPut({ request, env }) {
  const deny = checkAdmin(request, env);
  if (deny) return deny;
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: "Bad JSON" }, 400); }
  const id = safeId(body.id);
  const text = String(body.text || "").trim();
  if (!id || !text || text.length > 4000) return json({ ok: false, error: "id and text (<=4000 chars) required" }, 400);
  const script = {
    id,
    title: String(body.title || "").slice(0, 200),
    text,
    date: String(body.date || "").slice(0, 20),
    publishedAt: new Date().toISOString(),
  };
  await env.VOICE.put("script:current", JSON.stringify(script));
  return json({ ok: true, script });
}
