// A workout's board on a page: a closed one for a list, and an open one with its moon and its shape. board.js says what
// goes on it and board.css how it looks. The same file is in two places, as board.js says at its top.
//
// Each gives a tree of [tag, attributes, ...children], with no page code: the links site's server writes it out as text
// (`markup`), and Gloaton Manage builds it (`nodes`). Words always go in as text. There are no style attributes, since
// Manage's Content-Security-Policy refuses them.
//
// A screen reader gets sentences, and never the drawing: what's seen is hidden from it.
import {
  MOON, SYMBOLS, boardOf, clockLine, countText, firstOf, goesRound, isBeside, linesOf, moonPaths, numberOf, percentRange, percentText, sentencesOf, shapePaths, shownOf, spokenName, subLine, titleOf, weightText, wordOf,
} from "./board.js";

const say = (sentences) => ["div", { class: "bd-say" }, sentences.map((s) => ["p", { dir: "auto" }, s])];
const joined = (parts) => { const said = parts.filter(Boolean); return said.length < 2 ? said[0] ?? null : said.map((x) => (x.endsWith(".") ? x : `${x}.`)).join(" "); };

// ── Small parts ──────────────────────────────────────────────────────────────────────────

const symbol = (name, kind) => ["svg", { class: `bd-sym k-${kind}`, viewBox: "0 0 32 32", "aria-hidden": "true", focusable: "false" },
  SYMBOLS[name].map(([how, d]) => ["path", how === "fill" ? { d, class: "f" } : how === "cut" ? { d, class: "c" } : { d, "stroke-width": how }])];
// One piece for each line, in its kind's grey. It means go round.
const bracket = (kinds) => ["span", { class: "bd-br" }, kinds.map((k) => ["i", { class: `k-${k}` }])];
const numeral = (n) => ["b", { class: `bd-num d${Math.min(String(n).length, 3)}` }, String(n)];
// Everything of one kind is one drawing, since nothing in it overlaps.
function drawing(pieces) {
  const kinds = new Map();
  for (const p of pieces) {
    const one = kinds.get(p.kind) ?? kinds.set(p.kind, { outline: "", inside: "", dots: new Map() }).get(p.kind);
    one.outline += p.outline;
    one.inside += p.inside;
    for (const [wide, d] of p.dots) one.dots.set(wide, (one.dots.get(wide) ?? "") + d);
  }
  return [...kinds].map(([kind, one]) => ["g", { class: `k-${kind}` }, ["path", { class: "o", d: one.outline }], ["path", { class: "i", d: one.inside }],
    [...one.dots].map(([wide, d]) => ["path", { class: "d", "stroke-width": wide, d }])]);
}
// In dots, since nobody's done it here. `widths` is a drawing for each width it's shown at, and board.css picks.
const shape = (session, widths) => widths.map((width, i) => ["svg", { class: `bd-shape${widths.length > 1 ? (i ? " bd-wide" : " bd-narrow") : ""}`, viewBox: `0 0 ${width} 60`, "aria-hidden": "true", focusable: "false" }, drawing(shapePaths(session, width))]);
const moon = (session) => ["svg", { class: "bd-moon", viewBox: `0 0 ${MOON.width} ${MOON.height}`, "aria-hidden": "true", focusable: "false" },
  moonPaths(session).map((p) => ["g", { class: `k-${p.kind}`, opacity: p.fade < 1 ? p.fade : null }, p.dots.map(([wide, d]) => ["path", { class: "d", "stroke-width": wide, d }])])];

const row = (r) => ["div", { class: `bd-r${r.kind === "rest" ? " bd-rest" : ""}` }, symbol(r.symbol, r.kind), ["b", null, r.figure],
  ["span", { class: r.unit ? "u" : null, dir: "auto" }, r.unit ? [["i", null, r.unit], " "] : null, r.detail ? `${r.name}, ${r.detail}` : r.name]];
const rows = (all, extra = "", of = all.length) => ["div", { class: `bd-rows n${Math.min(of, 5)}${extra}${all.some((r) => r.figure.length > 3 || `${r.figure}${r.unit ?? ""}`.length > 4) ? " bd-long" : ""}` }, all.map(row)];
// "3×5", or each set's reps when they aren't the same and there's room.
const sets = (line, isEach) => (isEach && line.eachSet ? ["b", { class: "bd-sets bd-each" }, line.eachSet] : ["b", { class: "bd-sets" }, String(line.sets), ["i", null, "×"], line.repsText]);

// A column for each move, and a line each time through.
function table({ part: { body: { ladder }, restBetween }, table: lines }) {
  return ["div", { class: "bd-ladder" },
    ["div", { class: `bd-table c${ladder.columns.length}` },
      ladder.columns.map(({ first }) => ["div", { class: "bd-head" }, symbol(first.symbol, first.kind), ["span", { dir: "auto" }, first.name, first.note ? ["small", null, first.note] : null]]),
      lines.flat().map((l) => ["div", { class: "bd-cell" }, ["b", null, l.figure], l.unit ? ["i", null, l.unit] : null])],
    restBetween ? ["p", { class: "bd-note" }, `${restBetween.figure} rest between`] : null];
}
// Under a lift's name: its percent, "at 75% of best", which is what it asks for and has to be read from across a room, then
// the rest, "Superset · 3 sets · 100 kg · rest 2 min". Each set's percent says its reps too, and keeps to one line with them.
// The picture (gym-picture.js) says the same.
export const percentOf = (l) => percentText(l)?.replace(/(\d+) at (\d+%)/g, "$1\u00a0at\u00a0$2") ?? null;
export const liftDetail = (l, hasRest = true) => [l.superset === null ? null : "Superset", l.eachSet && !percentOf(l) ? `${l.sets} sets` : null, percentOf(l) ? null : weightText(l), hasRest && l.rest ? `rest ${l.rest}` : null].filter(Boolean).join(" · ");
const lifts = (all, hasRest) => ["div", { class: "bd-lifts" },
  all.map((l) => {
    const detail = liftDetail(l, hasRest), percent = percentOf(l);
    return ["div", { class: "bd-lift" }, sets(l, true), symbol(l.symbol, "lift"), ["span", { dir: "auto" }, l.name, percent || detail ? ["small", null, percent ? ["b", null, percent] : null, percent && detail ? " · " : null, detail || null] : null]];
  }),
  all.some((l) => !l.eachSet) ? ["p", { class: "bd-note bd-mono" }, "sets × reps"] : null];

const counted = (n, word) => ["div", { class: "bd-count" }, numeral(n), word ? ["span", { class: "bd-word" }, word] : null];
const kindsOf = (p) => (p.table.length ? p.table.flat().map((l) => l.kind) : p.rows.map((r) => r.kind));
// `isWide` has room for a long list in two halves, side by side, and `isWhole` for a lift's rest.
function bodyOf(p, { isWhole = false, isWide = false } = {}) {
  if (p.table.length) return table(p);
  const all = p.lifts.length ? p.lifts : p.rows, draw = (some) => (p.lifts.length ? lifts(some, isWhole) : rows(some, "", all.length));
  const half = isWide && all.length > 6 ? Math.ceil(all.length / 2) : 0;
  return half ? [draw(all.slice(0, half)), draw(all.slice(half))] : draw(all);
}
// One part of a workout that has more than one, or a whole one drawn small.
function partRow(p, how) {
  const n = numberOf(p.part), line = joined([clockLine(p.part), p.more]);
  return ["div", { class: "bd-part" }, ["div", { class: "bd-face" }, n !== null ? counted(n, wordOf(p.part, false)) : null, goesRound(p.part) ? bracket(kindsOf(p)) : null, bodyOf(p, how)],
    line ? ["p", { class: "bd-note" }, line] : null];
}

// ── An open board ────────────────────────────────────────────────────────────────────────

// The face on its own: the number, the bracket and the moves, a ladder as a table, the lifts, or the parts.
export function face(session, size = "open", { isSmall = false, isWide = false } = {}) {
  const shown = shownOf(boardOf(session), size), [only] = shown.parts, isWhole = size === "whole", isSplit = shown.isSplit || isSmall;
  if (!only) return null;
  const isTwo = isWide && isBeside(shown);
  const note = (text) => (text ? ["p", { class: "bd-note" }, text] : null);
  if (isSplit) return ["div", { class: `bd-body bd-split${isTwo ? " bd-two" : ""}`, "aria-hidden": "true" }, ["div", { class: "bd-parts" }, shown.parts.map((p) => partRow(p, { isWhole, isWide: isWide && !isTwo }))], note(shown.more && `${shown.more}.`)];
  const count = shown.number === null ? null : counted(shown.number, shown.word);
  return ["div", { class: "bd-body", "aria-hidden": "true" },
    ["div", { class: "bd-face" }, count, goesRound(only.part) ? bracket(kindsOf(only)) : null, bodyOf(only, { isWhole, isWide })], note(only.more), note(shown.line && `${shown.line}.`)];
}

// The whole board. `name`, `eyebrow` ("For Today") and `sub` (who it's for) are as typed. `size` is board.js's: "open" as on
// the iPhone, or "whole" where there's room for every step. `widths` is for the shape, in the board's own units: none, and
// there's no shape. `isSmall` is for one beside another, and `isWide` for one as wide as a wall.
export function openBoard(session, { name = null, eyebrow = null, sub = null, size = "open", heading = "h3", widths = [329], hasMoon = true, isSmall = false, isWide = false } = {}) {
  const board = boardOf(session), count = board.parts.length > 1 ? countText(board.parts) : null, under = joined([sub, count]);
  return ["div", { class: `bd${hasMoon ? " bd-mooned" : ""}${isSmall ? " bd-small" : ""}` },
    hasMoon ? moon(session) : null,
    ["div", { class: "bd-top" }, eyebrow ? ["p", { class: "bd-eyebrow", dir: "auto" }, eyebrow] : null,
      name ? [heading, { class: "bd-name", dir: "auto", "aria-label": spokenName(name) === name ? null : spokenName(name) }, name] : null,
      under ? ["p", { class: "bd-sub", dir: "auto" }, under] : null],
    say(sentencesOf(board, size)), face(session, size, { isSmall, isWide }), shape(session, widths)];
}

// ── A closed one ─────────────────────────────────────────────────────────────────────────

// The number, the bracket and up to two moves, or up to three lifts. It goes under a name that's there already.
export function closedBoard(session, { hasSub = true } = {}) {
  const board = boardOf(session), shown = shownOf(board, "closed"), [only] = shown.parts, sub = subLine(shown);
  if (!only) return null;
  const count = shown.number === null ? null : counted(shown.number, shown.word);
  const inside = !shown.isSplit && only.lifts.length
    ? ["div", { class: "bd-three" }, only.lifts.map((l) => ["div", null, sets(l, false), symbol(l.symbol, "lift"), ["span", { dir: "auto" }, l.name], percentRange(l) ? ["small", null, `at ${percentRange(l)}`] : null])]
    : ["div", { class: "bd-face" }, count, shown.isSplit || goesRound(only.part) ? bracket(shown.isSplit ? shown.parts.map((p) => firstOf(p.part).kind) : kindsOf(only)) : null,
      shown.isSplit ? ["div", { class: "bd-rows n2 bd-titles" }, shown.parts.map((p) => {
        const [n, names] = titleOf(p.part), first = firstOf(p.part);
        return ["div", { class: "bd-r" }, symbol(first.symbol, first.kind), ["b", null, n ?? ""], ["span", { dir: "auto" }, names]];
      })] : rows(only.rows, only.part.body.ladder ? " bd-steps" : "")];
  return ["div", { class: "bd-closed" }, say(sentencesOf(board)), hasSub && sub ? ["p", { class: "bd-sub", "aria-hidden": "true" }, sub] : null, ["div", { "aria-hidden": "true" }, inside]];
}

// ── Out of a tree ────────────────────────────────────────────────────────────────────────

const isTree = (x) => Array.isArray(x) && typeof x[0] === "string" && x.length > 1 && (x[1] === null || (typeof x[1] === "object" && !Array.isArray(x[1])));
const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (text) => String(text).replace(/[&<>"']/g, (c) => escapes[c]);
// As HTML, with everything in it escaped.
export function markup(tree) {
  if (tree == null || tree === false) return "";
  if (!Array.isArray(tree)) return esc(tree);
  if (!isTree(tree)) return tree.map(markup).join("");
  const [tag, attributes, ...kids] = tree;
  const written = Object.entries(attributes ?? {}).filter(([, v]) => v != null).map(([k, v]) => ` ${k}="${esc(v)}"`).join("");
  const inside = kids.map(markup).join("");
  return inside || tag !== "path" ? `<${tag}${written}>${inside}</${tag}>` : `<${tag}${written}/>`;
}
// As parts of this page.
export function nodes(tree, isDrawn = false) {
  if (tree == null || tree === false) return [];
  if (!Array.isArray(tree)) return [String(tree)];
  if (!isTree(tree)) return tree.flatMap((x) => nodes(x, isDrawn));
  const [tag, attributes, ...kids] = tree, isSvg = isDrawn || tag === "svg";
  const el = isSvg ? document.createElementNS("http://www.w3.org/2000/svg", tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attributes ?? {})) if (v != null) el.setAttribute(k, String(v));
  el.append(...kids.flatMap((kid) => nodes(kid, isSvg)));
  return [el];
}
