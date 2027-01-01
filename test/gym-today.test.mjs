// Today's workout on a gym's page (functions/_lib/render.js), shown only when its managers turned it on: the order of
// the page, that markup typed into one is only text, and that one taken down goes soon. Run with: node --test test/
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { linkPage } from "../functions/_lib/links.js";
import { renderPage } from "../functions/_lib/render.js";

const fetched = globalThis.fetch;
afterEach(() => { globalThis.fetch = fetched; });

// As the function's view.ts writes them.
const gymId = "4b0e5c1e-58d4-4a8e-9c55-0d3b1c7f9e21";
const gym = {
  kind: "gym", title: "A gym in Chicago, IL", placeId: "I1A2B3C4D5E6F7", place: "Chicago, IL",
  mapsURL: "https://maps.apple.com/place?place-id=I1A2B3C4D5E6F7", members: 42, membersText: "42 members", managed: true,
  description: "Sleds and rowers.", website: { url: "https://westloop.example.com/", label: "westloop.example.com" },
  booking: { url: "https://book.example.com/ws?a=1&b=2", label: "book.example.com" }, instagram: null,
  officialClub: { name: "West Loop Sleds", membersText: "9 members" }, pageTitle: "A gym in Chicago, IL", summary: "42 members on Gloaton.",
};
const club = { kind: "club", name: "South Loop Runners", place: null, members: 2, membersText: "2 members", description: null, hasPhoto: false, code: "MMMM-7777", pageTitle: "South Loop Runners", summary: "A club." };

const today = { day: "Thu, Dec 31", workouts: [
  { name: "Long Way Round", label: null, blocks: [
    { heading: "3 rounds for time, with a cap of 20 minutes", steps: [{ text: "Row 500 m", note: null }, { text: "Burpees 15 reps", note: "step them" }] },
    { heading: null, steps: [{ text: "Plank 1 min", note: null }] }] },
  { name: "Squat Day", label: "Strength", blocks: [{ heading: null, steps: [{ text: "Back Squats 4 × 5", note: "rest 2 min" }] }] },
] };

test("a gym's page shows today's workout: its day, who it's for, its steps, then where to book", () => {
  const html = renderPage({ ...gym, today }, gymId);
  const order = ["today's workout.", "Thu, Dec 31", "<h3>Long Way Round</h3>", "3 rounds for time, with a cap of 20 minutes", "<li>Row 500 m</li>",
    `<li>Burpees 15 reps <span class="step-note">step them</span></li>`, "<li>Plank 1 min</li>", ">Strength</p>", "<h3>Squat Day</h3>", "rest 2 min", ">book a class</a>", "Official club", `class="store-badge"`];
  const places = order.map((part) => html.indexOf(part));
  assert.ok(places.every((at, i) => at > (places[i - 1] ?? 0)), String(places));
  // One place to book, and the gym's other links where they were.
  assert.equal(html.split("https://book.example.com/ws?a=1&amp;b=2").length, 2);
  assert.ok(html.includes("on book.example.com</span>") && html.includes(">westloop.example.com</a></li>"));
  assert.ok(!renderPage({ ...gym, today, booking: null }, gymId).includes("book a class"));
});

test("without one, and from a function that doesn't know it, the page is as it was", () => {
  const plain = renderPage(gym, gymId);
  for (const none of [undefined, null, { day: "Thu, Dec 31", workouts: [] }]) assert.equal(renderPage({ ...gym, today: none }, gymId), plain);
  assert.ok(!/workout|class="today"/i.test(plain.split("<main")[1].split(`class="get"`)[0]));
  assert.ok(plain.includes("Book a class on book.example.com"));
  // No other kind of link can show one.
  assert.ok(!renderPage({ ...club, today }, "MMMM7777").includes("Long Way Round"));
});

test("markup typed into a workout is only ever text", () => {
  const bad = `"><img src=x onerror=alert(1)><script>alert(1)</script>'</li></main>{{}}\u202e`;
  const html = renderPage({ ...gym, booking: { url: `https://book.example.com/"onclick="x`, label: bad }, today: { day: bad, workouts: [
    { name: bad, label: bad, blocks: [{ heading: bad, steps: [{ text: bad, note: bad }] }] }] } }, gymId);
  const clean = renderPage({ ...gym, today: { day: "d", workouts: [{ name: "n", label: "l", blocks: [{ heading: "h", steps: [{ text: "t", note: "o" }] }] }] } }, gymId);
  const tags = (page) => (page.match(/<\/?[a-z][a-z0-9]*/gi) ?? []).join(" ");
  assert.equal(tags(html), tags(clean), "not one tag more than a plain one has");
  assert.ok(!html.includes("<img src=x") && !html.includes(`"onclick=`) && html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  // And a script that got in wouldn't run.
  assert.ok(/script-src 'self';/.test(html) && !/script-src[^;]*unsafe-inline/.test(html));
});

test("the preview a messaging app keeps never has the workout", () => {
  const head = (page) => page.split("</head>")[0];
  assert.equal(head(renderPage({ ...gym, today }, gymId)), head(renderPage(gym, gymId)));
});

test("a workout that's taken down goes within two minutes", async () => {
  let asked;
  globalThis.fetch = async (_, init) => { asked = init; return Response.json({ ...gym, today }); };
  const res = await linkPage({ request: new Request("https://go.gloaton.com/x"), params: {}, env: {}, next: () => assert.fail("it has a page") }, "g", gymId);
  assert.ok((await res.text()).includes("Long Way Round"));
  assert.equal(res.headers.get("Cache-Control"), "public, max-age=60");
  assert.deepEqual(asked.cf.cacheTtlByStatus, { 200: 60, 404: 60, "400-599": 0 });
});
