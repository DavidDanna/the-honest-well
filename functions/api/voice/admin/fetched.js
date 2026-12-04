import { json, checkAdmin, REC_TTL_SECONDS } from "../../../../lib/voice.js";

// POST /api/voice/admin/fetched?id=...  (X-Admin-Key) -> mark a recording as downloaded by the box
export async function onRequestPost({ request, env }) {
  const deny = checkAdmin(request, env);
  if (deny) return deny;
  const id = (new URL(request.url).searchParams.get("id") || "").trim();
  if (!id) return json({ ok: false, error: "id required" }, 400);
  await env.VOICE.put(`fetched:${id}`, new Date().toISOString(), { expirationTtl: REC_TTL_SECONDS + 86400 });
  return json({ ok: true, id });
}
