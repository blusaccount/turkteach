// Everything the app remembers, its shape, and the pure functions that read it.

import { DAY, freshMemo, recall, review, type Grade, type Memo } from "./learn/fsrs";
import { PHRASES } from "./content/phrases";
import { STEPS, type StepId } from "./content/steps";
import type { ErrId } from "./tr/check";

// ------------------------------------------------------------------ cards

export interface Card {
  id: string;
  tr: string;
  de: string;
  note?: string;
  topic: string;
  source: "starter" | "chat" | "dream" | "xray" | "own";
  added: number;
  m: Memo;
  /** Other ways to say it that the learner insisted on. */
  also?: string[];
}

export const starterCards = (): Card[] =>
  PHRASES.map((p, i) => ({ id: p.id, tr: p.tr, de: p.de, note: p.note, topic: p.topic, source: "starter", added: i, m: freshMemo() }));

/** Cards Claude made for you come before the generic starter deck. */
const rank = (c: Card) => (c.source === "starter" ? 1 : 0);

export function dueCards(cards: Card[], now = Date.now()): Card[] {
  return cards.filter((c) => c.m.due && c.m.due <= now).sort((a, b) => a.m.due - b.m.due);
}
export function newCards(cards: Card[], topic?: string, first: string[] = []): Card[] {
  const by = (c: Card) => (rank(c) && !first.includes(c.topic) ? 2 : rank(c));
  return cards.filter((c) => !c.m.due && (!topic || c.topic === topic)).sort((a, b) => by(a) - by(b) || a.added - b.added);
}
export const isKnown = (c: Card) => c.m.s >= 7;

// ------------------------------------------------------------------ grammar steps

export interface Skill {
  /** When the lesson was finished, 0 = not yet. */
  learned: number;
  /** Unfinished lesson: cards seen, then exercises answered on top. */
  at?: number;
  m: Memo;
  /** Recent answers, newest last: epoch minutes × 2, plus 1 if right. */
  hist: number[];
  /** The same, but only for sentences built fresh by the engine. Dreams are measured on these. */
  fresh?: number[];
}

export interface Skills {
  steps: Partial<Record<StepId, Skill>>;
  /** Local date → answers given that day. */
  days: Record<string, number>;
  /** Best scores of the harmony sprint. */
  best: Record<string, number>;
  /** Per rule, across all steps: did it hold when you built or wrote a word? Newest last, 1 = yes. */
  rules: Partial<Record<ErrId, number[]>>;
}

export const emptySkills = (): Skills => ({ steps: {}, days: {}, best: {}, rules: {} });
export const skill = (s: Skills, id: StepId): Skill => (s.steps[id] ??= { learned: 0, m: freshMemo(), hist: [] });

const MINUTE = 60_000;
export function recordAnswer(s: Skills, id: StepId, ok: boolean, now = Date.now(), fresh = false) {
  const k = skill(s, id);
  const x = Math.floor(now / MINUTE) * 2 + (ok ? 1 : 0);
  k.hist = [...k.hist, x].slice(-80);
  if (fresh) k.fresh = [...(k.fresh ?? []), x].slice(-80);
}

/** Every rule a right answer needed held; a wrong answer counts only against the rule that broke. */
export function recordRules(s: Skills, needed: Iterable<ErrId>, broke?: ErrId) {
  for (const e of broke ? [broke] : needed) s.rules[e] = [...(s.rules[e] ?? []), broke ? 0 : 1].slice(-24);
}
export function ruleTally(s: Skills, e: ErrId, last = 12): { right: number; n: number } {
  const x = (s.rules[e] ?? []).slice(-last);
  return { right: x.filter(Boolean).length, n: x.length };
}

/** Answers for one step in a window, as { right, n }. */
export const tally = (k: Skill | undefined, from = 0, to = Infinity, last = 80) => count(k?.hist, from, to, last);
/** Like `tally`, but without sentences you may simply have learnt by heart. */
export const tallyFresh = (k: Skill | undefined, from = 0, to = Infinity, last = 80) => count(k?.fresh, from, to, last);
function count(hist: number[] | undefined, from: number, to: number, last: number): { right: number; n: number } {
  const x = (hist ?? []).filter((h) => Math.floor(h / 2) * MINUTE >= from - MINUTE && Math.floor(h / 2) * MINUTE < to).slice(-last);
  return { right: x.filter((h) => h % 2 === 1).length, n: x.length };
}

/** After a block of practice the whole step gets one review, graded by how it went. */
export function gradeBlock(right: number, n: number): Grade {
  const a = right / n;
  if (n < 3) return a >= 1 ? 3 : 2;
  return a < 0.5 ? 1 : a < 0.75 ? 2 : a < 1 || n < 6 ? 3 : 4;
}
export function closeBlock(s: Skills, results: Map<StepId, { right: number; n: number }>, now = Date.now()) {
  for (const [id, r] of results) {
    const k = skill(s, id);
    if (r.n && k.learned) k.m = review(k.m, gradeBlock(r.right, r.n), now);
  }
}

/** How full the plate is, 0–1: right answers among the last twenty. */
export function fill(k: Skill | undefined): number {
  if (!k?.learned) return 0;
  const t = tally(k, 0, Infinity, 20);
  return Math.min(1, 0.2 + (0.8 * t.right) / 16);
}
/** Is the dish still warm? Falls as memory fades. */
export const warmth = (k: Skill | undefined, now = Date.now()) => (k?.learned ? recall(k.m, now) : 0);
export const isCold = (k: Skill | undefined, now = Date.now()) => !!k?.learned && k.m.due <= now;

export const learnedSteps = (s: Skills) => STEPS.filter((x) => s.steps[x.id]?.learned).map((x) => x.id);
export const nextStep = (s: Skills): StepId | null => STEPS.find((x) => !s.steps[x.id]?.learned)?.id ?? null;

/** Bigger = needs practice more: faded or shaky steps first. */
export function need(k: Skill, now = Date.now()): number {
  const t = tally(k, 0, Infinity, 16);
  const acc = (t.right + 1.5) / (t.n + 2);
  return 0.15 + (1 - warmth(k, now)) * 2 + (1 - acc) * 2;
}

// ------------------------------------------------------------------ days

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Monday to Sunday of this week with the answers given. */
export function week(s: Skills, now = new Date()): { key: string; n: number; today: boolean; future: boolean }[] {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const key = dayKey(d);
    return { key, n: s.days[key] ?? 0, today: key === dayKey(now), future: d > now };
  });
}

// ------------------------------------------------------------------ learner memory and log

export interface Mistake {
  at: number;
  kind: "chat" | "card" | "grammar";
  step?: StepId;
  err?: ErrId;
  said?: string;
  better?: string;
  why?: string;
}

export interface Session {
  at: number;
  scenario: string;
  turns: { who: "you" | "them"; tr: string }[];
}

/** One line of a chat, with everything needed to draw it again. */
export interface Turn {
  who: "you" | "them";
  tr: string;
  de?: string;
  fix?: { said: string; better: string; why: string; de?: string } | null;
  fine?: boolean;
  phrases?: { tr: string; de: string }[];
  /** When a mistake in this line was noted, to find it again in the log. */
  noted?: number;
}
/** A chat that was left without finishing it. */
export interface OpenChat {
  at: number;
  title: string;
  turns: Turn[];
  done: number[];
  hint: { tr: string; de: string } | null;
}

export interface Scenario {
  id: string;
  title: string;
  character: string;
  setting: string;
  goals: string[];
  icon?: string;
  source: "starter" | "dream";
}

export interface Memory {
  id: string;
  kind: "weak" | "strength" | "focus" | "fact";
  text: string;
  evidence: string[];
  seen: number;
  updated: number;
}

export interface MemoryChange {
  op: "add" | "update" | "remove";
  id?: string;
  kind: Memory["kind"];
  text: string;
  why: string;
  evidence: string[];
  count: number;
}

/** An exercise written in a dream: one sentence with one gap. */
export interface Drill {
  id: string;
  step: StepId;
  de: string;
  tr: string;
  gap: string;
  wrong: string[];
  why: string;
  tries: number;
  right: number;
}

export interface DreamProposal {
  at: number;
  summary: string;
  note: string;
  level: string;
  reviewed: { sessions: number; mistakes: number; cards: number };
  /** Steps this dream wants to improve. */
  targets: StepId[];
  /** Set for a dream from the first, English version of the app. */
  english?: boolean;
  /** How many items the second, checking pass threw out. */
  dropped: number;
  changes: MemoryChange[];
  cards: { tr: string; de: string; note: string; topic: string; why: string }[];
  scenarios: { title: string; character: string; setting: string; goals: string[]; why: string }[];
  drills: Drill[];
}

export interface DreamRecord {
  at: number;
  summary: string;
  note: string;
  accepted: number;
  rejected: number;
  /** Accuracy per targeted step at the moment the dream was accepted. */
  base?: { step: StepId; right: number; n: number }[];
}

export interface MemoryVersion {
  at: number;
  reason: string;
  level: string;
  memories: Memory[];
}

/** What the learner told the app about themselves, in their own hand. */
export interface About {
  /** When it was last filled in, 0 = never. */
  at: number;
  family: { role: string; name: string }[];
  likes: string[];
  /** Next visit to the family, as YYYY-MM-DD, or "". */
  visit: string;
}
export const emptyAbout = (): About => ({ at: 0, family: [], likes: [], visit: "" });

/** Whole days until the next visit, null if there is none ahead. */
export function daysToVisit(a: About, now = new Date()): number | null {
  const m = a.visit.match(/^(\d{4})-(\d\d)-(\d\d)$/);
  if (!m) return null;
  const n = Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / DAY);
  return n >= 0 ? n : null;
}
/** Word topics that should come first right now. */
export function topicsFirst(a: About, now = new Date()): string[] {
  const d = daysToVisit(a, now);
  return [...(d !== null && d <= 21 ? ["Höflich sein", "Am Tisch", "Besuch & Feste"] : []), ...(a.likes.includes("Kochen") ? ["Essen & Trinken"] : [])];
}

export interface Profile {
  learnerName: string;
  partnerName: string;
  about: About;
  level: string;
  memories: Memory[];
  scenarios: Scenario[];
  drills: Drill[];
  pending: DreamProposal | null;
  dreams: DreamRecord[];
  history: MemoryVersion[];
  lastDream: number;
  autoDream: boolean;
  sounds: boolean;
}

export interface Log {
  mistakes: Mistake[];
  sessions: Session[];
  reviews: number;
  chats?: OpenChat[];
}

export interface AppState {
  cards: Card[];
  skills: Skills;
  profile: Profile;
  log: Log;
}

export const emptyProfile = (): Profile => ({
  learnerName: "", partnerName: "", about: emptyAbout(), level: "Anfänger (A1), kennt Duolingo",
  memories: [], scenarios: [], drills: [], pending: null, dreams: [], history: [], lastDream: 0, autoDream: true, sounds: true,
});
export const emptyLog = (): Log => ({ mistakes: [], sessions: [], reviews: 0 });

/** Most frequent slips since a point in time, biggest first. */
export function topSlips(log: Log, since = Date.now() - 21 * DAY): { step: StepId; err: ErrId; n: number; ex: Mistake }[] {
  const by = new Map<string, { step: StepId; err: ErrId; n: number; ex: Mistake }>();
  for (const m of log.mistakes) {
    if (m.at < since || !m.step || !m.err) continue;
    const key = m.step + "|" + m.err;
    const x = by.get(key);
    if (x) {
      x.n++;
      x.ex = m;
    } else by.set(key, { step: m.step, err: m.err, n: 1, ex: m });
  }
  return [...by.values()].sort((a, b) => b.n - a.n);
}

/** Slips worth practising now: a rule that has held in the last eight tries drops out. */
export const wobbles = (s: AppState) => topSlips(s.log).filter((x) => {
  const t = ruleTally(s.skills, x.err, 8);
  return t.n < 8 || t.right < 8;
});

/** A gap sentence is done when it sits, or when six tries show that it doesn't teach you anything. */
export const drillOpen = (d: Drill) => d.right < 3 && d.tries < 6;

export const MEASURED = 8;
/** Did accepting a dream help? Accuracy on fresh sentences, before against since. */
export function dreamEffect(r: DreamRecord, s: Skills): { step: StepId; before: number | null; after: number | null; n: number }[] {
  return (r.base ?? []).map((b) => {
    const t = tallyFresh(s.steps[b.step], r.at);
    return { step: b.step, before: b.n >= 4 ? b.right / b.n : null, after: t.n >= MEASURED ? t.right / t.n : null, n: t.n };
  });
}

/** Apply the accepted parts of a proposal to memory. */
export function applyChanges(memories: Memory[], changes: MemoryChange[], now = Date.now()): Memory[] {
  let out = memories.map((m) => ({ ...m }));
  changes.forEach((c, i) => {
    if (c.op === "remove") out = out.filter((m) => m.id !== c.id);
    else if (c.op === "update") {
      const m = out.find((x) => x.id === c.id);
      if (m) Object.assign(m, { kind: c.kind, text: c.text, evidence: c.evidence, seen: m.seen + c.count, updated: now });
    } else out.push({ id: `m${now.toString(36)}${i}`, kind: c.kind, text: c.text, evidence: c.evidence, seen: c.count, updated: now });
  });
  // At most one focus: keep the newest.
  const foci = out.filter((m) => m.kind === "focus").sort((a, b) => b.updated - a.updated);
  return out.filter((m) => m.kind !== "focus" || m === foci[0]);
}
