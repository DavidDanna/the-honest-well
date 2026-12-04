// Shared helpers for The Honest Well private voice inbox (Cloudflare Pages Functions + KV).
// Secrets (set with `wrangler pages secret put`): RECORD_KEY (David's page key), ADMIN_KEY (box scripts).
// KV binding: VOICE.

export const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const REC_TTL_SECONDS = 60 * 60 * 24 * 30; // recordings auto-expire from KV after 30 days
export const ALLOWED_TYPES = new Set([
  "audio/mp4", "audio/x-m4a", "audio/m4a", "audio/aac", "audio/webm",
  "audio/ogg", "audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/wave",
]);

const BASE_HEADERS = {
  "Cache-Control": "no-store, private",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

export function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...BASE_HEADERS, "Content-Type": "application/json; charset=utf-8", ...extra },
  });
}

export function html(body, status = 200, extra = {}) {
  return new Response(body, {
    status,
    headers: {
      ...BASE_HEADERS,
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; font-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      ...extra,
    },
  });
}

function timingSafeEqual(a, b) {
  const enc = new TextEncoder();
  const x = enc.encode(a), y = enc.encode(b);
  let diff = x.length ^ y.length;
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) diff |= (x[i % (x.length || 1)] || 0) ^ (y[i % (y.length || 1)] || 0);
  return diff === 0;
}

function presented(request, header) {
  const url = new URL(request.url);
  return request.headers.get(header) || url.searchParams.get("k") || "";
}

// Returns null when authorised, otherwise a 401 (missing key) or 403 (wrong key) Response.
export function checkKey(request, secret, header = "X-Record-Key", asHtml = false) {
  const got = presented(request, header);
  const deny = (status, msg) =>
    asHtml
      ? html(`<!doctype html><meta name="robots" content="noindex,nofollow"><title>${status}</title><p>${msg}</p>`, status)
      : json({ ok: false, error: msg }, status);
  if (!secret || secret.length < 32) return deny(503, "Not configured");
  if (!got) return deny(401, "Key required");
  if (!timingSafeEqual(got, secret)) return deny(403, "Forbidden");
  return null;
}

export function checkAdmin(request, env) {
  const got = request.headers.get("X-Admin-Key") || "";
  if (!env.ADMIN_KEY || env.ADMIN_KEY.length < 32) return json({ ok: false, error: "Not configured" }, 503);
  if (!got) return json({ ok: false, error: "Key required" }, 401);
  if (!timingSafeEqual(got, env.ADMIN_KEY)) return json({ ok: false, error: "Forbidden" }, 403);
  return null;
}

// Quick magic-byte sniff so only real audio containers are stored.
export function looksLikeAudio(bytes) {
  const b = new Uint8Array(bytes.slice(0, 16));
  const s = (i, str) => [...str].every((c, j) => b[i + j] === c.charCodeAt(0));
  if (s(4, "ftyp")) return "mp4";               // m4a / mp4 (iPhone Safari)
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "webm";
  if (s(0, "OggS")) return "ogg";
  if (s(0, "RIFF") && s(8, "WAVE")) return "wav";
  if (s(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return "mp3"; // mp3 or ADTS aac
  return null;
}

export function safeId(s, max = 60) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, max);
}
