// A workout's board: the same three files as Gloaton Manage's, and what they say about the sample workouts here. The
// rules themselves are checked against RaceCore in the app's repository (web/manage/tests/board.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { boardOf, readWords, sentencesOf, shownOf, wordsOf } from "../functions/_lib/board.js";
import { closedBoard, markup, openBoard } from "../functions/_lib/board-view.js";

test("Gloaton Manage has the same three files", () => {
  // Both repositories check the same numbers, since neither has the other. When one of these files changes, change its
  // copy in the app's repository too (web/manage/site), and put the new number in both tests.
  const sum = (file) => createHash("sha256").update(readFileSync(new URL(`../${file}`, import.meta.url))).digest("hex").slice(0, 16);
  assert.deepEqual({ board: sum("functions/_lib/board.js"), view: sum("functions/_lib/board-view.js"), css: sum("board.css") }, SUMS);
});
const SUMS = { board: "29f3fc5f63e39a6b", view: "a64f91b1fa0ba95d", css: "555d80d56d077555" };

const move = (name, amount, note) => ({ station: null, move: name, amount, ...(note ? { note } : {}) });
const session = { name: "Threes", blocks: [{ repeats: 3, steps: [{ station: null, amount: 400 }, move("burpees", 10, "<b>slowly</b>")] }] };

test("a round is a number and a bracket, in sentences for a screen reader, and words are never markup", () => {
  const html = markup(openBoard(session, { name: "<i>Threes</i>", size: "whole" }));
  assert.match(html, /<b class="bd-num d1">3<\/b>.*class="bd-br"/s);
  assert.deepEqual(sentencesOf(boardOf(session)), ["3 rounds: run 400 metres, Burpees 10 reps, <b>slowly</b>."]);
  assert.ok(!/<b>slowly|<i>Threes/.test(html) && html.includes("&lt;b&gt;slowly"));
  assert.ok(!/ style=| on[a-z]+=|<script/.test(html));
  assert.match(markup(closedBoard(session)), /bd-closed/);
});

test("words from the server read back to the same board, and words that don't are left as words", () => {
  const back = readWords(wordsOf(session));
  assert.deepEqual(shownOf(boardOf(back), "whole").parts.map((p) => p.rows), shownOf(boardOf(session), "whole").parts.map((p) => p.rows));
  assert.equal(readWords([{ heading: "every other Tuesday", steps: ["Something 12 parsecs"] }]), null);
});
