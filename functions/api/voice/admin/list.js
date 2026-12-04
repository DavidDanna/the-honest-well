import { json, checkAdmin } from "../../../../lib/voice.js";

// GET /api/voice/admin/list  (X-Admin-Key) -> recordings with metadata and fetched flag
export async function onRequestGet({ request, env }) {
  const deny = checkAdmin(request, env);
  if (deny) return deny;
  const fetched = new Set();
  let cursor;
  do {
    const r = await env.VOICE.list({ prefix: "fetched:", cursor });
    r.keys.forEach((k) => fetched.add(k.name.slice(8)));
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  const out = [];
  cursor = undefined;
  do {
    const r = await env.VOICE.list({ prefix: "rec:", cursor });
    for (const k of r.keys) {
      const id = k.name.slice(4);
      out.push({ ...(k.metadata || {}), id, fetched: fetched.has(id) });
    }
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor);
  out.sort((a, b) => (a.ts || "").localeCompare(b.ts || ""));
  return json({ ok: true, recordings: out });
}
