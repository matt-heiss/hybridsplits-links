// Pages for shared links opened without the app (roadmap D6, and gyms in 2.0). Cloudflare Pages
// runs these for /r/, /u/, /e/, /c/, /g/ and /x/ (see _routes.json); everything else is the static
// site, including /k/ (a coach's code), which 404.html explains. Each asks the
// link-preview Supabase Edge Function what the link may show, and draws the page (render.js).
// When it shows nothing, or the function can't be reached, the request falls through to the
// static site, which serves 404.html: the plain "Open in Gloaton" page, as before.
//
// The function decides what each link may show (never a Connections-only race, someone not on
// public leaderboards unless they're a verified coach, an event's address, who's going or who
// trains at a gym, or whose the number to beat is in a challenge). It returns no ids or storage paths: images and photos come through /og/ and
// /photo/ here, so pages only load from this site.
//
// A gym's name is shown straight away when it's ours (its managers', or our own gym list's from
// Overture Maps), with its address and the list's credit. Otherwise the name is Apple's (Map Data),
// which may only be shown beside an Apple map and isn't stored anywhere: pages show the gym's metro,
// and js/place.js looks the name up with MapKit JS and shows it beside an Apple map. Maps need a
// MapKit JS token, set as the Pages variable MAPKIT_JS_TOKEN (made in the Apple Developer account,
// restricted to this domain). Without one, pages show no map, and link a gym that's on Apple Maps
// to it there. A gym that isn't on Apple Maps never gets an Apple Maps link.

import { renderPage } from "./render.js";

export const api = "https://cbicbhwrllnuhwlzewby.supabase.co/functions/v1/link-preview";

/** A link's key as the app reads it (RaceCore's ShareToken, Handle and InviteCode), or null. */
export function cleanKey(kind, raw) {
  let value;
  try {
    value = decodeURIComponent(String(raw ?? ""));
  } catch {
    return null;
  }
  if (kind === "r") return /^[A-Za-z0-9_-]{16,64}$/.test(value) ? value : null;
  if (kind === "u") return /^[a-z0-9_]{3,20}$/.test(value.toLowerCase()) ? value.toLowerCase() : null;
  if (kind === "g") return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value.toLowerCase()) ? value.toLowerCase() : null;
  if (kind === "e" || kind === "c" || kind === "x") {
    const code = value.toUpperCase().replace(/[ -]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
    return /^[0-9A-HJKMNP-TV-Z]{8}$/.test(code) ? code : null;
  }
  return null;
}

function url(kind, key, format) {
  return `${api}?${new URLSearchParams({ kind, key, format })}`;
}

const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Robots-Tag": "noindex",
};

/** The MapKit JS token from the Pages variable, if it looks like one (a JWT). */
export function mapkitToken(env) {
  const token = String(env?.MAPKIT_JS_TOKEN ?? "").trim();
  return /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token) ? token : null;
}

/** The page for /<kind>/<key>, or the static fallback. */
export async function linkPage(context, kind, raw) {
  const key = cleanKey(kind, raw);
  if (!key) return context.next();
  let view;
  try {
    // Cloudflare keeps a page's words for a minute, as the function asks.
    const res = await fetch(url(kind, key, "json"), { cf: { cacheTtlByStatus: { "200": 60, "404": 60, "400-599": 0 } } });
    if (res.status !== 200) return context.next();
    view = await res.json();
  } catch {
    return context.next();
  }
  const html = renderPage(view, key, { mapkitToken: mapkitToken(context.env), site: context.request?.url });
  if (!html) return context.next();
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=60", ...securityHeaders },
  });
}

const images = {
  og: { format: "png", extension: ".png", type: "image/png", kinds: ["r", "u", "e", "c", "g", "x"] },
  photo: { format: "photo", extension: ".jpg", type: "image/jpeg", kinds: ["u", "c"] },
};

/** /og/<kind>/<key>.png (the preview image) and /photo/<kind>/<key>.jpg (a profile's or club's photo). */
export async function image(context, which) {
  const spec = images[which];
  const { kind, file } = context.params;
  const raw = typeof file === "string" && file.endsWith(spec.extension) ? file.slice(0, -spec.extension.length) : null;
  const key = spec.kinds.includes(kind) ? cleanKey(kind, raw) : null;
  const missing = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60", ...securityHeaders } });
  if (!key) return missing();
  try {
    const res = await fetch(url(kind, key, spec.format), { cf: { cacheTtlByStatus: { "200": 600, "404": 60, "400-599": 0 } } });
    if (res.status !== 200) return missing();
    return new Response(res.body, {
      headers: { "Content-Type": spec.type, "Cache-Control": "public, max-age=600", ...securityHeaders },
    });
  } catch {
    return new Response("Unavailable", { status: 503, headers: { "Cache-Control": "no-store", ...securityHeaders } });
  }
}
