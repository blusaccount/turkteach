// Puts together what to practise now. Different things are mixed on purpose: it feels harder
// than one topic in a row, but sticks better a week later.

import type { StepId } from "../content/steps";
import { ladder, makeExercise, shuffle, type Exercise, type Kind } from "./exercises";
import type { ErrId } from "../tr/check";
import { drillOpen, dueCards, fill, learnedSteps, need, newCards, ruleTally, skill, topicsFirst, type AppState, type Card, type Drill } from "../state";
import { DAY } from "./fsrs";

export type CardMode = "intro" | "choose" | "tiles" | "write";
export type Item =
  | { t: "ex"; ex: Exercise; drill?: string }
  | { t: "card"; card: Card; mode: CardMode };

export const wordsOf = (tr: string) => tr.split(" / ")[0].replace(/[.,!?…]/g, "").split(/\s+/).filter(Boolean);

/** Recognise first, then build from tiles, then write from memory. */
export function cardMode(c: Card): CardMode {
  if (!c.m.reps) return "intro";
  if (c.m.s < 2) return "choose";
  const n = wordsOf(c.tr).length;
  if (n >= 3 && c.m.s < 12) return "tiles";
  return "write";
}

export function cardItems(due: Card[], fresh: Card[]): Item[] {
  const out: Item[] = due.map((card) => ({ t: "card", card, mode: cardMode(card) }));
  // New cards: meet all of them first, then try each one.
  return [
    ...fresh.map((card): Item => ({ t: "card", card, mode: "intro" })),
    ...shuffle(out),
    ...shuffle(fresh).map((card): Item => ({ t: "card", card, mode: "choose" })),
  ];
}

export function drillExercise(d: Drill, r = Math.random): Exercise {
  const at = d.tr.search(new RegExp(`(^|[^\\p{L}'])${d.gap.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}'])`, "u"));
  const i = at < 0 ? 0 : d.tr.indexOf(d.gap, at);
  const before = d.tr.slice(0, i);
  const after = d.tr.slice(i + d.gap.length);
  if (d.wrong.length && (d.tries === 0 || r() < 0.4)) {
    const options = shuffle([d.gap, ...d.wrong.slice(0, 3)], r);
    return { k: "pick", step: d.step, cue: d.de, before, after, options, answer: options.indexOf(d.gap), why: d.why };
  }
  return {
    k: "type", step: d.step,
    target: { step: d.step, cue: d.de, before, after, base: "", segs: [{ t: d.gap, role: "stem" }], rules: [{ id: "link", text: d.why }], wrong: d.wrong },
  };
}

function weighted(ids: StepId[], w: (id: StepId) => number, r: () => number): StepId {
  const ws = ids.map(w);
  let x = r() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ids.length; i++) if ((x -= ws[i]) <= 0) return ids[i];
  return ids[ids.length - 1];
}

const EASY: Kind[] = ["see", "build", "pick", "mean", "order", "type"];
const HARD: Kind[] = ["type", "spot", "type", "build", "order"];

const RULES: ErrId[] = ["harmony", "hard", "soft", "buffer", "person", "missing", "suffix"];

/**
 * How much each rule needs practice within a step. A slip counts less every week, and less once
 * the rule holds again; a rule that is shaky everywhere counts even without a slip in this step.
 */
export function ruleNeeds(s: AppState, step: StepId, now = Date.now()): Map<ErrId, number> {
  const out = new Map<ErrId, number>();
  for (const e of RULES) {
    const t = ruleTally(s.skills, e);
    const miss = 1 - (t.right + 1) / (t.n + 2);
    const slips = s.log.mistakes.filter((m) => m.step === step && m.err === e).reduce((n, m) => n + 0.5 ** ((now - m.at) / (7 * DAY)), 0);
    const w = slips * miss + (t.n >= 4 ? Math.max(0, miss - 0.25) * 2 : 0);
    if (w > 0.05) out.set(e, w);
  }
  return out;
}

/** The rule the next exercise should test, or nothing: some of every round stays open. */
export function pickRule(s: AppState, step: StepId, now = Date.now(), r = Math.random): ErrId | undefined {
  const w = ruleNeeds(s, step, now);
  if (!w.size || r() < 0.35) return undefined;
  let x = r() * [...w.values()].reduce((a, b) => a + b, 0);
  for (const [e, n] of w) if ((x -= n) <= 0) return e;
  return undefined;
}

const PRODUCE: Kind[] = ["build", "type", "pick", "type"];
/** A short round on one rule in one step. */
export const focusRound = (step: StepId, err: ErrId | undefined, count = 7, r = Math.random): Item[] =>
  Array.from({ length: count }, (_, i): Item => ({
    t: "ex",
    ex: err === "order" ? makeExercise(step, i % 2 ? "build" : "order", r) : err === "meaning" ? makeExercise(step, (["mean", "see", "pick"] as Kind[])[i % 3], r) : makeExercise(step, PRODUCE[i % PRODUCE.length], r, err),
  }));

/** Weak and faded steps come up most; no step twice in a row if there is a choice. */
export function grammarMix(s: AppState, count: number, now = Date.now(), r = Math.random): Item[] {
  const ids = learnedSteps(s.skills);
  if (!ids.length) return [];
  const out: Item[] = [];
  let last: StepId | null = null;
  const used = new Map<StepId, number>();
  for (let i = 0; i < count; i++) {
    const pool = ids.length > 1 ? ids.filter((x) => x !== last) : ids;
    const id = weighted(pool, (x) => need(skill(s.skills, x), now) / (1 + (used.get(x) ?? 0)), r);
    used.set(id, (used.get(id) ?? 0) + 1);
    const kinds = fill(s.skills.steps[id]) < 0.6 ? EASY : HARD;
    const want = pickRule(s, id, now, r);
    const from = want ? kinds.filter((k) => PRODUCE.includes(k)) : kinds;
    out.push({ t: "ex", ex: makeExercise(id, from[Math.floor(r() * from.length)], r, want) });
    last = id;
  }
  return out;
}

/** The daily round: due and new words, shaky grammar, and exercises from your dreams. */
export function dailyRound(s: AppState, now = Date.now(), r = Math.random): Item[] {
  const due = dueCards(s.cards, now).slice(0, 5);
  const fresh = newCards(s.cards, undefined, topicsFirst(s.profile.about, new Date(now))).slice(0, due.length >= 5 ? 1 : due.length >= 3 ? 2 : 3);
  const learned = new Set(learnedSteps(s.skills));
  const drills = [...s.profile.drills]
    .filter(drillOpen)
    .sort((a, b) => a.tries - b.tries)
    .slice(0, learned.size ? 2 : 3)
    .map((d): Item => ({ t: "ex", ex: drillExercise(d, r), drill: d.id }));
  const grammar = [...grammarMix(s, learned.size ? 7 - drills.length : 0, now, r), ...drills];
  const cards = cardItems(due, fresh);
  // Interleave: card, grammar, card, grammar …
  const out: Item[] = [];
  const mixed = shuffle(grammar, r);
  while (cards.length || mixed.length) {
    if (cards.length) out.push(cards.shift()!);
    if (mixed.length) out.push(mixed.shift()!);
  }
  return out;
}

export const stepRound = (s: AppState, id: StepId, count = 9): Item[] =>
  ladder(id, count, fill(s.skills.steps[id])).map((ex) => ({ t: "ex", ex }));
