// Tests for functions/ (the shared-link pages). Run with: node --test test/
// The link-preview function is stubbed: these check what the pages do with its answers.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { api, cleanKey, image, linkPage } from "../functions/_lib/links.js";
import { esc, renderPage } from "../functions/_lib/render.js";

const race = {
  kind: "race", title: "Singles · Open Women", name: "Anne <b>", handle: "anne_runs", hasPhoto: true, date: "Nov 21, 2026",
  finish: "1:24:00", endedEarly: false, caption: "Felt <strong> on the sleds", credit: "Splits in HybridSplits",
  sections: [{ category: "run", label: "Runs", time: "41:52" }, { category: "station", label: "Stations", time: "36:22" }],
  splits: [
    { name: "Run 1", category: "run", time: "5:00", elapsed: "5:00", seconds: 300, estimated: false },
    { name: "SkiErg", category: "station", time: "4:47", elapsed: "9:47", seconds: 287, estimated: true },
  ],
  pageTitle: "Anne: 1:24:00, Singles · Open Women", summary: "Anne finished Singles · Open Women in 1:24:00 on Nov 21, 2026.",
};
const views = {
  race,
  profile: { kind: "profile", name: "Anne", handle: "anne_runs", place: "Chicago, IL", hasPhoto: false, pageTitle: "Anne (@anne_runs)", summary: "Anne is on HybridSplits." },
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
const context = (params = {}) => ({ request: new Request("https://go.hybridsplits.gloaton.com/x"), params, next: async () => fallback });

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
  assert.equal(cleanKey("x", "anything"), null);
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

  stub(() => Response.json({ error: "not_found" }, { status: 404 }));
  assert.equal((await image(context({ kind: "u", file: "p_b.png" }), "og")).status, 404);
});
