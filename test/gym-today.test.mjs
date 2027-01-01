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

// The parts of a page, in the order they're in it.
function inOrder(html, parts) {
  let at = 0;
  for (const part of parts) {
    const next = html.indexOf(part, at);
    assert.ok(next >= 0, `${part} isn't after what comes before it`);
    at = next + part.length;
  }
}

test("a gym's page shows today's workout on its board: its day, who it's for, its steps, then where to book", () => {
  const html = renderPage({ ...gym, today }, gymId);
  // A screen reader gets sentences, and everyone else the drawing, which it isn't read.
  inOrder(html, ["today's workout.", "Thu, Dec 31", `<h3 class="bd-name" dir="auto">Long Way Round</h3>`, "For time, with a cap of 20 minutes, 3 rounds: Row 500 metres, Burpees 15 reps, step them.", "Plank 1 minute.",
    `class="bd-body bd-split" aria-hidden="true"`, ">500</b>", ">Burpees, step them<", "For time, 20 min cap", `aria-hidden="true"`,
    ">Strength</p>", ">Squat Day</h3>", "Back Squats, 4 sets of 5", ">book a class</a>", "Official club", `class="store-badge"`]);
  // One place to book, and the gym's other links where they were.
  assert.equal(html.split("https://book.example.com/ws?a=1&amp;b=2").length, 2);
  assert.ok(html.includes("on book.example.com</span>") && html.includes(">westloop.example.com</a></li>"));
  assert.ok(!renderPage({ ...gym, today, booking: null }, gymId).includes("book a class"));
});

test("a percent of best is on the board, and any other words about one stay words", () => {
  const page = (...steps) => renderPage({ ...gym, today: { day: "Thu, Dec 31", workouts: [{ name: "Squat Day", label: null, blocks: [{ heading: null, steps: steps.map((text) => ({ text, note: null })) }] }] } }, gymId);
  const html = page("Back Squats 5 × 5 at 75%", "Deadlifts 5, 3, 1 at 70%, 80%, 90%", "Front Squats 3 × 5 at 65%, any, 85%", "Bench Press 3 × 8 at 70% + Pull-ups 3 × 8");
  inOrder(html, ["Back Squats, 5 sets of 5 at 75 percent of best.", "Deadlifts, 1 set of 5 at 70 percent of best, then 1 set of 3 at 80", "Bench Press, 3 sets of 8 at 70 percent of best, alternating with Pull-ups, 3 sets of 8.",
    `class="bd-body"`, ">at 75% of best</b>", ">5\u00a0at\u00a070%, 3\u00a0at\u00a080%, 1\u00a0at\u00a090% of best</b>", ">at 65%, any weight, 85% of best</b>", ">at 70% of best</b>"]);
  for (const text of ["Back Squats 5 × 5 build to 85%", "Back Squats 5 × 5, last set @ 85%", "Back Squats 5 × 5 at 120%", "Back Squats 3 × 5 at 65%, 75%"]) {
    const words = page(text);
    assert.ok(words.includes(text) && !/percent of best|% of best/.test(words), text);
  }
});

test("a workout's other ways are on smaller boards under it, by what the gym calls them", () => {
  const ways = [{ label: "New here", name: "Half of It", blocks: [{ heading: "3 rounds", steps: [{ text: "Run 400 m", note: null }, { text: "Wall Balls 10 reps", note: null }] }] },
    { label: "No barbell", name: "Ask at the Desk", blocks: [] }];
  const page = (w) => renderPage({ ...gym, today: { day: "Thu, Dec 31", workouts: [w] } }, gymId), one = today.workouts[0], html = page({ ...one, ways });
  inOrder(html, [">Long Way Round</h3>", "other ways</h4>", "bd-small", ">New here</p>", ">Half of It</h5>", "3 rounds: run 400 metres, Wall Balls 10 reps.", ">No barbell</p>", "<h5>Ask at the Desk</h5>", ">book a class</a>"]);
  // Without any, and from a function that doesn't send them, nothing says there could be.
  for (const none of [undefined, null, []]) { const plain = page({ ...one, ways: none }); assert.ok(!plain.includes("other ways") && !plain.includes(`class="ways"`)); }
});

test("there's one moon on the page, and only a gym's page with a workout loads what a board needs", () => {
  const moons = (page) => page.split(`class="moon"`).length + page.split(`class="bd-moon"`).length - 2, has = (page) => page.includes("/board.css");
  const two = renderPage({ ...gym, today }, gymId), typed = renderPage({ ...gym, today: { day: "d", workouts: [{ name: "n", label: null, blocks: [] }] } }, gymId), none = renderPage(gym, gymId);
  assert.deepEqual([two, typed, none].map(moons), [1, 1, 1]);
  assert.deepEqual([two, typed, none, renderPage(club, "MMMM7777")].map(has), [true, true, false, false]);
  // It's all drawn by the server: nothing more runs in the browser.
  const scripts = (page) => page.match(/<script[^>]*>/g).filter((s) => !s.includes("moon.js"));
  assert.deepEqual(scripts(two), scripts(none));
});

test("words a board can't say exactly stay words, as a list", () => {
  const html = renderPage({ ...gym, today: { day: "d", workouts: [{ name: "Coach's Choice", label: null, blocks: [
    { heading: "3 rounds, or 4 if you're early", steps: [{ text: "Row 500 m", note: null }, { text: "Burpees 15 reps", note: "step them" }] }] }] } }, gymId);
  inOrder(html, ["<h3>Coach&#39;s Choice</h3>", "3 rounds, or 4 if you&#39;re early</p>", "<li>Row 500 m</li>", `<li>Burpees 15 reps <span class="step-note">step them</span></li>`]);
  assert.ok(!html.includes("bd-body"));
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
  // The same on a board: in its name, who it's for, a note, and another way's.
  const board = (text) => { const one = { name: text, label: text, blocks: [{ heading: null, steps: [{ text: "Row 500 m", note: text }] }] }; return renderPage({ ...gym, today: { day: "d", workouts: [{ ...one, ways: [one] }] } }, gymId); };
  assert.ok(board(bad).includes("bd-body"));
  assert.equal(tags(board(bad)), tags(board("n")));
  assert.ok(!board(bad).includes("<img src=x") && !/ on\w+=/.test(board(bad).replace(/>[^<]*/g, ">")));
});

test("the preview a messaging app keeps never has the workout", () => {
  const head = (page) => page.split("</head>")[0].replace(/\n *<(link rel="stylesheet"|script)[^>]*>(<\/script>)?/g, "");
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
