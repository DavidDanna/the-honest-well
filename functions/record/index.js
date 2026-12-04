import { html, checkKey } from "../../lib/voice.js";
import PAGE from "../../lib/record.html";

// GET /record?k=<RECORD_KEY>  -> David's private one-screen voice recorder
export async function onRequestGet({ request, env }) {
  const deny = checkKey(request, env.RECORD_KEY, "X-Record-Key", true);
  if (deny) return deny;
  return html(PAGE);
}
