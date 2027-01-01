// A workout as its board, like the whiteboard at a gym: a big number, then what you do, and its drawing under it. The
// rules are RaceCore's (WorkoutBoard.swift, WorkoutFolding.swift, WorkoutBoardText.swift, WorkoutKinds.swift and
// WorkoutShape.swift), line for line, so the web and the iPhone say the same: repeats fold into rounds only when they
// fold exactly, and `unfolded` gives back every step there was.
//
// THE SAME FILE IS IN TWO PLACES: web/manage/site/js/board.js in the app's repository, and functions/_lib/board.js in the
// links site's. So are board-view.js beside each, and board.css. Change both copies together: a test in each checks.
//
// No imports and no page code. A session is { blocks: [{ steps, repeats, timing?, minutes?, lifts? }] }, as it's saved
// (web/manage/site/js/rules/sessions.js). Nothing here checks one: read it first.

// ── What a step asks for ─────────────────────────────────────────────────────────────────

// In race order, since a station is saved as its place: its name, its usual work, in what, its kind and its symbol.
export const STATIONS = [
  ["SkiErg", 1000, "metres", "machine", "skiErg"], ["Sled Push", 50, "metres", "work", "sled"], ["Sled Pull", 50, "metres", "work", "sled"],
  ["Burpee Broad Jumps", 80, "metres", "work", "otherMove"], ["Row", 1000, "metres", "machine", "rower"], ["Farmers Carry", 200, "metres", "work", "otherMove"],
  ["Sandbag Lunges", 100, "metres", "work", "otherMove"], ["Wall Balls", 100, "reps", "work", "wallBalls"],
];
// The moves the app lists, by the id they're saved as. The same five.
export const MOVES = {
  bike_erg: ["Bike Erg", 1000, "metres", "machine", "otherMove"], air_bike: ["Air Bike", 15, "calories", "machine", "otherMove"],
  treadmill: ["Treadmill", 300, "seconds", "machine", "otherMove"], burpees: ["Burpees", 10, "reps", "work", "otherMove"],
  box_jumps: ["Box Jumps", 20, "reps", "work", "otherMove"], push_ups: ["Push-ups", 20, "reps", "work", "otherMove"],
  pull_ups: ["Pull-ups", 10, "reps", "work", "otherMove"], sit_ups: ["Sit-ups", 20, "reps", "work", "otherMove"],
  air_squats: ["Air Squats", 20, "reps", "work", "otherMove"], lunges: ["Lunges", 20, "reps", "work", "otherMove"],
  step_ups: ["Step-ups", 20, "reps", "work", "otherMove"], mountain_climbers: ["Mountain Climbers", 20, "reps", "work", "otherMove"],
  plank: ["Plank", 60, "seconds", "work", "otherMove"], jump_rope: ["Jump Rope", 50, "reps", "work", "otherMove"],
  kettlebell_swings: ["Kettlebell Swings", 20, "reps", "work", "kettlebell"], goblet_squats: ["Goblet Squats", 20, "reps", "work", "kettlebell"],
  thrusters: ["Thrusters", 10, "reps", "work", "otherLift"], dumbbell_snatches: ["Dumbbell Snatches", 10, "reps", "work", "otherLift"],
  deadlifts: ["Deadlifts", 10, "reps", "lift", "deadlifts"], cleans: ["Cleans", 10, "reps", "lift", "otherLift"],
  front_squats: ["Front Squats", 10, "reps", "lift", "squats"], back_squats: ["Back Squats", 10, "reps", "lift", "squats"],
  push_press: ["Push Press", 10, "reps", "lift", "overhead"], bench_press: ["Bench Press", 10, "reps", "lift", "bench"],
  rest: ["Rest", 60, "seconds", "rest", "rest"],
};
// The lifts the app lists that aren't moves of their own. They're saved by name, and match however the capitals are typed.
export const OWN_LIFTS = {
  lift: ["Overhead Press", "Barbell Rows", "Romanian Deadlifts", "Incline Bench Press", "Hip Thrusts", "Snatches", "Sumo Deadlifts", "Barbell Curls", "Lat Pulldowns", "Seated Rows",
    "Leg Press", "Leg Extensions", "Leg Curls", "Calf Raises", "Chest Press", "Cable Flyes", "Triceps Pushdowns", "Face Pulls"],
  dumbbells: ["Dumbbell Bench Press", "Incline Dumbbell Press", "Dumbbell Shoulder Press", "Dumbbell Rows", "Dumbbell Curls", "Hammer Curls", "Lateral Raises", "Dumbbell Flyes",
    "Split Squats", "Walking Lunges"],
};
const OWN_SYMBOLS = { "incline bench press": "bench", "barbell rows": "rows", "romanian deadlifts": "deadlifts", "sumo deadlifts": "deadlifts", "overhead press": "overhead", "lat pulldowns": "pulldowns" };
const isListed = (group, name) => OWN_LIFTS[group].some((x) => x.toLowerCase() === name);

const BLANK = "[\\t-\\r\\u0085\\u200B\\u2028\\u2029\\p{Zs}]+";
const outerBlanks = new RegExp(`^${BLANK}|${BLANK}$`, "gu");
const trimmed = (text) => String(text).replace(outerBlanks, "");

// Everything known about a move: [name, usual amount, unit, kind, symbol].
function ownMove(typed) {
  const name = trimmed(typed), key = name.toLowerCase();
  const kind = isListed("lift", key) ? "lift" : isListed("dumbbells", key) ? "work"
    : key.split(/[^\p{L}]+/u).some((w) => ["mobility", "stretch", "stretches", "stretching", "yoga"].includes(w)) ? "mobility" : "work";
  return [name, 10, "reps", kind, OWN_SYMBOLS[key] ?? (isListed("lift", key) || isListed("dumbbells", key) ? "otherLift" : "otherMove")];
}
const RUN = ["Run", 1000, "metres", "run", "running"];
const facts = (w) => (w.station != null ? STATIONS[w.station] : w.move == null ? RUN : typeof w.move === "string" ? MOVES[w.move] : ownMove(w.move.own));

// With its amount and unit written out, so the same work is the same however it was typed.
function plain(step) {
  const [, usual, unit] = facts(step);
  return { station: step.station ?? null, move: step.move ?? null, amount: step.amount ?? usual, unit: step.unit ?? unit };
}
const moveKey = (w) => JSON.stringify([w.station, typeof w.move === "object" && w.move ? { own: w.move.own.normalize("NFC") } : w.move, w.unit]);
const isSameMove = (a, b) => moveKey(a) === moveKey(b);
const isRestMove = (w) => w.move === "rest" && w.station == null;
export const nameOf = (work) => facts(work)[0];

const roundedAway = (x) => (x - Math.trunc(x) >= 0.5 ? Math.trunc(x) + 1 : Math.trunc(x));
// One decimal at most, as Swift writes it: an exact half goes to the even digit.
const number = (x) => (Number.isInteger(x) ? String(x) : x % 1 === 0.25 ? `${Math.trunc(x)}.2` : x.toFixed(1));
const two = (n) => String(n).padStart(2, "0");
const count = (n, noun) => `${n} ${noun}${n === 1 ? "" : "s"}`;
const sentence = (words) => words.slice(0, 1).toUpperCase() + words.slice(1);
const lowered = (words) => words.slice(0, 1).toLowerCase() + words.slice(1);

// "400 m", "1 km", "25 reps", "15 cal", "45 sec", "1:30 min".
export function amountText(work) {
  const { station, move, amount, unit } = plain(work);
  if (station == null && move == null && unit === "metres") {
    if (Math.abs(amount - 1609.344) < 1) return "1 mile";
    return amount < 1000 ? `${roundedAway(amount)} m` : `${number(amount / 1000)} km`;
  }
  if (unit === "metres") return `${number(amount)} m`;
  if (unit === "reps") return `${number(amount)} ${amount === 1 ? "rep" : "reps"}`;
  if (unit === "calories") return `${number(amount)} cal`;
  const s = roundedAway(amount);
  return s < 60 ? `${s} sec` : s % 60 === 0 ? `${s / 60} min` : `${Math.floor(s / 60)}:${two(s % 60)} min`;
}
function clock(time) {
  const s = Math.floor(time + 1e-6), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
// The big part of how much and the small one: ["400", "m"], ["1:30", null], ["25", null] for reps.
function figureOf(work) {
  if (work.unit === "seconds") return work.amount >= 600 && work.amount % 60 === 0 ? [String(work.amount / 60), "min"] : [clock(work.amount), null];
  const [figure, unit] = amountText(work).split(" ");
  return [figure, work.unit === "reps" ? null : unit ?? null];
}

// ── A line ───────────────────────────────────────────────────────────────────────────────

// One step: how much of what.
function lineOf(step) {
  const work = plain(step), or = step.or ? plain(step.or) : null, note = step.note == null ? null : trimmed(step.note) || null;
  const [figure, unit] = figureOf(work), [name, , , kind, symbol] = facts(work);
  return {
    work, or, note, name, kind, symbol, figure, unit,
    isRest: isRestMove(work) && !or,
    // "or 1 km", "or Bike Erg 2000 m". Never left off: without it the step isn't what was set.
    orText: or ? `or ${isSameMove(or, work) ? amountText(or) : `${nameOf(or)} ${amountText(or)}`}` : null,
  };
}
const lineKey = (l) => `${moveKey(l.work)}|${l.work.amount}|${l.or ? `${moveKey(l.or)}|${l.or.amount}` : ""}|${JSON.stringify(l.note?.normalize("NFC") ?? null)}`;

// A ladder is { columns: [{ first, amounts }] }: the same two or three moves over and over, with new amounts.
const ladderRows = (ladder) => ladder.columns[0]?.amounts.length ?? 0;
const columnLine = (column, row) => lineOf({ ...column.first.work, note: column.first.note, amount: column.amounts[row] });
const ladderRow = (ladder, row) => ladder.columns.map((c) => columnLine(c, row));
const allRows = (ladder) => Array.from({ length: ladderRows(ladder) }, (_, i) => ladderRow(ladder, i));
const isSteady = (column) => new Set(column.amounts).size === 1;

// ── Folding ──────────────────────────────────────────────────────────────────────────────
// A fold is taken only when writing it out again gives the same steps. Of the ways to write it exactly, it takes the
// shortest, then the one that keeps to the rounds as they were set.
//
// A part is { frame, body, restBetween }. A frame is { is, rounds, minutes }: "once", "rounds", "amrap", "for_time",
// "emom" or "in_turn". A body has one of `lines`, `ladder` and `lifts` (groups).

const MOST = 120;
const part = (frame, body, restBetween = null) => ({ frame, body, restBetween });
const ONCE = { is: "once", rounds: 1, minutes: null };
const roundsOf = (rounds) => ({ is: "rounds", rounds, minutes: null });
const timingOf = (block) => block.timing ?? "in_order";
const hasLifts = (block) => (block.lifts?.length ?? 0) > 0;
const writtenRounds = (block) => (timingOf(block) === "amrap" ? 1 : Math.max(block.repeats, 0));
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));

export function boardOf(session) {
  const parts = [];
  let waiting = [];
  const settle = () => { parts.push(...inOrder(waiting)); waiting = []; };
  for (const block of session.blocks) {
    if (hasLifts(block)) {
      settle();
      const before = parts.at(-1)?.body.lifts;
      if (before) parts[parts.length - 1] = part(ONCE, { lifts: [...before, ...block.lifts] }); else parts.push(part(ONCE, { lifts: block.lifts }));
    }
    if (!block.steps.length || writtenRounds(block) <= 0) continue;
    if (timingOf(block) === "in_order") { waiting.push(block); continue; }
    settle();
    parts.push(timed(block));
  }
  settle();
  return { parts };
}
// In turn, a rest is as long as any other step, whatever was typed for it.
const withFullRests = (block) => (timingOf(block) !== "in_turn" ? block.steps
  : block.steps.map((s) => (isRestMove(s) && !s.or ? { ...s, amount: block.minutes * 60, unit: null } : s)));
function timed(block) {
  const lines = withFullRests(block).map(lineOf), is = timingOf(block), { minutes } = block;
  if (is === "for_time") {
    // 21, 21, 15, 15, 9, 9 is a ladder whether or not there's a cap. Two folds can't share one.
    const folded = inOrder([block]);
    if (folded.length === 1) return part({ is, rounds: folded[0].frame.is === "rounds" ? folded[0].frame.rounds : 1, minutes }, folded[0].body, folded[0].restBetween);
  }
  return part({ is, rounds: is === "amrap" ? 1 : block.repeats, minutes }, bodyOf(lines));
}
function bodyOf(lines) {
  const ladder = stepsOf(lines).ladder(0, lines.length);
  return ladder ? { ladder } : { lines };
}
function inOrder(blocks) {
  const lines = blocks.flatMap((b) => times(writtenRounds(b), () => b.steps.map(lineOf)).flat());
  if (!lines.length) return [];
  if (lines.length > MOST) return blocks.map((b) => part(b.repeats > 1 ? roundsOf(b.repeats) : ONCE, bodyOf(b.steps.map(lineOf))));
  // Where each step is in the blocks as they were set.
  const places = blocks.flatMap((b) => (b.repeats === 1 ? b.steps.map(() => "alone") : times(b.repeats, () => b.steps.map((_, i) => (i === 0 ? "start" : "inside"))).flat()));
  return stepsOf(lines, places).shortest();
}

function stepsOf(lines, places = []) {
  const numbers = new Map(), number = (key) => { if (!numbers.has(key)) numbers.set(key, numbers.size); return numbers.get(key); };
  // Two steps that are the same have the same number, and so do two that differ only by their amount. Null for one with
  // an "or", which has no one amount.
  const same = lines.map((l) => number(lineKey(l)));
  const move = lines.map((l) => (l.or ? null : number(`move ${moveKey(l.work)}|${JSON.stringify(l.note?.normalize("NFC") ?? null)}`)));
  const isSame = (a, b, n) => { for (let i = 0; i < n; i++) if (same[a + i] !== same[b + i]) return false; return true; };

  // The columns of a table with every step in it, if it's one: the same two or three moves in the same order, with an
  // amount that changes. Or one move, when there's a rest between each.
  function columns(start, n, rows, every) {
    const moves = move.slice(start, start + n);
    if (lines[start].isRest || moves.includes(null) || new Set(moves).size !== n) return null;
    let changes = false;
    for (let row = 1; row < rows; row++) {
      for (let c = 0; c < n; c++) {
        const here = start + row * every + c;
        if (move[here] !== moves[c]) return null;
        if (same[here] !== same[start + c]) changes = true;
      }
    }
    return changes ? { columns: moves.map((_, c) => ({ first: lines[start + c], amounts: times(rows, (r) => lines[start + r * every + c].work.amount) })) } : null;
  }
  function ladder(start, n) {
    for (const c of [2, 3]) {
      const found = n % c === 0 && n / c >= 2 ? columns(start, c, n / c, c) : null;
      if (found) return found;
    }
    return null;
  }

  // A part and a line cost the same. Rounds that start where the ones that were set don't, or with a rest, cost a little more.
  const LINE = 4, OFF_ROUND = 1, STARTS_WITH_REST = 6;
  function rounds(start, take) {
    const left = lines.length - start;
    if (left <= 1) return;
    for (let size = 1; start + 2 * size <= lines.length; size++) {
      const table = ladder(start, size), body = table ? { ladder: table } : { lines: lines.slice(start, start + size) }, tall = table ? ladderRows(table) : size;
      const restFirst = lines[start].isRest && places[start] !== "start" ? STARTS_WITH_REST : 0;
      const off = (n, every) => (times(n, (i) => places[start + i * every]).includes("inside") ? OFF_ROUND : 0);
      let n = 1;
      while (start + (n + 1) * size <= lines.length && isSame(start, start + n * size, size)) {
        n += 1;
        const many = n;
        take(() => part(roundsOf(many), body), start + n * size, tall * LINE + restFirst + off(n, size));
      }
      // The same rest between each, and none after the last.
      const rest = start + size;
      if (!lines[rest].isRest || lines[start].isRest || lines[rest - 1].isRest) continue;
      n = 1;
      while (start + n * (size + 1) + size <= lines.length && same[start + n * (size + 1) - 1] === same[rest] && isSame(start, start + n * (size + 1), size)) {
        n += 1;
        const many = n;
        take(() => part(roundsOf(many), body, lines[rest]), start + n * (size + 1) - 1, (tall + 1) * LINE + off(n, size + 1));
      }
    }
  }
  function ladders(start, take) {
    for (const n of [1, 2, 3]) {
      for (const between of n === 1 ? [1] : [0, 1]) {
        const every = n + between;
        for (let rows = n === 1 ? 3 : 2; start + rows * every - between <= lines.length; rows++) {
          if (between) {
            const rests = times(rows - 1, (r) => start + (r + 1) * every - 1);
            if (!lines[rests[0]].isRest || rests.some((r) => same[r] !== same[rests[0]]) || lines[rests[0] - 1].isRest) break;
          }
          const found = columns(start, n, rows, every);
          if (!found) {
            // A move that doesn't match ends it. Amounts that haven't changed yet still can.
            const isStill = times(rows - 1, (r) => r + 1).every((r) => times(n, (c) => c).every((c) => move[start + r * every + c] !== null && move[start + r * every + c] === move[start + c]));
            if (isStill) continue;
            break;
          }
          take(() => part(ONCE, { ladder: found }, between ? lines[start + n] : null), start + rows * every - between, (rows + between) * LINE);
        }
      }
    }
  }
  function shortest() {
    const total = lines.length;
    // The best from each step on: with a new part there, and straight after a step on its own.
    const fresh = times(total + 1, () => ({ cost: 0, end: 0, part: null })), joined = [...fresh];
    for (let start = total - 1; start >= 0; start--) {
      let best = null;
      const take = (make, end, more) => {
        const cost = more + LINE + fresh[end].cost;
        if (!best || cost < best.cost) best = { cost, end, part: make() };
      };
      rounds(start, take);
      ladders(start, take);
      const alone = LINE + joined[start + 1].cost;
      joined[start] = best && best.cost < alone ? best : { cost: alone, end: start + 1, part: null };
      fresh[start] = best && best.cost <= alone + LINE ? best : { cost: alone + LINE, end: start + 1, part: null };
    }
    const parts = [];
    let alone = [], at = 0;
    const settle = () => { if (alone.length) parts.push(part(ONCE, { lines: alone })); alone = []; };
    while (at < total) {
      const way = alone.length ? joined[at] : fresh[at];
      if (way.part) { settle(); parts.push(way.part); } else alone.push(lines[at]);
      at = way.end;
    }
    settle();
    return parts;
  }
  return { ladder, shortest };
}

// ── What a part says ─────────────────────────────────────────────────────────────────────

// Once through its body, without the rest between.
export const linesOf = ({ body }) => body.lines ?? (body.ladder ? allRows(body.ladder).flat() : []);
export function liftLines({ body }) {
  let supersets = -1;
  return (body.lifts ?? []).flatMap((group) => {
    const isSuperset = group.lifts.length > 1;
    if (isSuperset) supersets += 1;
    return group.lifts.map((lift, i) => ({ ...liftLine(lift, isSuperset ? supersets : null), rest: i === group.lifts.length - 1 ? restAfter(group) : null }));
  });
}
// "2 min", when it's the same after each of a group's sets. RaceCore's board leaves it to the step list, which a page
// doesn't have, so the "whole" size says it.
const restAfter = ({ lifts }) => { const rests = lifts.at(-1).sets.map((s) => s.rest); return rests[0] > 0 && rests.every((r) => r === rests[0]) ? amountText({ move: "rest", amount: rests[0] }) : null; };
// A percent of the best of whoever does it. One that can't be, like one being typed, isn't there yet.
const percentOf = ({ percent }) => (Number.isInteger(percent) && percent >= 30 && percent <= 110 ? percent : null);
function liftLine(lift, superset) {
  const reps = lift.sets.map((s) => s.reps), low = Math.min(...reps), high = Math.max(...reps), [name, , , , symbol] = facts({ move: lift.move });
  return {
    name, symbol, superset, sets: reps.length, all: reps, weights: lift.sets.map((s) => s.weight ?? null), percents: lift.sets.map((s) => percentOf(s)),
    reps: reps.length && low === high ? low : null,
    // After the "×" in the room a closed card has: "5", or from fewest to most, "6–8". `eachSet` is what was set.
    repsText: !reps.length ? "0" : low === high ? String(low) : `${low}–${high}`,
    eachSet: reps.length && low === high ? null : reps.join(", "),
  };
}

// The big one: the rounds, or the minutes when the clock says when it's over. When a round or a move starts every 2
// minutes or more, it's how many starts there are. Null for one done once, in order.
export function numberOf(p) {
  const { is, rounds, minutes } = p.frame;
  if (is === "once") return null;
  if (is === "amrap") return minutes;
  if (is === "for_time") return rounds > 1 ? rounds : minutes;
  if (is !== "in_turn") return rounds;
  // Nobody waits out a rest that ends it.
  const lines = linesOf(p), last = lines.findLastIndex((l) => !l.isRest);
  return rounds * lines.length - (last < 0 ? 0 : lines.length - 1 - last);
}
// Beside it: "rounds", "min", "min cap", "starts". An open board has room for "minutes".
export function wordOf(p, isOpen) {
  const n = numberOf(p), { is, rounds, minutes } = p.frame, time = !isOpen ? "min" : n === 1 ? "minute" : "minutes";
  switch (is) {
    case "once": return null;
    case "rounds": return n === 1 ? "round" : "rounds";
    case "for_time": return rounds > 1 ? "rounds" : isOpen ? "minute cap" : "min cap";
    case "amrap": return time;
    default: return minutes === 1 ? time : n === 1 ? "start" : "starts";
  }
}
// What the clock does: "As many rounds as you can", "For time, 20 min cap", "A new move every minute, in turn".
export function clockLine(p) {
  const { is, rounds, minutes } = p.frame, every = minutes === 1 ? "every minute" : `every ${minutes} minutes`;
  switch (is) {
    case "amrap": return "As many rounds as you can";
    case "for_time": return rounds > 1 ? `For time, ${minutes} min cap` : "For time";
    case "emom": return linesOf(p).length === 1 ? sentence(every) : `A new round ${every}`;
    case "in_turn": return linesOf(p).length === 1 ? sentence(every) : `A new move ${every}, in turn`;
    default: return null;
  }
}
// Whether it has the bracket, which means go round.
export const goesRound = ({ frame }) => frame.is !== "once" && (frame.is !== "for_time" || frame.rounds > 1);

// Written out from what the board says.
function written(p) {
  const lines = linesOf(p), rounds = p.frame.is === "once" || p.frame.is === "amrap" ? 1 : p.frame.rounds;
  if (!p.restBetween) return times(rounds, () => lines).flat();
  // Between rounds, or between a ladder's rows.
  const passes = rounds === 1 && p.body.ladder ? allRows(p.body.ladder) : times(rounds, () => lines);
  return passes.flatMap((pass, i) => (i ? [p.restBetween, ...pass] : pass));
}
// Every step of it, rests too. One that goes round until time is up counts once round.
export const stepCount = (p) => written(p).length;

// What a session asks for, made only from what the board says, without the ways of writing it that change nothing.
export function unfolded(board) {
  return joinedUp(board.parts.map((p) => {
    const { is, rounds, minutes } = p.frame;
    if (p.body.lifts) return { is: "lifts", groups: p.body.lifts };
    if (is === "once" || is === "rounds") return { is: "in_order", steps: written(p).map(lineKey) };
    return { is, minutes, rounds: is === "for_time" || is === "amrap" ? 1 : rounds, steps: (is === "for_time" ? written(p) : linesOf(p)).map(lineKey) };
  }));
}
// The same, worked out from the blocks without the board.
export function asked(session) {
  return joinedUp(session.blocks.flatMap((b) => {
    const out = hasLifts(b) ? [{ is: "lifts", groups: b.lifts }] : [], is = timingOf(b), rounds = writtenRounds(b);
    if (!b.steps.length || rounds <= 0) return out;
    const all = times(rounds, () => b.steps.map(lineOf)).flat().map(lineKey), once = withFullRests(b).map(lineOf).map(lineKey);
    return [...out, is === "in_order" ? { is, steps: all } : { is, minutes: b.minutes, rounds: is === "for_time" || is === "amrap" ? 1 : b.repeats, steps: is === "for_time" ? all : once }];
  }));
}
const joinedUp = (stretches) => stretches.reduce((all, next) => {
  const last = all.at(-1);
  if (last?.is === next.is && next.is === "in_order") all[all.length - 1] = { ...last, steps: [...last.steps, ...next.steps] };
  else if (last?.is === next.is && next.is === "lifts") all[all.length - 1] = { ...last, groups: [...last.groups, ...next.groups] };
  else all.push(next);
  return all;
}, []);

// ── What fits ────────────────────────────────────────────────────────────────────────────

// Closed and open are the iPhone's. "whole" is for a page, paper and the gym's screen, which have room: nothing's left off.
export const SIZES = {
  closed: { parts: 2, rows: 2, lifts: 3, table: 0 },
  open: { parts: 3, rows: 4, lifts: 6, table: 6 },
  whole: { parts: Infinity, rows: Infinity, lifts: Infinity, table: Infinity },
};
const rowOf = (line, figure, unit, name) => ({
  kind: line.kind, symbol: line.symbol, figure, unit, name,
  // "or 1 km, 24 kg": after the name. A step isn't what was set without it.
  detail: [line.orText, line.note].filter(Boolean).join(", ") || null,
});
const lineRow = (line, isBetween = false) => rowOf(line, line.figure, line.unit, line.isRest ? (isBetween ? "rest between" : "rest") : line.name);
// A ladder's column as one line: "60 80 100 m Sled Push", "800 m Run each", "200 m–1 km Run".
function columnRow(column) {
  const { first, amounts } = column, each = amounts.map((_, i) => figureOf(columnLine(column, i).work)), name = first.isRest ? "rest" : first.name;
  if (isSteady(column)) return rowOf(first, ...each[0], `${name} each`);
  let shown = each, dash = " ";
  if (each.length > 4) {
    // From the first to the last when it only goes up or down, and from the least to the most when it does both.
    const steps = amounts.slice(1).map((next, i) => next - amounts[i]), isOneWay = steps.every((d) => d >= 0) || steps.every((d) => d <= 0);
    shown = isOneWay ? [each[0], each.at(-1)] : [each[amounts.indexOf(Math.min(...amounts))], each[amounts.indexOf(Math.max(...amounts))]];
    dash = "–";
  }
  const isOneUnit = new Set(shown.map(([, unit]) => unit)).size === 1;
  return rowOf(first, shown.map(([figure, unit]) => (isOneUnit || !unit ? figure : `${figure} ${unit}`)).join(isOneUnit || dash === "–" ? dash : ", "), isOneUnit ? shown[0][1] : null, name);
}
const moreOf = (n, noun) => (n > 0 ? `And ${count(n, `more ${noun}`)}` : null);

function shownPart(p, size) {
  const most = SIZES[size], empty = { part: p, rows: [], table: [], lifts: [], more: null, count: 0 };
  if (p.body.lifts) {
    // Whole supersets: half of one would look like a lift on its own.
    const all = liftLines(p);
    let n = 0;
    for (const { lifts } of p.body.lifts) {
      if (n > 0 && n + lifts.length > most.lifts) break;
      n += lifts.length;
    }
    return { ...empty, lifts: all.slice(0, n), more: moreOf(all.length - n, "lift"), count: all.length };
  }
  if (p.body.ladder && size !== "closed") {
    const rows = ladderRows(p.body.ladder), n = Math.min(rows, most.table);
    return { ...empty, table: times(n, (i) => ladderRow(p.body.ladder, i)), more: moreOf((rows - n) * p.body.ladder.columns.length, "step"), count: rows };
  }
  const all = [...(p.body.ladder ? p.body.ladder.columns.map(columnRow) : p.body.lines.map((l) => lineRow(l))), ...(p.restBetween ? [lineRow(p.restBetween, true)] : [])];
  return { ...empty, rows: all.slice(0, most.rows), more: moreOf(all.length - most.rows, "move"), count: all.length };
}
// As much of it as there's room for, and how much more there is: { size, isSplit, parts, number, word, more, line }.
export function shownOf(board, size) {
  const { parts } = board, most = SIZES[size].parts, left = parts.slice(most), only = parts.length === 1 ? parts[0] : null, isOpen = size !== "closed";
  const isCount = !only && !isOpen && parts.length > 0;
  return {
    size, board, isSplit: parts.length > 1, parts: parts.slice(0, most).map((p) => shownPart(p, size)),
    // Open, each part has its own.
    number: only ? numberOf(only) : isCount ? parts.length : null, word: only ? wordOf(only, isOpen) : isCount ? "parts" : null,
    more: left.length ? `Then ${count(left.length, "more part")}, ${countText(left)}` : null, line: only ? clockLine(only) : null,
  };
}
// Whether a wide board's parts go in two columns. When one is most of it they're one under the other, each in two halves.
export function isBeside({ isSplit, parts }) {
  const lines = parts.map((p) => p.rows.length || p.lifts.length || p.table.length), longest = Math.max(0, ...lines);
  return isSplit && (longest <= 6 || longest * 2 <= lines.reduce((a, b) => a + b, 0) * 1.2);
}
// "40 steps", "3 lifts", "4 steps and 2 lifts". One that goes round until time is up counts once round.
export function countText(parts) {
  const steps = parts.reduce((n, p) => n + stepCount(p), 0), lifts = parts.reduce((n, p) => n + liftLines(p).length, 0);
  return [steps && count(steps, "step"), lifts && count(lifts, "lift")].filter(Boolean).join(" and ");
}
// A part's line on a closed card with others: ["3×", "Row, Burpees"], ["12 min", "Run, Wall Balls"], or only the names.
export function titleOf(p) {
  const { is, rounds, minutes } = p.frame;
  const n = { once: null, rounds: `${rounds}×`, amrap: `${minutes} min`, for_time: rounds > 1 ? `${rounds}×` : `${minutes} min cap` }[is];
  const names = [...linesOf(p).map((l) => (l.isRest ? "rest" : l.name)), ...liftLines(p).map((l) => l.name), ...(p.restBetween ? ["rest between"] : [])];
  return [n === undefined ? `${numberOf(p)} ${minutes === 1 ? "min" : "starts"}` : n, [...new Set(names)].join(", ")];
}
export function firstOf(p) {
  const line = linesOf(p)[0];
  return line ? { kind: line.kind, symbol: line.symbol } : { kind: "lift", symbol: liftLines(p)[0]?.symbol ?? "otherMove" };
}
// Under a closed card's name: "3 lifts, sets × reps", "First 2 of 5 moves", "40 steps". Null when there's nothing to say.
// The iPhone says how long it takes here too. That's worked out from someone's own pace, so the web never does.
export function subLine(shown) {
  const only = shown.parts[0];
  if (shown.isSplit) return countText(shown.board.parts);
  if (!only) return null;
  if (only.lifts.length) return `${only.more ? `First ${only.lifts.length} of ` : ""}${count(only.count, "lift")}, sets × reps`;
  const first = only.more ? `First ${only.rows.length} of ${count(only.count, "move")}` : null;
  return shown.line && first ? `${shown.line}, ${lowered(first)}` : shown.line ?? first;
}

// ── For a screen reader ──────────────────────────────────────────────────────────────────
// A sentence for each part, and one for each lift: what the board says, in full. The drawing is hidden from it.

export function sentencesOf(board, size = "open") {
  const shown = shownOf(board, size), left = board.parts.length - shown.parts.length;
  return [...shown.parts.flatMap((p) => partSentences(p, size === "whole")), ...(left > 0 ? [`And ${count(left, "more part")}`] : [])].map((s) => `${sentence(s)}.`);
}
function partSentences(shown, isWhole) {
  const { part: p, lifts, rows, more } = shown, { body } = p;
  if (body.lifts) {
    const said = [];
    let left = lifts.length;
    for (const group of body.lifts) {
      if (left <= 0) break;
      left -= group.lifts.length;
      said.push(group.lifts.map((lift) => spokenLift(liftLine(lift, null))).join(", alternating with ") + (isWhole && restAfter(group) ? `, rest ${restAfter(group)} after each` : ""));
    }
    return more ? [...said, more] : said;
  }
  const whole = (steps, rest, rem) => `${[spokenFrame(p), steps].filter(Boolean).join(": ")}${rest ? `, ${spokenLine(rest)} between` : ""}${rem ? `, ${lowered(rem)}` : ""}`;
  if (body.ladder) return [whole(allRows(body.ladder).map((row) => row.map(spokenLine).join(", ")).join(", then "), p.restBetween)];
  // In order, each comes after the one before. Going round, they're what a round is. The rest between is a row too.
  return [whole(body.lines.slice(0, rows.length).map(spokenLine).join(goesRound(p) ? ", " : ", then "), rows.length > body.lines.length ? p.restBetween : null, more)];
}
function spokenFrame({ frame: { is, rounds, minutes } }) {
  const time = count(minutes, "minute"), each = minutes === 1 ? "minute" : time;
  switch (is) {
    case "once": return null;
    case "rounds": return count(rounds, "round");
    case "amrap": return `As many rounds as you can in ${time}`;
    case "for_time": return `For time, with a cap of ${time}${rounds > 1 ? `, ${count(rounds, "round")}` : ""}`;
    case "emom": return `Every ${each} for ${count(rounds, "round")}`;
    default: return `A step every ${each}, in turn, for ${count(rounds, "round")}`;
  }
}
// "run 400 metres or 800 metres, as slow as you like".
function spokenLine({ work, or, note }) {
  const name = (w) => (w.station == null && (w.move == null || w.move === "rest") ? nameOf(w).toLowerCase() : nameOf(w));
  return `${name(work)} ${spokenAmount(work)}${or ? ` or ${isSameMove(or, work) ? "" : `${name(or)} `}${spokenAmount(or)}` : ""}${note ? `, ${note}` : ""}`;
}
const FULL = { m: "metre", km: "kilometre", cal: "calorie", rep: "rep", reps: "rep", mile: "mile" };
function spokenAmount(work) {
  if (work.unit === "seconds") {
    const s = Math.floor(work.amount + 1e-6);
    return [[Math.floor(s / 3600), "hour"], [Math.floor((s % 3600) / 60), "minute"], [s % 60, "second"]].filter(([n]) => n > 0).map(([n, noun]) => count(n, noun)).join(" ") || "0 seconds";
  }
  const [n, unit] = amountText(work).split(" ");
  return `${n} ${FULL[unit]}${n === "1" ? "" : "s"}`;
}
// "Back Squats, 3 sets of 5 at 100 kilograms", "Deadlifts, sets of 5, 3 and 1", "Back Squats, 5 sets of 5 at 75 percent of best".
function spokenLift(line) {
  if (asksPercent(line)) {
    const runs = runsOf(line), heavy = (r) => (r.percent !== null ? ` at ${r.percent} percent of best` : r.weight ? ` at ${weighed(r.weight, spokenUnit)}` : ", any weight");
    return `${line.name}, ${runs.map((r) => `${count(r.sets, "set")} of ${r.reps}${heavy(r)}`).join(", then ")}`;
  }
  const reps = line.reps !== null ? `${count(line.sets, "set")} of ${line.reps}` : `sets of ${line.all.slice(0, -1).join(", ")} and ${line.all.at(-1) ?? 0}`;
  const weight = weightRange(line, spokenUnit);
  return `${line.name}, ${reps}${weight ? ` at ${weight}` : ""}`;
}
// "100 kg", "60 to 100 kg", as typed. Null when a set has none, since then the weight's yours.
const KILOGRAMS = { kg: 1, lb: 0.45359237 };
const spokenUnit = (unit, amount) => `${unit === "kg" ? "kilogram" : "pound"}${amount === 1 ? "" : "s"}`;
const isWeight = (w) => Boolean(w) && Number.isFinite(w.amount) && w.amount > 0 && w.amount * KILOGRAMS[w.unit] <= 1000;
const amountOf = (n) => n.toFixed(2).replace(/\.?0+$/, ""), weighed = (w, unitOf = (unit) => unit) => `${amountOf(w.amount)} ${unitOf(w.unit, w.amount)}`;
function weightRange(line, unitOf) {
  const all = line.weights.filter(isWeight);
  if (!all.length || all.length !== line.sets || new Set(all.map((w) => w.unit)).size !== 1) return null;
  const amounts = all.map((w) => w.amount), low = Math.min(...amounts), high = Math.max(...amounts);
  return `${low === high ? "" : `${amountOf(low)} to `}${amountOf(high)} ${unitOf(all[0].unit, high)}`;
}
export const weightText = (line) => weightRange(line, (unit) => unit);

// Percents of best. The board says only the percent: what it comes to is each person's own, on their own phone.
const asksPercent = (line) => line.percents.some((p) => p !== null);
// Sets one after another that are the same: { sets, reps, percent, weight }.
function runsOf(line) {
  const runs = [];
  line.all.forEach((reps, i) => {
    const percent = line.percents[i], weight = percent === null && isWeight(line.weights[i]) ? line.weights[i] : null, last = runs.at(-1);
    if (last && last.reps === reps && last.percent === percent && last.weight?.amount === weight?.amount && last.weight?.unit === weight?.unit) last.sets += 1;
    else runs.push({ sets: 1, reps, percent, weight });
  });
  return runs;
}
// Under a lift's name: "at 75% of best", "at 65%, 75%, 85% of best", or with its reps when those change too, "5 at 70%, 3 at
// 80%, 1 at 90% of best". Null when no set has one.
export function percentText(line) {
  if (!asksPercent(line)) return null;
  const runs = runsOf(line), last = runs.findLastIndex((r) => r.percent !== null);
  const heavy = (r, i) => (r.percent !== null ? `${r.percent}%${i === last ? " of best" : ""}` : r.weight ? weighed(r.weight) : "any weight");
  if (runs.length === 1) return `at ${heavy(runs[0], 0)}`;
  if (line.reps !== null && runs.length === line.sets) return `at ${runs.map(heavy).join(", ")}`;
  return runs.map((r, i) => `${r.sets > 1 ? `${r.sets} × ` : ""}${r.reps} ${r.percent === null && !r.weight ? "at any weight" : `at ${heavy(r, i)}`}`).join(", ");
}
// In the room a closed card has: "75%", or from least to most, "70–90%".
export function percentRange(line) {
  const all = line.percents.filter((p) => p !== null), low = Math.min(...all), high = Math.max(...all);
  return !all.length ? null : low === high ? `${low}%` : `${low}–${high}%`;
}
// "8 × 400 m" is said as "8 by 400 metres". Everything else in a name stays as it was typed.
export const spokenName = (name) => name.replace(/(\d)\s*×\s*(\d)/g, "$1 by $2")
  .replace(/(\d+(?:[.,]\d+)?) ?(km|min|m)\b/g, (_, n, unit) => `${n} ${{ km: "kilometre", min: "minute", m: "metre" }[unit]}${n === "1" ? "" : "s"}`);

// ── From words ───────────────────────────────────────────────────────────────────────────
// A gym's web page is sent a workout in words, not the workout itself: [{ heading, steps: [{ text, note }] }]. These read
// them back. Anything that wouldn't be written out again letter for letter gives null, and the page lists the words as
// they came, so a board never says what the words don't.

export const wordsOf = (session) => session.blocks.map((b) => {
  if (hasLifts(b)) return { heading: null, steps: b.lifts.map(liftWords) };
  const is = timingOf(b), rounds = b.repeats > 1 ? count(b.repeats, "round") : null, time = count(b.minutes, "minute"), each = b.minutes === 1 ? "minute" : time;
  const heading = {
    in_order: rounds, amrap: `As many rounds as you can in ${time}`, for_time: `${rounds ? `${rounds} for` : "For"} time, with a cap of ${time}`,
    emom: `Every ${each}${rounds ? `, ${rounds}` : ""}`, in_turn: `A step every ${each}, in turn${rounds ? `, ${rounds}` : ""}`,
  }[is];
  return { heading, steps: b.steps.map((s) => { const l = lineOf(s); return { text: `${l.name} ${amountText(l.work)}${l.orText ? ` ${l.orText}` : ""}`, note: l.note }; }) };
});
// " at 75%", or set by set, " at 65%, 75%, any".
function percentWords(line) {
  if (!asksPercent(line)) return "";
  const all = line.percents.map((p) => (p === null ? "any" : `${p}%`));
  return ` at ${all.every((p) => p === all[0]) ? all[0] : all.join(", ")}`;
}
function liftWords({ lifts }) {
  const rest = restAfter({ lifts });
  return {
    text: lifts.map((x) => { const l = liftLine(x, null); return `${l.name} ${l.reps !== null ? `${l.sets} × ${l.reps}` : l.eachSet}${percentWords(l)}`; }).join(" + "),
    note: rest ? `rest ${rest}` : null,
  };
}

const byName = new Map([["Run", {}], ...STATIONS.map(([name], station) => [name, { station }]), ...Object.entries(MOVES).map(([move, [name]]) => [name, { move }])]);
const workNamed = (name) => ({ station: null, ...(byName.get(name) ?? { move: { own: name } }) });
const AMOUNT = "(\\d+(?:\\.\\d)?) (m|km|mile|reps?|cal|sec|min)|(\\d+):(\\d\\d) min";
const wholeAmount = new RegExp(`^(?:${AMOUNT})$`), namedAmount = new RegExp(`^(.+?) (?:${AMOUNT})$`);
function readAmount([n, unit, minutes, seconds]) {
  if (minutes != null) return { amount: Number(minutes) * 60 + Number(seconds), unit: "seconds" };
  const by = { m: ["metres", 1], km: ["metres", 1000], mile: ["metres", 1609.344], rep: ["reps", 1], reps: ["reps", 1], cal: ["calories", 1], sec: ["seconds", 1], min: ["seconds", 60] }[unit];
  return { amount: by[1] === 1000 ? Math.round(Number(n) * 1000) : Number(n) * by[1], unit: by[0] };
}
function readWork(text) {
  const found = namedAmount.exec(text);
  return found ? { ...workNamed(found[1]), ...readAmount(found.slice(2)) } : null;
}
function readStep({ text, note }) {
  // An "or" is another amount of the same, or another move and its amount.
  for (let at = text.indexOf(" or "); at >= 0; at = text.indexOf(" or ", at + 1)) {
    const first = readWork(text.slice(0, at)), rest = text.slice(at + 4), amount = wholeAmount.exec(rest);
    const or = first && (amount ? { station: first.station, move: first.move, ...readAmount(amount.slice(1)) } : readWork(rest));
    if (or) return { ...first, or, note };
  }
  const work = readWork(text);
  return work && { ...work, note };
}
const LIFT = /^(.+?) (?:(\d+) × (\d+)|(\d+(?:, \d+)+))(?: at ((?:\d+%|any)(?:, (?:\d+%|any))*))?$/;
function readLifts({ text, note }) {
  const pieces = text.split(" + ").map((x) => LIFT.exec(x)), rest = note ? /^rest (.+)$/.exec(note)?.[1] : null;
  if (pieces.some((x) => !x)) return null;
  const time = rest && wholeAmount.exec(rest), seconds = time ? readAmount(time.slice(1)).amount : 0;
  return {
    lifts: pieces.map(([, name, sets, reps, each, at], i) => {
      const percents = at?.split(", ").map((p) => (p === "any" ? null : Number(p.slice(0, -1))));
      return {
        move: workNamed(name).move ?? { own: name },
        sets: (each ? each.split(", ").map(Number) : Number(sets) <= 100 ? Array(Number(sets)).fill(Number(reps)) : []).map((r, n) => {
          const percent = percents?.[percents.length === 1 ? 0 : n] ?? null;
          return { reps: r, rest: i === pieces.length - 1 ? seconds : 0, ...(percent === null ? {} : { percent }) };
        }),
      };
    }),
  };
}
function readHeading(heading) {
  if (heading == null) return { repeats: 1 };
  const found = (re) => re.exec(heading)?.slice(1).map((x) => (x === undefined ? undefined : Number(x)));
  let x;
  if ((x = found(/^(\d+) rounds?$/))) return { repeats: x[0] };
  if ((x = found(/^As many rounds as you can in (\d+) minutes?$/))) return { timing: "amrap", minutes: x[0], repeats: 1 };
  if ((x = found(/^(?:(\d+) rounds for|For) time, with a cap of (\d+) minutes?$/))) return { timing: "for_time", minutes: x[1], repeats: x[0] ?? 1 };
  if ((x = found(/^Every (?:(\d+) minutes|minute)(?:, (\d+) rounds)?$/))) return { timing: "emom", minutes: x[0] ?? 1, repeats: x[1] ?? 1 };
  if ((x = found(/^A step every (?:(\d+) minutes|minute), in turn(?:, (\d+) rounds)?$/))) return { timing: "in_turn", minutes: x[0] ?? 1, repeats: x[1] ?? 1 };
  return null;
}
// The workout those words are, or null. At most what a session can have, so nothing odd makes a page that never ends.
export function readWords(blocks) {
  if (!Array.isArray(blocks) || !blocks.length || blocks.length > 50) return null;
  const words = blocks.map((b) => ({ heading: b.heading || null, steps: b.steps.map(({ text, note }) => ({ text, note: note || null })) }));
  const read = [];
  for (const { heading, steps } of words) {
    const how = readHeading(heading), lifts = heading ? null : steps.map(readLifts);
    if (!how || how.repeats > 20 || !steps.length || steps.length > 50) return null;
    if (lifts?.every(Boolean)) read.push({ steps: [], repeats: 1, lifts }); else read.push({ ...how, steps: steps.map(readStep) });
    if (read.at(-1).steps.includes(null)) return null;
  }
  return JSON.stringify(wordsOf({ blocks: read })) === JSON.stringify(words) ? { blocks: read } : null;
}

// ── Its shape ────────────────────────────────────────────────────────────────────────────
// A workout as a skyline: its steps left to right, each as wide as it takes, with a roof for its kind. Nobody's done it
// here, so all of it is dots. It's only ever drawn: nothing in it is a number to show.

const NARROWEST = 4, REST_HEIGHT = 0.085;
// Seconds for a step nobody's timed: its own time, 3 a rep, or a minute.
function secondsOf(work) {
  const w = plain(work), time = w.unit === "seconds" ? w.amount : w.unit === "reps" ? w.amount * 3 : 60;
  return Number.isFinite(time) ? Math.max(time, 1) : 1;
}
function shapeSteps(session) {
  const steps = [];
  let group = 0;
  session.blocks.forEach((block, index) => {
    for (const { lifts } of block.lifts ?? []) {
      for (const lift of lifts) {
        steps.push({ kind: "lift", isStack: true, sets: lift.sets.map((s) => s.reps), seconds: Math.max(1, lift.sets.reduce((n, s) => n + s.reps * 3 + s.rest, 0)), group, block: index, part: 0, round: 0 });
      }
      group += 1;
    }
    const size = block.steps.length, is = timingOf(block), rounds = writtenRounds(block);
    if (!size || rounds <= 0) return;
    const seconds = block.steps.map(secondsOf), all = seconds.reduce((a, b) => a + b, 0), every = is === "emom" || is === "in_turn" ? block.minutes * 60 : null;
    const last = block.steps.findLastIndex((s) => !(isRestMove(s) && !s.or));
    for (let round = 0; round < rounds; round++) {
      // In turn, nobody waits out a rest that ends it.
      const many = is === "in_turn" && round === block.repeats - 1 && last >= 0 ? last + 1 : size;
      for (let place = 0; place < many; place++) {
        const line = lineOf(block.steps[place]);
        steps.push({
          kind: line.isRest ? "rest" : line.kind, move: line.isRest ? null : moveKey(line.work), amount: line.work.amount, sets: [], isStack: false, group: null, block: index, part: 0, round,
          // A round, or a step in turn, has its minutes whatever's in them.
          seconds: is === "in_turn" ? every : every ? (every * seconds[place]) / all : seconds[place],
        });
      }
    }
  });
  numberRounds(steps, boardOf(session));
  return steps;
}
// The rounds as the board folds them, so what's left out is whole rounds of what its number counts.
function numberRounds(steps, { parts }) {
  let at = 0;
  parts.forEach((p, n) => {
    if (at >= steps.length) return;
    if (["amrap", "emom", "in_turn"].includes(p.frame.is)) {
      for (const { block } = steps[at]; at < steps.length && steps[at].block === block && !steps[at].isStack; at++) steps[at].part = n;
      return;
    }
    const all = p.body.lifts ? liftLines(p).length : stepCount(p), size = goesRound(p) ? linesOf(p).length + (p.restBetween ? 1 : 0) : all;
    for (let i = 0; i < all && at < steps.length; i++, at++) Object.assign(steps[at], { part: n, round: Math.floor(i / Math.max(size, 1)) });
  });
}
// Shares of the room by weight, with none under `least` and the others giving up what that takes.
function widthsOf(weights, room, least) {
  const small = new Set();
  for (;;) {
    const left = Math.max(room - small.size * least, 0), total = weights.reduce((n, w, i) => (small.has(i) ? n : n + w), 0);
    const widths = weights.map((w, i) => (small.has(i) ? least : total > 0 ? (w / total) * left : 0));
    const more = widths.map((_, i) => i).filter((i) => !small.has(i) && widths[i] < least);
    if (!more.length) return widths;
    if (small.size + more.length === weights.length) return weights.map(() => Math.max(room, 0) / weights.length);
    more.forEach((i) => small.add(i));
  }
}
// So many of them, evenly from the first to the last. The last one always.
const spread = (all, n) => (n >= all.length ? all : n === 1 ? [all.at(-1)] : times(n, (i) => all[Math.round((i * (all.length - 1)) / (n - 1))]));
// Whole rounds left out until the rest fit, from whichever part has most. When there are none to leave out, steps are.
function fewer(steps, fits) {
  const parts = [];
  steps.forEach((step, i) => {
    const before = steps[i - 1];
    if (before?.part !== step.part) parts.push([[step]]); else if (before.round !== step.round) parts.at(-1).push([step]); else parts.at(-1).at(-1).push(step);
  });
  const kept = parts.map((p) => p.length), drawn = () => parts.flatMap((p, i) => spread(p, kept[i]).flat());
  while (!fits(drawn()) && Math.max(...kept) > 1) kept[kept.lastIndexOf(Math.max(...kept))] -= 1;
  const all = drawn();
  let left = all;
  while (!fits(left) && left.length > 1) left = spread(all, left.length - 1);
  return left;
}
const ROOFS = { run: "rising", machine: "round", mobility: "round", work: "flat", lift: "flat", rest: "ground" };
const FULL_HEIGHT = { run: 0.72, machine: 0.84, work: 1, mobility: 0.4 };
// { blocks: [{ kind, roof, x, width, height, slabs }], slabRows, isShortened }: `x` and `width` in the units of `width`, and
// `height` a share of the picture's. A slab is { reps, widthShare }.
export function shapeOf(session, width, isSmall = false) {
  const all = shapeSteps(session), slabRows = Math.max(3, ...all.map((s) => s.sets.length)), isLifting = all.length > 0 && all.every((s) => s.isStack);
  // The space before each. Rest joins the steps beside it, and a superset's lifts stand closer than two on their own.
  const gaps = (steps, isTight) => steps.map((s, i) => {
    if (!i) return 0;
    const [apart, beside] = isSmall ? [1.2, 0.6] : [3, 1];
    if (isTight || s.kind === "rest" || steps[i - 1].kind === "rest") return beside;
    return isLifting && !(s.group !== null && s.group === steps[i - 1].group) ? (isSmall ? 5 : 12) : apart;
  });
  const sum = (list) => list.reduce((a, b) => a + b, 0), fits = (steps) => steps.length * NARROWEST + sum(gaps(steps, true)) <= width;
  const isShortened = !fits(all), drawn = isShortened ? fewer(all, fits) : all, weights = drawn.map((s) => (isLifting ? 1 : s.seconds));
  let space = gaps(drawn, false), widths = widthsOf(weights, width - sum(space), 0);
  if (widths.some((w) => w < NARROWEST)) {
    space = gaps(drawn, true);
    widths = widthsOf(weights, width - sum(space), NARROWEST);
  }
  // A move that comes back with another amount: the smallest at half its height, the biggest at all of it.
  const amounts = new Map();
  for (const s of all) if (s.move) amounts.set(s.move, (amounts.get(s.move) ?? new Set()).add(s.amount));
  const height = (s) => {
    if (s.isStack) return s.sets.length / slabRows;
    const full = s.kind === "rest" ? REST_HEIGHT : s.kind === "lift" ? 1 / slabRows : FULL_HEIGHT[s.kind], each = s.move ? [...amounts.get(s.move)].sort((a, b) => a - b) : [];
    return each.length > 1 ? full * (0.5 + (0.5 * each.indexOf(s.amount)) / (each.length - 1)) : full;
  };
  const working = all.filter((s) => s.kind !== "rest").map(height), most = working.length ? Math.max(...working) : 1, mostReps = Math.max(1, ...all.flatMap((s) => s.sets));
  let x = 0;
  const blocks = drawn.map((s, i) => {
    x += space[i];
    const block = { kind: s.kind, roof: s.isStack ? "slabs" : ROOFS[s.kind], x, width: widths[i], height: s.kind === "rest" ? REST_HEIGHT : height(s) / most, slabs: s.sets.map((reps) => ({ reps, widthShare: reps / mostReps })) };
    x += widths[i];
    return block;
  });
  return { blocks, slabRows, isShortened };
}
// The first steps in order with their shares of the time, for the moon.
export function bandsOf(session, most = 16) {
  const steps = shapeSteps(session).slice(0, most), total = steps.reduce((n, s) => n + s.seconds, 0);
  return steps.map((s) => ({ kind: s.kind, share: total > 0 ? s.seconds / total : 0 }));
}

// ── Drawing it ───────────────────────────────────────────────────────────────────────────
// Everything here is path data: the site's SVG and the picture's canvas draw the same. Dots are lines of no length with
// round ends, so a row of them is a few characters each: [how wide the line is, its path].

const n2 = (x) => String(Math.round(x * 100) / 100);
const climb = (w, h) => Math.min(w * 0.4877, h * 0.34); // 26 degrees, or a third of its height
function topAt(roof, px, x, y, w, h) {
  if (roof === "rising") return y + climb(w, h) * (1 - (px - x) / w);
  if (roof !== "round") return y;
  const radius = Math.min(w / 2, h), far = (px - x - w / 2) / (w / 2);
  return y + radius - radius * Math.sqrt(Math.max(0, 1 - far * far));
}
function outline(roof, x, y, w, h) {
  if (w <= 0 || h <= 0) return "";
  const p = (px, py) => `${n2(px)} ${n2(py)}`, right = x + w, ground = y + h, soft = Math.min(2.5, w / 4, h), start = `M${p(x, ground)}`, end = `L${p(right, ground)}Z`;
  if (roof === "rising") {
    const up = climb(w, h), slope = (soft * up) / w;
    return `${start}L${p(x, Math.min(y + up + soft * 0.6, ground))}Q${p(x, y + up)} ${p(x + soft, y + up - slope)}L${p(right - soft, y + slope)}Q${p(right, y)} ${p(right, y + soft)}${end}`;
  }
  if (roof === "round") {
    const across = w / 2, down = Math.min(across, h), bend = 0.5523, mid = x + across;
    return `${start}L${p(x, y + down)}C${p(x, y + down * (1 - bend))} ${p(mid - across * bend, y)} ${p(mid, y)}C${p(mid + across * bend, y)} ${p(right, y + down * (1 - bend))} ${p(right, y + down)}${end}`;
  }
  return `${start}L${p(x, y + soft)}Q${p(x, y)} ${p(x + soft, y)}L${p(right - soft, y)}Q${p(right, y)} ${p(right, y + soft)}${end}`;
}
function slabOutline(x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2), p = (px, py) => `${n2(px)} ${n2(py)}`;
  return `M${p(x + r, y)}H${n2(x + w - r)}Q${p(x + w, y)} ${p(x + w, y + r)}V${n2(y + h - r)}Q${p(x + w, y + h)} ${p(x + w - r, y + h)}H${n2(x + r)}Q${p(x, y + h)} ${p(x, y + h - r)}V${n2(y + r)}Q${p(x, y)} ${p(x + r, y)}Z`;
}
// A row of dots `pitch` apart.
function dotRow(xs, y, radius) {
  let at = null, d = "";
  for (const x of xs) {
    d += at === null ? `M${n2(x)} ${n2(y)}h.01` : `m${n2(x - at)} 0h.01`;
    at = (at === null ? Number(n2(x)) : at + Number(n2(x - at))) + 0.01;
  }
  return [Number(n2(2 * radius)), d];
}
// Big at the ground and small at the roof, whole dots only.
function halftone(roof, x, y, w, h, full, pitch) {
  const rows = [], most = Math.max(1, Math.trunc((w - 0.5) / pitch));
  for (let row = 0; ; row++) {
    const cy = y + h - pitch * 0.5 - row * pitch * 0.87;
    if (cy < y) return rows;
    const many = row % 2 ? Math.max(1, most - 1) : most, first = x + w / 2 - ((many - 1) * pitch) / 2, dot = pitch * (0.46 - 0.2 * Math.min(1, (y + h - cy) / full));
    const xs = times(many, (i) => first + i * pitch).filter((cx) => cy - dot * 0.8 >= topAt(roof, cx, x, y, w, h));
    if (xs.length) rows.push(dotRow(xs, cy, dot));
  }
}
// [{ kind, outline, inside, dots }]: the faint fill, the line that stands in for it with more contrast, and the dots.
export function shapePaths(session, width, height = 60, isSmall = false) {
  const { blocks, slabRows } = shapeOf(session, width, isSmall), pitch = isSmall ? 3.2 : 5;
  return blocks.flatMap((b) => {
    if (!b.slabs.length) {
      const h = b.kind === "rest" ? Math.max(height * b.height, isSmall ? height * 0.14 : 5) : height * b.height, y = height - h, line = Math.min(1, b.width / 6);
      return [{ kind: b.kind, outline: outline(b.roof, b.x, y, b.width, h), inside: outline(b.roof, b.x + line, y + line, b.width - 2 * line, h - 2 * line), dots: halftone(b.roof, b.x, y, b.width, h, height, pitch) }];
    }
    const gap = isSmall ? 1.5 : 3, tall = (height - (slabRows - 1) * gap) / slabRows, radius = isSmall ? 1 : 3;
    return b.slabs.map(({ reps, widthShare }, set) => {
      const y = height - (set + 1) * tall - set * gap, w = b.width * widthShare, each = w / Math.max(reps, 1), dot = Math.min(each * 0.42, tall * 0.38), line = Math.min(1, w / 6, tall / 6);
      // One dot for each rep.
      return {
        kind: b.kind, outline: slabOutline(b.x, y, w, tall, radius), inside: slabOutline(b.x + line, y + line, w - 2 * line, tall - 2 * line, Math.max(radius - line, 0)),
        dots: isSmall ? halftone("flat", b.x, y, w, tall, tall * 3, pitch) : reps > 0 ? [dotRow(times(reps, (i) => b.x + (i + 0.5) * each), y + tall / 2, dot)] : [],
      };
    });
  });
}

// The moon at an open board's top right: a band for each step, in order, as deep as its share of the time. 130 wide and 98
// high, its middle 38 in from the right and 8 down, fading out above the board. [{ kind, fade, dots }].
export const MOON = { width: 130, height: 98 };
export function moonPaths(session) {
  const bands = bandsOf(session), total = bands.reduce((n, b) => n + b.share, 0), radius = 92, pitch = 6, angle = (26 * Math.PI) / 180, cos = Math.cos(angle), sin = Math.sin(angle);
  if (!total) return [];
  // Whose band a row is in. Null is the dark line between two.
  const kindAt = (v) => {
    const place = Math.min(0.999, Math.max(0, (v + radius * 0.75) / (radius * 1.62))) * total;
    let before = 0;
    for (const { kind, share } of bands) {
      if (place < before + share) return before > 0 && place - before < total * 0.018 ? null : kind;
      before += share;
    }
    return bands.at(-1).kind;
  };
  const inks = new Map();
  for (let row = -18; row <= 18; row++) {
    const v = row * pitch * 0.87, kind = kindAt(v);
    if (!kind) continue;
    for (let column = -18; column <= 18; column++) {
      const u = (column + (row % 2 ? 0.5 : 0)) * pitch, nx = u / radius, ny = v / radius, far = nx * nx + ny * ny;
      if (far > 0.97) continue;
      const x = MOON.width - 38 + u * cos + v * sin, y = 8 - u * sin + v * cos;
      if (y <= -pitch || y >= 98 || x >= MOON.width + pitch) continue;
      // A ball lit from the upper right.
      const light = Math.max(0, 0.38 + 0.45 * Math.sqrt(1 - far) + (-nx * 0.25 - ny * 0.35) * 0.5), size = pitch * 0.47 * Math.sqrt(Math.min(1, light));
      const fade = y > 62 ? Math.trunc((1 - (y - 62) / 36) * 12) : 12, wide = Math.round(size * 2 * 4) / 4;
      if (fade <= 0 || wide <= 0) continue;
      const key = `${kind} ${fade} ${wide}`;
      inks.set(key, `${inks.get(key) ?? ""}M${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}h.01`);
    }
  }
  return [...inks].map(([key, d]) => { const [kind, fade, wide] = key.split(" "); return { kind, fade: Number(n2(fade / 12)), dots: [[Number(wide), d]] }; });
}

// The fifteen symbols, on a grid of 32: [how it's drawn, its path]. A number is a line that wide, "fill" is filled with a
// thin line round it, and "cut" is a line in the ground's colour. They show the kit, never a body.
const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const plates = (top) => `M3.5 ${top}H8V${top + 14}H3.5ZM24 ${top}H28.5V${top + 14}H24Z`;
export const SYMBOLS = {
  running: [["fill", "M2.5 8.5C5.5 10.5 9 9.5 11 6L15 6.8C16.8 11.5 20.5 14.2 25.5 15.2C28.8 15.9 30 17.8 30 20.5H2.5Z"], ["cut", "M14.2 11.5L17.4 9.8M17 14.7L20 12.7"], [3.2, "M3.5 25.5H27.5"]],
  rest: [[3, ring(16, 16, 10)], [2.6, "M16 10.5V16L19.5 18.5"]],
  sled: [[3.2, "M3 27H24C27 27 29 25 29.5 22M8 27V5M20 27V5"], ["fill", "M5.5 15H22.5V22.5H5.5Z"]],
  skiErg: [["fill", "M4 2H28V8H4Z"], [3.2, "M10 8V21M22 8V21M9 30H23"], [4.4, "M6.5 24L13.5 21M25.5 24L18.5 21"]],
  rower: [[3.2, "M3 26H29M15 15H28M28 11V19"], ["fill", ring(9, 15, 7)]],
  wallBalls: [[3.2, "M7 3.5H25"], ["fill", ring(16, 19.5, 10.5)], ["cut", "M7 15.5C12 20 20 20 25 15.5M16 18.8V29.8"]],
  kettlebell: [[3.2, "M10.5 14C7 4 25 4 21.5 14"], ["fill", ring(16, 20, 9)]],
  squats: [[3.2, "M1.5 10H30.5M12 29V13.5M20 29V13.5M9 29H23"], ["fill", plates(3)]],
  bench: [[3.2, "M1.5 9H30.5M11 23V30M21 23V30"], [5, "M8 22.5H24"], ["fill", plates(2)]],
  rows: [[3.2, "M1.5 22H30.5M16 17V4M11 8.5L16 3.5L21 8.5"], ["fill", plates(15)]],
  deadlifts: [[3.2, "M1.5 18H30.5M1.5 29.5H30.5"], ["fill", "M4 9H10V27H4ZM22 9H28V27H22Z"]],
  overhead: [[3.2, "M1.5 9H30.5M16 30V15.5M11 20.5L16 15.5L21 20.5"], ["fill", plates(2)]],
  pulldowns: [[3.2, "M16 2V11M3 17C5 13 8 11 11 11H21C24 11 27 13 29 17M16 17V29M11 24.5L16 29.5L21 24.5"]],
  otherLift: [[3.2, "M1.5 16H30.5"], ["fill", "M3.5 7H9.5V25H3.5ZM22.5 7H28.5V25H22.5Z"]],
  otherMove: [[3.2, "M5 27H27M16 21V6M9.5 12L16 5.5L22.5 12"]],
};
