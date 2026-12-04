import { json, checkAdmin } from "../../../../lib/voice.js";

// GET /api/voice/admin/get?id=...  (X-Admin-Key) -> raw audio bytes
export async function onRequestGet({ request, env }) {
  const deny = checkAdmin(request, env);
  if (deny) return deny;
  const id = (new URL(request.url).searchParams.get("id") || "").trim();
  const r = await env.VOICE.getWithMetadata(`rec:${id}`, "arrayBuffer");
  if (!r || !r.value) return json({ ok: false, error: "Not found" }, 404);
  return new Response(r.value, {
    headers: {
      "Content-Type": (r.metadata && r.metadata.type) || "application/octet-stream",
      "Cache-Control": "no-store, private",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
