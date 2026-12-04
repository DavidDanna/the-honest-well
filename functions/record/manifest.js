import { json, checkKey } from "../../lib/voice.js";

// GET /record/manifest?k=...  -> web app manifest so "Add to Home Screen" opens the private page
export async function onRequestGet({ request, env }) {
  const deny = checkKey(request, env.RECORD_KEY);
  if (deny) return deny;
  const k = encodeURIComponent(new URL(request.url).searchParams.get("k"));
  return json(
    {
      name: "Honest Well Voice",
      short_name: "HW Voice",
      start_url: `/record?k=${k}`,
      scope: "/record",
      display: "standalone",
      background_color: "#FEF9EE",
      theme_color: "#244434",
      icons: [
        { src: "/assets/rec/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/assets/rec/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
    },
    200,
    { "Content-Type": "application/manifest+json; charset=utf-8" }
  );
}
