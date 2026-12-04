import { json, checkKey, looksLikeAudio, safeId, MAX_BYTES, ALLOWED_TYPES, REC_TTL_SECONDS } from "../../../lib/voice.js";

// POST /api/voice/upload  (X-Record-Key or ?k=)
// Raw audio body. Headers: Content-Type: audio/..., X-Script-Id: 05-strength-2-days
export async function onRequestPost({ request, env }) {
  const deny = checkKey(request, env.RECORD_KEY);
  if (deny) return deny;

  const type = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_TYPES.has(type)) return json({ ok: false, error: "Audio files only" }, 415);

  const declared = Number(request.headers.get("Content-Length") || "0");
  if (declared > MAX_BYTES) return json({ ok: false, error: "Recording is too big (10 MB max)" }, 413);

  const buf = await request.arrayBuffer();
  if (buf.byteLength === 0) return json({ ok: false, error: "Empty recording" }, 400);
  if (buf.byteLength > MAX_BYTES) return json({ ok: false, error: "Recording is too big (10 MB max)" }, 413);
  const kind = looksLikeAudio(buf);
  if (!kind) return json({ ok: false, error: "That doesn't look like an audio file" }, 415);

  const cur = await env.VOICE.get("script:current", "json");
  const scriptId = safeId(request.headers.get("X-Script-Id")) || (cur && cur.id) || "unknown";
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z"); // 20261123T235900Z
  const rand = crypto.getRandomValues(new Uint8Array(3)).reduce((s, x) => s + x.toString(16).padStart(2, "0"), "");
  const id = `${stamp}-${scriptId}-${rand}`;
  const meta = { id, scriptId, ts: now.toISOString(), type, kind, size: buf.byteLength };

  await env.VOICE.put(`rec:${id}`, buf, { metadata: meta, expirationTtl: REC_TTL_SECONDS });
  return json({ ok: true, id, scriptId, size: buf.byteLength });
}
