// Tests for functions/ (the shared-link pages). Run with: node --test test/
// The link-preview function is stubbed: these check what the pages do with its answers.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { readFileSync } from "node:fs";
import { api, cleanKey, image, linkPage, mapkitToken } from "../functions/_lib/links.js";
import { footer, header } from "../functions/_lib/frame.js";
import { esc, host, hosts, renderPage, siteFor } from "../functions/_lib/render.js";

const race = {
  kind: "race", title: "Singles · Open Women", name: "Anne <b>", handle: "anne_runs", hasPhoto: true, date: "Nov 21, 2026",
  finish: "1:24:00", endedEarly: false, caption: "Felt <strong> on the sleds", credit: "Splits in Gloaton",
  sections: [{ category: "run", label: "Runs", time: "41:52" }, { category: "station", label: "Stations", time: "36:22" }],
  splits: [
    { name: "Run 1", category: "run", time: "5:00", elapsed: "5:00", seconds: 300, estimated: false },
    { name: "SkiErg", category: "station", time: "4:47", elapsed: "9:47", seconds: 287, estimated: true },
  ],
  pageTitle: "Anne: 1:24:00, Singles · Open Women", summary: "Anne finished Singles · Open Women in 1:24:00 on Nov 21, 2026.",
};
const views = {
  race,
  profile: { kind: "profile", name: "Anne", handle: "anne_runs", place: "Chicago, IL", hasPhoto: false, pageTitle: "Anne (@anne_runs)", summary: "Anne is on Gloaton." },
  event: { kind: "event", title: "Long Run", when: "Sat, Dec 5, 2026 · 9:00 AM CST", day: "Sat, Dec 5, 2026", time: "9:00 AM CST", place: "Chicago, IL",
           host: "Anne", going: 3, goingText: "3 going", cancelled: false, code: "ABCD-2345", pageTitle: "Long Run", summary: "Join it." },
  club: { kind: "club", name: "South Loop Runners", place: "Chicago, IL", members: 2, membersText: "2 members", description: "Saturday miles.",
          hasPhoto: true, code: "MMMM-7777", pageTitle: "South Loop Runners", summary: "A club." },
};

const realFetch = globalThis.fetch;
let calls = [];
function stub(respond) {
  calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return respond(new URL(url));
  };
}
afterEach(() => { globalThis.fetch = realFetch; });

const fallback = new Response("static 404.html", { status: 404 });
const context = (params = {}, env = {}, origin = "https://go.hybridsplits.gloaton.com") =>
  ({ request: new Request(`${origin}/x`), params, env, next: async () => fallback });

// As the function's view.ts draws a gym and a verified coach (2.0).
const gymId = "4b0e5c1e-58d4-4a8e-9c55-0d3b1c7f9e21";
const gym = {
  kind: "gym", title: "A gym in Chicago, IL", placeId: "I1A2B3C4D5E6F7", place: "Chicago, IL",
  mapsURL: "https://maps.apple.com/place?place-id=I1A2B3C4D5E6F7", members: 42, membersText: "42 members", managed: true,
  description: "Sleds <b>and</b> rowers.", website: { url: "https://westloop.example.com/", label: "westloop.example.com" },
  instagram: { url: "https://www.instagram.com/westloopfit/", label: "@westloopfit" },
  officialClub: { name: "West Loop Sleds", membersText: "9 members" },
  pageTitle: "A gym in Chicago, IL", summary: "42 members on Gloaton. Managed by the gym.",
};
const coach = {
  ...views.profile, name: "Kim", handle: "coach_kim", hasPhoto: true, pageTitle: "Kim (@coach_kim), coach", summary: "Coach.",
  coach: {
    headline: "Race strategy <for> your first race", specialties: ["Race Strategy", "First Race"],
    badge: { credential: "Level 2", checked: "4 Nov 2026",
             text: "Gloaton checked on 4 Nov 2026 that this coach holds Level 2. We don't check or supervise their coaching." },
    gym: { placeId: "I1A2B3C4D5E6F7", place: "Chicago, IL", mapsURL: "https://maps.apple.com/place?place-id=I1A2B3C4D5E6F7", path: `/g/${gymId}` },
  },
};
const token = "eyJhbGciOiJFUzI1NiJ9.eyJpc3MiOiJURUFNIn0.c2lnbmF0dXJl";

test("keys are read as the app reads them", () => {
  assert.equal(cleanKey("r", "linkTokenAnne000000000"), "linkTokenAnne000000000");
  assert.equal(cleanKey("r", "short"), null);
  assert.equal(cleanKey("r", "bad%token%20000000000000"), null);
  assert.equal(cleanKey("u", "Anne_Runs"), "anne_runs");
  assert.equal(cleanKey("u", "a"), null);
  assert.equal(cleanKey("e", "abcd-2345"), "ABCD2345");
  assert.equal(cleanKey("c", "xoyz%20l234"), "X0YZ1234");
  assert.equal(cleanKey("e", "ABCDU345"), null);
  assert.equal(cleanKey("e", "%E0%A4%A"), null);
  assert.equal(cleanKey("x", "7k2m-9qxr"), "7K2M9QXR");
  assert.equal(cleanKey("x", "short"), null);
  assert.equal(cleanKey("z", "anything"), null);
  assert.equal(cleanKey("g", gymId.toUpperCase()), gymId);
  assert.equal(cleanKey("g", "I1A2B3C4D5E6F7"), null);
  assert.equal(cleanKey("g", gymId + "0"), null);
  assert.equal(cleanKey("k", "ABCD2345"), null, "a coach's code has no drawn page");
});

test("a link with a page draws it, asking the function once", async () => {
  stub(() => Response.json(views.race));
  const res = await linkPage(context(), "r", "linkTokenAnne000000000");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "text/html; charset=utf-8");
  assert.equal(res.headers.get("X-Robots-Tag"), "noindex");
  assert.equal(calls.length, 1);
  const asked = new URL(calls[0].url);
  assert.equal(asked.origin + asked.pathname, api);
  assert.deepEqual(Object.fromEntries(asked.searchParams), { kind: "r", key: "linkTokenAnne000000000", format: "json" });
  const html = await res.text();
  assert.match(html, /<meta property="og:image" content="https:\/\/go\.hybridsplits\.gloaton\.com\/og\/r\/linkTokenAnne000000000\.png">/);
  assert.match(html, /app-argument=https:\/\/go\.hybridsplits\.gloaton\.com\/r\/linkTokenAnne000000000/);
});

test("no page, a bad key or an unreachable function falls back to the static page", async () => {
  stub(() => Response.json({ error: "not_found" }, { status: 404 }));
  assert.equal(await linkPage(context(), "r", "connTokenAnne000000000"), fallback);
  stub(() => Response.json({ error: "Unavailable" }, { status: 503 }));
  assert.equal(await linkPage(context(), "u", "anne_runs"), fallback);
  stub(() => { throw new TypeError("network"); });
  assert.equal(await linkPage(context(), "e", "ABCD2345"), fallback);
  stub(() => Response.json({ kind: "something new" }));
  assert.equal(await linkPage(context(), "c", "MMMM7777"), fallback);
  stub(() => assert.fail("a bad key shouldn't reach the function"));
  assert.equal(await linkPage(context(), "u", "<script>"), fallback);
});

test("everything from the function is escaped", () => {
  const html = renderPage(views.race, "linkTokenAnne000000000");
  assert.ok(!html.includes("<b>") && !html.includes("<strong> on"));
  assert.ok(html.includes("Anne &lt;b&gt;"));
  assert.ok(html.includes("Felt &lt;strong&gt; on the sleds"));
  assert.equal(esc(`"'&<>`), "&quot;&#39;&amp;&lt;&gt;");
});

test("a race page has the splits, and the athlete's profile and photo", () => {
  const html = renderPage(views.race, "linkTokenAnne000000000");
  assert.ok(html.includes(`<p class="finish">1:24:00</p>`));
  assert.ok(html.includes(`<a href="/u/anne_runs">@anne_runs</a>`));
  assert.ok(html.includes(`src="/photo/u/anne_runs.jpg"`));
  assert.ok(html.includes(`<th scope="row"><span class="dot"></span>SkiErg</th><td><span class="est">est.</span>4:47</td><td>9:47</td>`));
  assert.ok(html.includes(`style="flex-grow: 287"`));
  // Someone not on public leaderboards: their name only.
  const plain = renderPage({ ...views.race, handle: null, hasPhoto: false }, "publicTokenBob00000000");
  assert.ok(!plain.includes("/u/") && !plain.includes("/photo/"));
});

test("profile, event and club pages", () => {
  const profile = renderPage(views.profile, "anne_runs");
  assert.ok(profile.includes(`<h1>Anne</h1>`) && profile.includes(`@anne_runs`) && profile.includes("Chicago, IL"));
  assert.ok(profile.includes(`class="avatar big initials"`) && !profile.includes("/photo/"));

  const event = renderPage(views.event, "ABCD2345");
  assert.ok(event.includes(`<span class="code">ABCD-2345</span>`));
  assert.ok(event.includes(`<li class="going">3 going</li>`));
  assert.ok(event.includes("Community › Events"));
  const cancelled = renderPage({ ...views.event, cancelled: true }, "ABCD2345");
  assert.ok(cancelled.includes("The host cancelled this event.") && !cancelled.includes(`class="code"`));

  const club = renderPage(views.club, "MMMM7777");
  assert.ok(club.includes(`src="/photo/c/MMMM7777.jpg"`) && club.includes("Community › Clubs") && club.includes("Saturday miles."));
  assert.equal(renderPage({ kind: "other" }, "x"), null);
});

test("images come through this site", async () => {
  stub(() => new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } }));
  const res = await image(context({ kind: "e", file: "abcd-2345.png" }), "og");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("Content-Type"), "image/png");
  assert.equal(new URL(calls[0].url).searchParams.get("key"), "ABCD2345");
  assert.equal(new URL(calls[0].url).searchParams.get("format"), "png");

  const photo = await image(context({ kind: "u", file: "anne_runs.jpg" }), "photo");
  assert.equal(photo.headers.get("Content-Type"), "image/jpeg");
  assert.equal(new URL(calls[1].url).searchParams.get("format"), "photo");

  stub(() => assert.fail("shouldn't ask"));
  assert.equal((await image(context({ kind: "r", file: "linkTokenAnne000000000.jpg" }), "photo")).status, 404, "races have no photo of their own");
  assert.equal((await image(context({ kind: "u", file: "anne_runs.gif" }), "og")).status, 404);
  assert.equal((await image(context({ kind: "x", file: "anne_runs.png" }), "og")).status, 404);
  assert.equal((await image(context({ kind: "x", file: "7K2M9QXR.jpg" }), "photo")).status, 404, "nor do challenges");

  stub(() => Response.json({ error: "not_found" }, { status: 404 }));
  assert.equal((await image(context({ kind: "u", file: "p_b.png" }), "og")).status, 404);
});

test("the app opens gym, coach and challenge links", () => {
  const aasa = JSON.parse(readFileSync(new URL("../.well-known/apple-app-site-association", import.meta.url), "utf8"));
  const paths = aasa.applinks.details[0].components.map((c) => c["/"]);
  assert.deepEqual(paths, ["/u/*", "/r/*", "/e/*", "/c/*", "/g/*", "/k/*", "/x/*"]);
  const routes = JSON.parse(readFileSync(new URL("../_routes.json", import.meta.url), "utf8"));
  assert.ok(routes.include.includes("/g/*") && routes.include.includes("/x/*") && !routes.include.includes("/k/*"), "functions draw /g/ and /x/; /k/ stays the static page");
});

test("a MapKit JS token is only used when it looks like one", () => {
  assert.equal(mapkitToken({ MAPKIT_JS_TOKEN: ` ${token}\n` }), token);
  assert.equal(mapkitToken({ MAPKIT_JS_TOKEN: "" }), null);
  assert.equal(mapkitToken({}), null);
  assert.equal(mapkitToken(undefined), null);
  assert.equal(mapkitToken({ MAPKIT_JS_TOKEN: `${token}"><script>` }), null);
});

test("a gym page says where the gym is, and never names it itself", () => {
  const html = renderPage(gym, gymId);
  assert.ok(html.includes(`<h1 data-place-name>A gym in Chicago, IL</h1>`));
  assert.ok(html.includes(`<title>A gym in Chicago, IL · Gloaton</title>`));
  assert.ok(html.includes(`content="https://go.hybridsplits.gloaton.com/og/g/${gymId}.png"`));
  assert.ok(html.includes(`data-apple-place="I1A2B3C4D5E6F7"`));
  assert.ok(html.includes(`<a href="https://maps.apple.com/place?place-id=I1A2B3C4D5E6F7">Open in Apple Maps</a>`));
  assert.ok(html.includes(`<li>42 members</li><li>Managed by the gym</li>`));
  assert.ok(html.includes("Sleds &lt;b&gt;and&lt;/b&gt; rowers.") && !html.includes("<b>and</b>"));
  assert.ok(html.includes(`<a href="https://westloop.example.com/" rel="nofollow ugc noopener">westloop.example.com</a>`));
  assert.ok(html.includes(`<a href="https://www.instagram.com/westloopfit/" rel="nofollow ugc noopener">@westloopfit</a>`));
  assert.ok(html.includes(`<strong>West Loop Sleds</strong> · 9 members`));
  assert.ok(html.includes("Community › Gyms"));
  // Without a token: no MapKit, and the usual policy.
  assert.ok(!html.includes("place.js") && !html.includes("apple-mapkit"));
  assert.ok(html.includes(`script-src 'self';`));
  const bare = renderPage({ ...gym, members: 0, managed: false, website: null, instagram: null, officialClub: null, description: null }, gymId);
  assert.ok(!bare.includes(`class="facts"`) && !bare.includes(`class="links"`) && !bare.includes(`class="official"`));
});

test("with a token, a gym page loads MapKit JS to show the name beside an Apple map", () => {
  const html = renderPage(gym, gymId, { mapkitToken: token });
  assert.ok(html.includes(`<script src="/js/place.js" data-token="${token}" defer></script>`));
  assert.ok(html.includes("script-src 'self' https://cdn.apple-mapkit.com 'wasm-unsafe-eval'"));
  assert.ok(html.includes("connect-src 'self' https://*.apple-mapkit.com"));
  assert.ok(html.includes(`<div class="place-map" hidden></div>`));
  // Pages without a gym never load it, token or not.
  for (const v of [views.race, views.profile, views.event, views.club]) {
    const other = renderPage(v, "ABCD2345", { mapkitToken: token });
    assert.ok(!other.includes("place.js") && !other.includes("apple-mapkit"), v.kind);
  }
});

// As the function's view.ts draws a gym that has our own name (from our gym list, or its managers').
const named = {
  ...gym, title: "Fortius <Fitness>", name: "Fortius <Fitness>", subtitle: "A gym in San Diego, CA", place: "San Diego, CA",
  address: "3045 Rosecrans St, San Diego", point: { latitude: 32.7503, longitude: -117.2111 }, credit: "Gym data from Overture Maps",
  placeId: null, mapsURL: null, pageTitle: "Fortius <Fitness>",
  summary: "A gym in San Diego, CA. 42 members on Gloaton. Managed by the gym. See who trains at Fortius <Fitness>, its clubs and its leaderboard in Gloaton.",
};

test("a gym from our own list only: our name, its address and the list's credit, and nothing of Apple's", () => {
  const html = renderPage(named, gymId);
  assert.ok(html.includes(`<h1>Fortius &lt;Fitness&gt;</h1>`) && !html.includes("<Fitness>"));
  assert.ok(html.includes(`<title>Fortius &lt;Fitness&gt; · Gloaton</title>`));
  assert.ok(html.includes(`<meta property="og:title" content="Fortius &lt;Fitness&gt;">`));
  assert.ok(html.includes(`<meta name="description" content="A gym in San Diego, CA. 42 members on Gloaton.`));
  // The address, then the credit under it, then the facts.
  const at = (text) => html.indexOf(text);
  assert.ok(at(`<p class="place">3045 Rosecrans St, San Diego</p>`) > at("<h1>"));
  assert.ok(at(`<p class="data-credit">Gym data from Overture Maps</p>`) > at(`<p class="place">`));
  assert.ok(at(`<ul class="facts">`) > at(`class="data-credit"`));
  // The page keeps our name: nothing for js/place.js to replace, and no Apple place to look up.
  assert.ok(!html.includes("data-place-name") && !html.includes("data-place-title") && !html.includes("data-place-where"));
  assert.ok(!html.includes("data-apple-place") && !html.includes("maps.apple.com") && !html.includes("Open in Apple Maps"));
  assert.ok(html.includes(`<div class="spot" data-point="32.7503,-117.2111" data-gym-name="Fortius &lt;Fitness&gt;">`));
  // Our point gets a pin on an Apple map, with a token.
  assert.ok(html.includes(`<div class="place-map" hidden></div>`));
  assert.ok(!html.includes("place.js") && html.includes(`script-src 'self';`));
  const mapped = renderPage(named, gymId, { mapkitToken: token });
  assert.ok(mapped.includes(`<script src="/js/place.js" data-token="${token}" defer></script>`));
  assert.ok(mapped.includes("script-src 'self' https://cdn.apple-mapkit.com 'wasm-unsafe-eval'"));
  // Without an address, the metro.
  const noAddress = renderPage({ ...named, address: null }, gymId);
  assert.ok(noAddress.includes(`<p class="place">San Diego, CA</p>`) && noAddress.includes(`class="data-credit"`));
});

test("a gym on Apple Maps with our name: our name, and Apple's map and link", () => {
  const html = renderPage({ ...named, placeId: "I1A2B3C4D5E6F7", mapsURL: gym.mapsURL }, gymId, { mapkitToken: token });
  assert.ok(html.includes(`<h1>Fortius &lt;Fitness&gt;</h1>`) && !html.includes("data-place-name"));
  assert.ok(html.includes(`<div class="spot" data-apple-place="I1A2B3C4D5E6F7" data-point="32.7503,-117.2111" data-gym-name="Fortius &lt;Fitness&gt;">`));
  assert.ok(html.includes(`<div class="place-map" hidden></div>`));
  assert.ok(html.includes(`<a href="https://maps.apple.com/place?place-id=I1A2B3C4D5E6F7">Open in Apple Maps</a>`));
  assert.ok(html.includes(`<script src="/js/place.js" data-token="${token}" defer></script>`));
  // Named by its managers only: no address, point or credit, and Apple's map as before.
  const managers = renderPage({ ...named, placeId: "I1A2B3C4D5E6F7", mapsURL: gym.mapsURL, address: null, point: null, credit: null }, gymId);
  assert.ok(managers.includes(`<p class="place">San Diego, CA</p>`) && !managers.includes("data-credit") && !managers.includes("data-point"));
  assert.ok(managers.includes(`data-apple-place="I1A2B3C4D5E6F7"`) && managers.includes("Open in Apple Maps"));
});

test("a gym with neither our name nor an Apple place says where it is, with no map", () => {
  const html = renderPage({ ...gym, placeId: null, mapsURL: null, name: null, address: null, point: null, credit: null }, gymId, { mapkitToken: token });
  assert.ok(html.includes(`<h1 data-place-name>A gym in Chicago, IL</h1>`));
  assert.ok(!html.includes("place-map") && !html.includes("data-apple-place") && !html.includes("data-point"));
  assert.ok(!html.includes("maps.apple.com") && !html.includes("place.js") && !html.includes("apple-mapkit"));
  // A point without our name isn't drawn: there'd be nothing to call the pin.
  const pointOnly = renderPage({ ...gym, placeId: null, mapsURL: null, point: { latitude: 1, longitude: 2 } }, gymId);
  assert.ok(!pointOnly.includes("place-map"));
  // A point that isn't two numbers isn't passed to the page.
  const odd = renderPage({ ...named, point: { latitude: "1\"><script>", longitude: 2 } }, gymId);
  assert.ok(!odd.includes("data-point") && !odd.includes("<script>"));
});

test("linkPage hands the site's token to the page", async () => {
  stub(() => Response.json(gym));
  const res = await linkPage(context({}, { MAPKIT_JS_TOKEN: token }), "g", gymId.toUpperCase());
  assert.equal(res.status, 200);
  assert.deepEqual(Object.fromEntries(new URL(calls[0].url).searchParams), { kind: "g", key: gymId, format: "json" });
  assert.ok((await res.text()).includes(`data-token="${token}"`));
  stub(() => assert.fail("a bad gym id shouldn't reach the function"));
  assert.equal(await linkPage(context(), "g", "not-a-gym"), fallback);
});

test("a verified coach's profile has their section", () => {
  const html = renderPage(coach, "coach_kim");
  assert.ok(html.includes(`<p class="eyebrow verified"><span class="check" aria-hidden="true">✓</span>Verified Coach</p>`));
  assert.ok(html.includes(`<p class="headline">Race strategy &lt;for&gt; your first race</p>`));
  assert.ok(html.includes(`<ul class="tags"><li>Race Strategy</li><li>First Race</li></ul>`));
  assert.ok(html.includes(`<p class="gym-line">Coaches at <a href="/g/${gymId}"><span data-place-name>a gym in Chicago, IL</span></a></p>`));
  assert.ok(html.includes("We don&#39;t check or supervise their coaching."));
  assert.ok(html.includes("ask to be coached"));
  assert.ok(html.includes(`src="/photo/u/coach_kim.jpg"`));
  // A gym without a page of its own isn't linked; no gym, no map.
  const quiet = renderPage({ ...coach, coach: { ...coach.coach, gym: { ...coach.coach.gym, path: null, place: null } } }, "coach_kim");
  assert.ok(quiet.includes(`Coaches at <span data-place-name>their gym</span>`) && !quiet.includes("/g/"));
  const noGym = renderPage({ ...coach, coach: { ...coach.coach, gym: null, specialties: [] } }, "coach_kim", { mapkitToken: token });
  assert.ok(!noGym.includes("data-apple-place") && !noGym.includes("place.js") && !noGym.includes(`class="tags"`));
  // Our name for their gym, when we have one; one that isn't on Apple Maps gets no Apple map or link.
  const listed = renderPage({ ...coach, coach: { ...coach.coach, gym: { ...coach.coach.gym, placeId: null, mapsURL: null, name: "Fortius & Co" } } },
                            "coach_kim", { mapkitToken: token });
  assert.ok(listed.includes(`<p class="gym-line">Coaches at <a href="/g/${gymId}">Fortius &amp; Co</a></p>`));
  assert.ok(!listed.includes("maps.apple.com") && !listed.includes("data-apple-place") && !listed.includes("place-map"));
  assert.ok(!listed.includes("data-place-name") && !listed.includes("place.js"));
  const both = renderPage({ ...coach, coach: { ...coach.coach, gym: { ...coach.coach.gym, name: "Fortius & Co" } } }, "coach_kim", { mapkitToken: token });
  assert.ok(both.includes(`Coaches at <a href="/g/${gymId}">Fortius &amp; Co</a>`) && !both.includes("data-place-name"));
  assert.ok(both.includes(`data-apple-place="I1A2B3C4D5E6F7" data-gym-name="Fortius &amp; Co"`));
  assert.ok(both.includes(`<div class="place-map" hidden></div>`) && both.includes("Open in Apple Maps") && both.includes("place.js"));
  // Neither: where it is, with no map or Apple link.
  const neither = renderPage({ ...coach, coach: { ...coach.coach, gym: { ...coach.coach.gym, placeId: null, mapsURL: null, name: null } } },
                             "coach_kim", { mapkitToken: token });
  assert.ok(neither.includes(`Coaches at <a href="/g/${gymId}"><span data-place-name>a gym in Chicago, IL</span></a>`));
  assert.ok(!neither.includes("maps.apple.com") && !neither.includes("place-map") && !neither.includes("place.js"));
  // Anyone else's profile is as it was.
  const plain = renderPage(views.profile, "anne_runs", { mapkitToken: token });
  assert.ok(!plain.includes(`class="coach"`) && plain.includes("to see their races and bests"));
});

test("gym preview images come through this site; gyms have no photo", async () => {
  stub(() => new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } }));
  const res = await image(context({ kind: "g", file: `${gymId}.png` }), "og");
  assert.equal(res.status, 200);
  assert.deepEqual(Object.fromEntries(new URL(calls[0].url).searchParams), { kind: "g", key: gymId, format: "png" });
  stub(() => assert.fail("shouldn't ask"));
  assert.equal((await image(context({ kind: "g", file: `${gymId}.jpg` }), "photo")).status, 404);
  assert.equal((await image(context({ kind: "k", file: "ABCD2345.png" }), "og")).status, 404);
});

// The addresses a page names for itself: canonical, og:url, og:image and the smart banner's app-argument.
function selfLinks(html) {
  const pick = (re) => html.match(re)?.[1];
  return {
    canonical: pick(/<link rel="canonical" href="([^"]+)">/),
    url: pick(/<meta property="og:url" content="([^"]+)">/),
    image: pick(/<meta property="og:image" content="([^"]+)">/),
    banner: pick(/app-argument=([^"]+)">/),
  };
}

test("each host's pages point to that host, any other host to the first; the banner always to the first", async () => {
  assert.deepEqual(hosts, ["go.hybridsplits.gloaton.com", "go.gloaton.com"]);
  assert.equal(host, "https://go.hybridsplits.gloaton.com");
  const pages = [["r", "linkTokenAnne000000000", race], ["u", "anne_runs", views.profile], ["e", "ABCD2345", views.event],
                 ["c", "MMMM7777", views.club], ["g", gymId, gym]];
  const asked = [
    ["https://go.hybridsplits.gloaton.com", "https://go.hybridsplits.gloaton.com"],
    ["https://go.gloaton.com", "https://go.gloaton.com"],
    ["https://hybridsplits-links.pages.dev", host],
    ["https://go.gloaton.com.example.net", host],
    ["https://evil.example", host],
    ["http://localhost:8788", host],
  ];
  for (const [origin, expected] of asked) {
    for (const [kind, key, view] of pages) {
      stub(() => Response.json(view));
      const res = await linkPage(context({}, {}, origin), kind, key);
      assert.equal(res.status, 200, `${origin} /${kind}/`);
      const links = selfLinks(await res.text());
      assert.deepEqual(links, {
        canonical: `${expected}/${kind}/${key}`, url: `${expected}/${kind}/${key}`,
        image: `${expected}/og/${kind}/${key}.png`, banner: `${host}/${kind}/${key}`,
      }, `${origin} /${kind}/`);
    }
  }
  // Without an address, and for anything that isn't one of the two, the first host.
  assert.equal(selfLinks(renderPage(race, "linkTokenAnne000000000")).canonical, `${host}/r/linkTokenAnne000000000`);
  assert.equal(siteFor(undefined), host);
  assert.equal(siteFor("not a url"), host);
  assert.equal(siteFor("https://GO.GLOATON.COM/u/anne_runs"), "https://go.gloaton.com");
  assert.equal(siteFor("http://go.gloaton.com/u/anne_runs"), "https://go.gloaton.com", "always https");
  assert.equal(siteFor("https://x.go.gloaton.com/"), host);
  assert.equal(siteFor(`https://go.gloaton.com"><script>/`), host);
});

test("pages say Gloaton, and gym pages say to add it to your gyms", () => {
  for (const [v, key] of [[race, "linkTokenAnne000000000"], [views.profile, "anne_runs"], [views.event, "ABCD2345"],
                          [views.club, "MMMM7777"], [gym, gymId], [coach, "coach_kim"]]) {
    const html = renderPage(v, key, { site: "https://go.gloaton.com/x" });
    assert.ok(!/hybrid ?splits/i.test(html.replaceAll("go.hybridsplits.gloaton.com", "")), v.kind);
    assert.ok(html.includes(`<meta property="og:site_name" content="Gloaton">`), v.kind);
    assert.ok(html.includes(`<h2>don't have Gloaton yet?</h2>`), v.kind);
  }
  const html = renderPage(gym, gymId);
  assert.ok(html.includes("its clubs, events and leaderboard, and to add it to your gyms.</p>"));
  assert.ok(!html.includes("home gym"));
  assert.ok(renderPage(views.club, "MMMM7777").includes("<li>Open <strong>Gloaton</strong>.</li>"));

  // The static pages and their scripts too. The app ID in the universal-links file stays.
  for (const file of ["404.html", "index.html", "privacy.html", "terms.html", "support.html", "js/link.js", "js/place.js"]) {
    const text = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.ok(!/hybrid ?splits/i.test(text), file);
    assert.ok(text.includes("Gloaton"), file);
  }
  const aasa = JSON.parse(readFileSync(new URL("../.well-known/apple-app-site-association", import.meta.url), "utf8"));
  assert.deepEqual(aasa.applinks.details[0].appIDs, ["52W9LDCSND.dev.hybridsplits.app"]);
});

test("place.js names the MapKit callback it defines", () => {
  const text = readFileSync(new URL("../js/place.js", import.meta.url), "utf8");
  const callback = text.match(/setAttribute\("data-callback", "([A-Za-z]+)"\)/)?.[1];
  assert.equal(callback, "gloatonPlaces");
  assert.ok(text.includes(`window.${callback} = function`));
  // It finds the spots the pages draw: Apple's places and our own points, and keeps our names.
  assert.ok(text.includes(`querySelectorAll("[data-apple-place], [data-point]")`));
  assert.ok(text.includes(`getAttribute("data-gym-name")`));
});

test("place.js pins our own point when there's no Apple place, keeps our name, and shows Apple's only with its map", () => {
  // A small stand-in for MapKit JS and the page, enough to run place.js's own steps.
  const source = readFileSync(new URL("../js/place.js", import.meta.url), "utf8");
  function el(attrs = {}, children = []) {
    const node = {
      attrs: { ...attrs }, hidden: attrs.hidden !== undefined, textContent: attrs.text ?? "", children,
      getAttribute: (k) => (k in node.attrs ? node.attrs[k] : null), hasAttribute: (k) => k in node.attrs,
      setAttribute: (k, v) => { node.attrs[k] = String(v); },
      querySelector: (sel) => node.querySelectorAll(sel)[0] ?? null,
      querySelectorAll: (sel) => children.filter((c) => (sel === ".place-map" ? c.attrs.class === "place-map" : sel.slice(1, -1) in c.attrs)),
    };
    return node;
  }
  function run(spots, places) {
    const maps = [], appended = [];
    const document = {
      title: "page", currentScript: el({ "data-token": token }), head: { appendChild: (s) => appended.push(s) },
      createElement: () => el(),
      querySelectorAll: (sel) => (sel === "[data-apple-place], [data-point]"
        ? spots.filter((s) => s.hasAttribute("data-apple-place") || s.hasAttribute("data-point")) : []),
    };
    const window = {};
    const mapkit = {
      init() {}, FeatureVisibility: { Hidden: "hidden" }, Map: function (box) { this.box = box; maps.push(this); this.addAnnotation = (a) => { this.pin = a; }; },
      Coordinate: function (latitude, longitude) { this.latitude = latitude; this.longitude = longitude; },
      CoordinateRegion: function (c) { this.center = c; }, CoordinateSpan: function () {},
      MarkerAnnotation: function (c, o) { this.coordinate = c; this.title = o.title; },
      PlaceLookup: function () { this.getPlace = (id, done) => { if (places[id]) done(null, places[id]); else done(new Error("none")); }; },
    };
    new Function("document", "window", "mapkit", source)(document, window, mapkit);
    assert.equal(appended[0].getAttribute("data-callback"), "gloatonPlaces");
    window.gloatonPlaces();
    return { maps, document };
  }
  const box = () => el({ class: "place-map", hidden: "" });

  // Ours only: a pin at our point, called by our name.
  const ours = el({ "data-point": "32.7503,-117.2111", "data-gym-name": "Fortius Fitness" }, [box()]);
  let { maps } = run([ours], {});
  assert.equal(maps.length, 1);
  assert.deepEqual([maps[0].pin.coordinate.latitude, maps[0].pin.coordinate.longitude, maps[0].pin.title], [32.7503, -117.2111, "Fortius Fitness"]);
  assert.equal(maps[0].box.hidden, false);

  // On Apple Maps with our name: Apple's map, our name on the pin, and our name stays on the page.
  const h1 = el({ text: "Fortius Fitness" });
  const both = el({ "data-apple-place": "IAPPLE", "data-point": "1,2", "data-gym-name": "Fortius Fitness" }, [h1, box()]);
  ({ maps } = run([both], { IAPPLE: { name: "Apple's Name", coordinate: { latitude: 5, longitude: 6 } } }));
  assert.deepEqual([maps[0].pin.coordinate.latitude, maps[0].pin.title], [5, "Fortius Fitness"]);
  assert.equal(h1.textContent, "Fortius Fitness");
  // And if Apple can't find it, our point.
  ({ maps } = run([el({ "data-apple-place": "IGONE", "data-point": "1,2", "data-gym-name": "Fortius Fitness" }, [box()])], {}));
  assert.deepEqual([maps[0].pin.coordinate.latitude, maps[0].pin.title], [1, "Fortius Fitness"]);

  // No name of ours: Apple's name, with its map, as before.
  const name = el({ "data-place-name": "", text: "A gym in Chicago, IL" }), where = el({ "data-place-where": "", hidden: "" });
  const apple = el({ "data-apple-place": "IAPPLE", "data-place-title": "" }, [name, where, box()]);
  const page = run([apple], { IAPPLE: { name: "West Loop Strength", coordinate: { latitude: 5, longitude: 6 } } });
  assert.equal(page.maps[0].pin.title, "West Loop Strength");
  assert.equal(name.textContent, "West Loop Strength");
  assert.equal(where.hidden, false);
  assert.equal(page.document.title, "West Loop Strength · Gloaton");
  // Not found: nothing changes, and no map.
  const lost = el({ "data-place-name": "", text: "A gym in Chicago, IL" });
  ({ maps } = run([el({ "data-apple-place": "IGONE" }, [lost, box()])], {}));
  assert.equal(maps.length, 0);
  assert.equal(lost.textContent, "A gym in Chicago, IL");
  // A point that isn't one, or one without our name, draws nothing.
  ({ maps } = run([el({ "data-point": "91,0", "data-gym-name": "X" }, [box()]), el({ "data-point": "1,2" }, [box()])], {}));
  assert.equal(maps.length, 0);
});

test("each drawn page's App Store badge is a campaign link for its kind of page", () => {
  const ct = (html) => html.match(/class="store-badge" href="([^"]+)"/)[1];
  const link = (token) => `https://apps.apple.com/app/apple-store/id6840206697?pt=129833012&amp;ct=${token}&amp;mt=8`;
  assert.equal(ct(renderPage(views.race, "linkTokenAnne000000000")), link("link-race"));
  assert.equal(ct(renderPage(views.profile, "anne_runs")), link("link-profile"));
  assert.equal(ct(renderPage(coach, "coach_kim")), link("link-profile"));
  assert.equal(ct(renderPage(views.event, "ABCD2345")), link("link-event"));
  assert.equal(ct(renderPage(views.club, "MMMM7777")), link("link-club"));
  assert.equal(ct(renderPage(gym, gymId)), link("link-gym"));
  // The static page's fallback, before js/link.js names the kind of link.
  assert.ok(readFileSync(new URL("../404.html", import.meta.url), "utf8").includes(`href="${link("link-other")}"`));
});

test("only a race's page has colour: its disc has every part, in order, and no moon", () => {
  const html = renderPage(views.race, "linkTokenAnne000000000");
  const disc = html.match(/<svg class="race-disc"[^>]*>(.*?)<\/svg>/)[1];
  const parts = [...disc.matchAll(/<path class="(\w+)" style="--i:(\d+)" d="([^"]+)"\/>/g)];
  assert.deepEqual(parts.map((p) => [p[1], p[2]]), [["run", "0"], ["station", "1"]]);
  // Each part has its share of the dots: 300 of the 587 seconds were the run.
  const dots = parts.map((p) => p[3].match(/M/g).length);
  assert.ok(Math.abs(dots[0] / (dots[0] + dots[1]) - 300 / 587) < 0.01, String(dots));
  assert.ok(!html.includes("data-moon") && !html.includes("moon.js"));
  // No splits to show, or none with a time: no disc, and the page still draws.
  for (const splits of [[], [{ ...race.splits[0], seconds: 0 }]]) {
    const bare = renderPage({ ...race, splits }, "linkTokenAnne000000000");
    assert.ok(!bare.includes("race-disc") && bare.includes(`<p class="finish">1:24:00</p>`));
  }
  // A category is escaped wherever it's used.
  const odd = renderPage({ ...race, splits: [{ ...race.splits[0], category: `"><script>` }] }, "linkTokenAnne000000000");
  assert.ok(!odd.includes(`"><script>`));
  for (const [v, key] of [[views.profile, "anne_runs"], [views.event, "ABCD2345"], [views.club, "MMMM7777"], [gym, gymId], [coach, "coach_kim"]]) {
    const other = renderPage(v, key);
    assert.ok(other.includes("data-moon") && other.includes("/js/moon.js"), v.kind);
    assert.ok(!/class="(run|station|roxzone|finish|race-disc)"/.test(other), v.kind);
  }
});

test("every page has one h1, and the fallback page's header and footer match the drawn pages'", () => {
  for (const [v, key] of [[race, "linkTokenAnne000000000"], [views.profile, "anne_runs"], [views.event, "ABCD2345"],
                          [views.club, "MMMM7777"], [gym, gymId], [named, gymId], [coach, "coach_kim"]]) {
    const html = renderPage(v, key);
    assert.equal(html.match(/<h1[ >]/g).length, 1, v.kind);
    assert.ok(html.includes(header) && html.includes(footer), v.kind);
  }
  const page = readFileSync(new URL("../404.html", import.meta.url), "utf8");
  assert.ok(page.includes(header) && page.includes(footer));
});

test("an event's day and time each stay on one line, and are escaped", () => {
  const html = renderPage({ ...views.event, when: "Sat, Jan 9, 2027 · 8:00 AM – 9:30 AM <PST>" }, "ABCD2345");
  assert.ok(html.includes(`<p class="when"><span>Sat, Jan 9, 2027</span> · <span>8:00 AM – 9:30 AM &lt;PST&gt;</span></p>`));
});

// As the function's view.ts draws a challenge (2.6).
const challenge = {
  kind: "challenge", title: "December <b>Bench", goal: "Bench Press × 5", how: "The heaviest weight for the reps wins.",
  note: "Use safety bars or a spotter for heavy sets.", host: "Anne & co", phase: "running",
  startsAt: "2026-12-14T06:00:00Z", endsAt: "2026-12-21T05:59:00Z", when: "Ends Sun, Dec 20", peopleText: "2 people in it",
  best: "110 kg × 5", whoCanJoin: null, code: "7K2M-9QXR", pageTitle: "December Bench",
  summary: "A challenge from Anne: Bench Press × 5. Beat this: 110 kg × 5. Ends Sun, Dec 20. Join it in Gloaton.",
};

test("a challenge page has the number to beat, when it ends and the code", async () => {
  stub(() => Response.json(challenge));
  const res = await linkPage(context({}, {}, "https://go.gloaton.com"), "x", "7k2m-9qxr");
  assert.equal(res.status, 200);
  assert.deepEqual(Object.fromEntries(new URL(calls[0].url).searchParams), { kind: "x", key: "7K2M9QXR", format: "json" });
  const html = await res.text();
  assert.ok(html.includes("<h1>December &lt;b&gt;Bench</h1>") && !html.includes("<b>Bench"));
  assert.ok(html.includes(`<p class="when">Bench Press × 5</p>`));
  assert.ok(html.includes(`<p class="beat"><span>beat this</span> 110 kg × 5</p>`));
  assert.ok(html.includes(`<li>Ends <time datetime="2026-12-21T05:59:00Z" data-day>Sun, Dec 20</time></li><li>From Anne &amp; co</li><li>2 people in it</li>`));
  assert.ok(html.includes("Use safety bars or a spotter for heavy sets."));
  assert.ok(html.includes(`<span class="code">7K2M-9QXR</span>`) && html.includes("Community › Challenges"));
  assert.ok(html.includes(`<script src="/js/day.js" defer></script>`));
  assert.ok(html.includes(`content="https://go.gloaton.com/og/x/7K2M9QXR.png"`));
  assert.ok(html.includes("ct=link-challenge&amp;"));
});

test("a challenge page leaves out what it doesn't have", () => {
  // Named after its goal, with no result yet, not started, and for a club.
  const bare = renderPage({ ...challenge, title: "Fastest 1 km", goal: "Fastest 1 km", best: null, note: null, how: null, phase: "upcoming",
                            when: "Starts Mon, Dec 14", whoCanJoin: "Only the club's members can join." }, "7K2M9QXR");
  assert.equal(bare.match(/Fastest 1 km<\/(h1|p)>/g).length, 1, "the goal isn't said twice");
  assert.ok(!bare.includes(`class="beat"`));
  assert.ok(bare.includes(`<li>Starts <time datetime="2026-12-14T06:00:00Z" data-day>Mon, Dec 14</time></li>`));
  assert.ok(bare.includes("Only the club&#39;s members can join."));
  // Over: what won, and no way in.
  const over = renderPage({ ...challenge, phase: "ended", when: "Ended Sun, Dec 20" }, "7K2M9QXR");
  assert.ok(over.includes(`<span>the best</span> 110 kg × 5`) && over.includes("It's over."));
  assert.ok(!over.includes(`class="code"`) && !over.includes("Enter Code"));
});

test("the fallback page explains a challenge's code", () => {
  const page = readFileSync(new URL("../404.html", import.meta.url), "utf8");
  assert.ok(page.includes(`id="challenge-code"`) && page.includes("Community › Challenges"));
  const script = readFileSync(new URL("../js/link.js", import.meta.url), "utf8");
  assert.ok(script.includes(`x: "link-challenge"`) && script.includes(`x: { id: "challenge", title: "Challenge" }`));
});
