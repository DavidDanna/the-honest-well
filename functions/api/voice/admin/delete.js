import { json, checkAdmin } from "../../../../lib/voice.js";

// POST /api/voice/admin/delete?id=...  (X-Admin-Key) -> remove a recording from cloud storage
export async function onRequestPost({ request, env }) {
  const deny = checkAdmin(request, env);
  if (deny) return deny;
  const id = (new URL(request.url).searchParams.get("id") || "").trim();
  if (!id) return json({ ok: false, error: "id required" }, 400);
  await env.VOICE.delete(`rec:${id}`);
  await env.VOICE.delete(`fetched:${id}`);
  return json({ ok: true, id, deleted: true });
}
