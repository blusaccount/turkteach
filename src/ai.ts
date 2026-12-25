// Everything that asks Claude. All calls go through the artifact's `sample` capability and
// run on the viewer's own Claude plan. No API key involved.
//
// Claude writes and judges language; it does not get the last word. Corrections pass a local
// sanity check, and everything a dream proposes is proofread by a second, separate call.

import type { Sample } from "./platform";
import type { AppState, Drill, DreamProposal, Memory, MemoryChange, Scenario } from "./state";
import { daysToVisit, learnedSteps, ruleTally, skill, tally, tallyFresh, topSlips } from "./state";
import { misspelt } from "./tr/verify";
import { STEPS, stepOf, type StepId } from "./content/steps";
import { TOPICS } from "./content/phrases";
import { ERR_DE, fold, normalize, type ErrId } from "./tr/check";
import type { Role } from "./tr/morph";

const str = (x: unknown, max = 400) => String(x ?? "").slice(0, max);
const arr = <T>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);

/** Facts that models get wrong now and then, stated once so corrections stay correct. */
export const GRAMMAR_FACTS = `Grammar facts you must respect when judging or writing Turkish:
- Negated "to be": the person goes only on değil. "Aç değilim" is right; "Açım değil" and "Açım değilim" are wrong.
- mi/mı/mu/mü is a separate word and harmonises with the vowel before it. In most tenses the person moves onto it: "Geliyor musun?", "Edebilir miyim?"; in the -di past it stays on the verb: "Geldin mi?".
- -DI and -DA/-DAn take t after f s t k ç ş h p. Final p ç t k often soften before a vowel (çocuğu, kitabı), but not in all words (sütü, topu, saati).
- After a number the noun stays singular (üç çay). After "bir" an object is normally unmarked (bir kitap okuyorum); definite objects, names, pronouns and possessed nouns take the accusative.
- Genitive and possessive come together: Ayşe'nin evi. yardım etmek, sormak, bakmak, başlamak take -e; sevmek, beklemek, aramak take -i; hoşlanmak, korkmak take -den.
- The answer to "Hoş geldiniz" is "Hoş bulduk". "Teşekkür ederim" and "Teşekkürler" are right, "Teşekkürler ederim" is not.
- Dropped pronouns, inverted everyday word order and spoken forms (napıyosun, geliyom, gidicem) are normal in chats between friends; they are not mistakes there.`;

function learner(s: AppState): string {
  const mem = (k: Memory["kind"]) => s.profile.memories.filter((m) => m.kind === k).map((m) => m.text);
  const known = learnedSteps(s.skills).map((id) => `${stepOf(id)!.title} (${stepOf(id)!.tag})`);
  const { family, likes } = s.profile.about;
  const visit = daysToVisit(s.profile.about);
  return [
    `Learner: German speaker, level: ${s.profile.level}.`,
    s.profile.learnerName && `Name: ${s.profile.learnerName}.`,
    s.profile.partnerName && `Their girlfriend's name: ${s.profile.partnerName}.`,
    family.length && `Her family, use these people and names where they fit: ${family.map((x) => (x.name ? `${x.role} ${x.name}` : x.role)).join(", ")}.`,
    likes.length && `The learner likes: ${likes.join(", ")}.`,
    visit !== null && `Next visit to her family: ${visit === 0 ? "today" : `in ${visit} days`}.`,
    known.length ? `Grammar already studied: ${known.join(", ")}.` : "Grammar studied so far: almost none, keep to the simplest forms.",
    mem("weak").length && `Weak spots, give natural chances to use them: ${mem("weak").join("; ")}.`,
    mem("focus").length && `Current focus: ${mem("focus").join("; ")}.`,
    mem("fact").length && `About the learner: ${mem("fact").join("; ")}.`,
  ]
    .filter(Boolean)
    .join("\n");
}

// ------------------------------------------------------------------ family chat

export interface Correction {
  said: string;
  better: string;
  why: string;
  /** German meaning of the corrected line, for a flashcard. */
  de?: string;
}
export interface Turn {
  who: "you" | "them";
  tr: string;
  de?: string;
  fix?: Correction | null;
  fine?: boolean;
}
export interface ChatReply {
  reply_tr: string;
  reply_de: string;
  correction: Correction | null;
  done: number[];
  hint_tr: string;
  hint_de: string;
  phrases: { tr: string; de: string }[];
}

/** Drops corrections that change nothing real or that break a rule we can check ourselves. */
export function saneCorrection(c: Correction | null | undefined): Correction | null {
  if (!c?.better || !c.said) return null;
  const said = normalize(c.said);
  const better = normalize(c.better);
  if (!better || fold(said) === fold(better)) return null;
  if (/\p{L}+[ıiuü]m değil(im)?\b/u.test(better) && !/\p{L}+[ıiuü]m değil(im)?\b/u.test(said)) return null;
  if (/teşekkürler ederim/.test(better)) return null;
  return { said: str(c.said), better: str(c.better), why: str(c.why), de: str(c.de) || undefined };
}

export async function chatTurn(sample: Sample, s: AppState, scene: Scenario, turns: Turn[], done: number[], signal?: AbortSignal): Promise<ChatReply> {
  const transcript = turns.length
    ? turns.map((t) => `${t.who === "you" ? "LEARNER" : "YOU"}: ${t.tr}`).join("\n")
    : "(The scene is just starting. You speak first.)";
  const prompt = `You play one person in a written Turkish practice chat. The learner has a Turkish girlfriend and wants to talk with her and her family.

${learner(s)}

SCENE: ${scene.title}
You are: ${scene.character}
Setting: ${scene.setting}
The learner's missions: ${scene.goals.map((g, i) => `${i}. ${g}`).join(" | ")}
Already done: ${done.length ? done.join(", ") : "none"}

How to play:
- Stay in character. Write natural, warm, everyday Turkish as this person really would, including fitting set phrases (Afiyet olsun, Eline sağlık, Maşallah, Kolay gelsin).
- One or two short sentences with words a beginner can follow, then at most one easy question. Steer gently towards a mission that is still open, without naming it.
- The learner should talk more than you.
- If the learner writes German or mixes languages, answer in Turkish anyway and put the full Turkish version of what they meant into "correction".
- "correction": only for a real mistake in the LEARNER's last line (grammar, harmony, wrong word, sen/siz to elders). Ignore missing Turkish letters (s for ş, i for ı), capitals and punctuation. Fix the most important mistake, keep their own wording otherwise. If the line is fine, or there is no learner line yet, use null. "why" is one short German sentence for a beginner that names the rule in plain words ("Wohin? Dann -e: eve."), without Latin grammar terms. "de" is the German meaning of "better".
- "done": indexes of ALL missions the learner has now achieved with their own lines.
- "hint": something short the learner could write next.
- "phrases": 0 to 2 useful chunks from YOUR line worth a flashcard.

${GRAMMAR_FACTS}

Conversation:
${transcript}

Reply with only this JSON, translations and explanations in German:
{"reply_tr": string, "reply_de": string, "correction": {"said": string, "better": string, "why": string, "de": string} | null, "done": number[], "hint_tr": string, "hint_de": string, "phrases": [{"tr": string, "de": string}]}`;

  const r = await sample.json<ChatReply>(prompt, { cache: false, modelTier: "default", signal });
  return {
    reply_tr: str(r.reply_tr),
    reply_de: str(r.reply_de),
    correction: turns.some((t) => t.who === "you") ? saneCorrection(r.correction) : null,
    done: [...new Set([...done, ...arr<number>(r.done).map(Number).filter((i) => i >= 0 && i < scene.goals.length)])],
    hint_tr: str(r.hint_tr),
    hint_de: str(r.hint_de),
    phrases: arr<{ tr: string; de: string }>(r.phrases).filter((x) => x?.tr && x?.de).map((x) => ({ tr: str(x.tr, 120), de: str(x.de, 160) })).slice(0, 2),
  };
}

/** "Stimmt das?": an independent look at a correction the learner doubts. */
export async function secondOpinion(sample: Sample, c: Correction, signal?: AbortSignal): Promise<{ holds: boolean; note: string }> {
  const r = await sample.json<{ holds: boolean; note: string }>(
    `A Turkish learner (German speaker) doubts a correction they were given. Judge it independently as a careful native speaker. The correction may well be wrong.

Learner wrote: ${JSON.stringify(c.said)}
Suggested correction: ${JSON.stringify(c.better)}
Reason given: ${JSON.stringify(c.why)}

${GRAMMAR_FACTS}

"holds" is true only if the learner's line really was wrong AND the suggestion is right. "note": one or two short German sentences that settle it.
Reply with only this JSON: {"holds": boolean, "note": string}`,
    { cache: false, modelTier: "complex", signal },
  );
  return { holds: !!r.holds, note: str(r.note) };
}

// ------------------------------------------------------------------ ask the teacher

export async function askTeacher(sample: Sample, s: AppState, about: string, question: string, onText: (t: string) => void, signal?: AbortSignal): Promise<string> {
  const r = await sample(
    `You are a friendly, precise Turkish teacher. Answer in German, in at most 70 words, plain text without headings, lists or markdown. Give one or two tiny Turkish examples with German meaning. Compare with German only where it truly helps.

${learner(s)}
${GRAMMAR_FACTS}

What the learner is looking at: ${about || "(nothing in particular)"}
Question: ${question}`,
    { cache: false, modelTier: "default", signal, onText: (e) => onText(e.text) },
  );
  return r.text.trim();
}

// ------------------------------------------------------------------ sentence X-ray

export interface XrayPart {
  t: string;
  role: Role;
  de: string;
}
export interface XrayWord {
  w: string;
  base: string;
  de: string;
  parts: XrayPart[];
}
export interface Xray {
  tr: string;
  de: string;
  tone: string;
  words: XrayWord[];
  replies: { tr: string; de: string }[];
}

const ROLES: Role[] = ["stem", "plural", "poss", "case", "neg", "tense", "mood", "person", "ask", "buffer"];

/** Keep the split only if the pieces really spell the word. */
export function cleanWord(x: Partial<XrayWord>): XrayWord {
  const w = str(x.w, 60);
  const letters = (t: string) => t.toLocaleLowerCase("tr").replace(/[^\p{L}]/gu, "");
  let parts = arr<XrayPart>(x.parts)
    .map((p) => ({ t: str(p?.t, 40).replace(/^-+|-+$/g, ""), role: ROLES.includes(p?.role) ? p.role : ("stem" as Role), de: str(p?.de, 80) }))
    .filter((p) => p.t);
  if (letters(parts.map((p) => p.t).join("")) !== letters(w)) parts = [{ t: w, role: "stem", de: str(x.de, 80) }];
  return { w, base: str(x.base, 60), de: str(x.de, 120), parts };
}

export async function xray(sample: Sample, s: AppState, text: string, signal?: AbortSignal): Promise<Xray> {
  const r = await sample.json<Xray>(
    `Take this Turkish text apart for a learner. It may be a chat message with slang, typos or missing Turkish letters; understand it the way a native would.

TEXT: ${JSON.stringify(text.slice(0, 600))}

${learner(s)}

- "de": natural German translation of the whole text.
- "tone": one short German remark on tone or register if it matters (for example flirty, polite, joking), otherwise "".
- "words": every word in order. "w" exactly as written in the text, "base" its dictionary form in correct spelling, "de" its meaning here in German (a few words), "parts" the word cut into morphemes that joined together spell "w" exactly. Each part has "t", "role" (one of ${ROLES.join(", ")}; use "stem" for the root and for derivational suffixes) and "de", a very short German label such as "mein", "in", "nicht", "gerade jetzt", "ich".
- "replies": two short, natural answers the learner could send, matching the tone, with German meaning. If the text needs no answer, use [].

Reply with only this JSON:
{"de": string, "tone": string, "words": [{"w": string, "base": string, "de": string, "parts": [{"t": string, "role": string, "de": string}]}], "replies": [{"tr": string, "de": string}]}`,
    { cache: false, modelTier: "default", signal },
  );
  return {
    tr: text,
    de: str(r.de, 800),
    tone: str(r.tone, 200),
    words: arr<XrayWord>(r.words).slice(0, 60).map(cleanWord).filter((w) => w.w),
    replies: arr<{ tr: string; de: string }>(r.replies).filter((x) => x?.tr).map((x) => ({ tr: str(x.tr, 200), de: str(x.de, 200) })).slice(0, 2),
  };
}

// ------------------------------------------------------------------ dreaming

/** How much new experience there is since the last dream. */
export function dreamMaterial(s: AppState): number {
  const since = s.profile.lastDream;
  const answers = Object.values(s.skills.steps).reduce((n, k) => n + tally(k, since).n, 0);
  return s.log.mistakes.filter((m) => m.at > since).length + s.log.sessions.filter((x) => x.at > since).length * 4 + Math.floor(answers / 10);
}
export const DREAM_READY = 6;

type RawDream = Partial<Omit<DreamProposal, "drills">> & { drills?: Partial<Drill>[] };

/** A gap sentence is only usable if the gap is really one of its words. */
export function cleanDrill(d: Partial<Drill>, i: number, at: number): Drill | null {
  const step = stepOf(String(d.step));
  const tr = str(d.tr, 120).trim();
  const gap = str(d.gap, 40).trim();
  if (!step || !tr || !gap || !d.de) return null;
  const esc = gap.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!new RegExp(`(^|[^\\p{L}'])${esc}(?![\\p{L}'])`, "u").test(tr)) return null;
  const wrong = [...new Set(arr<string>(d.wrong).map((w) => str(w, 40).trim()))].filter((w) => w && normalize(w) !== normalize(gap)).slice(0, 3);
  return { id: `d${at.toString(36)}${i}`, step: step.id, de: str(d.de, 160), tr, gap, wrong, why: str(d.why, 200), tries: 0, right: 0 };
}

function cleanDream(r: RawDream, s: AppState, reviewed: DreamProposal["reviewed"], now: number): DreamProposal {
  const ids = new Set(s.profile.memories.map((m) => m.id));
  const kinds = ["weak", "strength", "focus", "fact"];
  const topics: string[] = TOPICS.map((t) => t.id);
  const have = new Set(s.cards.map((c) => normalize(c.tr)));
  return {
    at: now,
    summary: str(r.summary, 300),
    note: str(r.note, 500),
    level: str(r.level, 80) || s.profile.level,
    reviewed,
    dropped: 0,
    targets: arr<string>(r.targets).filter((t): t is StepId => !!stepOf(String(t))).slice(0, 3),
    changes: arr<MemoryChange>(r.changes)
      .filter((c) => c && ["add", "update", "remove"].includes(c.op) && (c.op === "add" || ids.has(String(c.id))))
      .map((c) => ({
        op: c.op, id: c.id ? String(c.id) : undefined, kind: (kinds.includes(String(c.kind)) ? c.kind : "weak") as Memory["kind"],
        text: str(c.text, 200), why: str(c.why), evidence: arr<string>(c.evidence).map((e) => str(e, 160)).slice(0, 3), count: Number(c.count) || 1,
      }))
      .filter((c) => c.op === "remove" || c.text)
      .slice(0, 10),
    cards: arr<DreamProposal["cards"][number]>(r.cards)
      .filter((c) => c?.tr && c?.de && !have.has(normalize(String(c.tr))))
      .map((c) => ({ tr: str(c.tr, 120), de: str(c.de, 160), note: str(c.note, 200), topic: topics.includes(String(c.topic)) ? String(c.topic) : "Aus dem Traum", why: str(c.why, 200) }))
      .slice(0, 8),
    scenarios: arr<DreamProposal["scenarios"][number]>(r.scenarios)
      .filter((c) => c?.title && c?.setting)
      .map((c) => ({ title: str(c.title, 60), character: str(c.character, 160), setting: str(c.setting, 240), goals: arr<string>(c.goals).map((g) => str(g, 80)).slice(0, 3), why: str(c.why, 200) }))
      .slice(0, 2),
    drills: arr<Partial<Drill>>(r.drills).map((d, i) => cleanDrill(d ?? {}, i, now)).filter((d): d is Drill => !!d).slice(0, 8),
  };
}

interface Verdict {
  i: number;
  ok: boolean;
  tr?: string;
}

/**
 * Dreaming, after Lamis Mukta's "Learning while you sleep" talk: a pass outside the lessons
 * that reads many past sessions plus the long-term memory, looks for patterns no single
 * session shows, and PROPOSES changes backed by evidence. Nothing changes until the learner
 * accepts it. A second call then proofreads every Turkish sentence before it is shown.
 */
export async function dream(sample: Sample, s: AppState, onStage: (t: "read" | "check") => void, signal?: AbortSignal): Promise<DreamProposal> {
  const now = Date.now();
  onStage("read");
  const raw = await sample.json<RawDream>(dreamPrompt(s), { cache: false, modelTier: "complex", signal });
  const p = finishDream(raw, s, now);
  onStage("check");
  const lines = toProofread(p);
  if (!lines.length) return p;
  const checked = await sample.json<{ items: Verdict[] }>(proofPrompt(lines), { cache: false, modelTier: "complex", signal });
  return applyProof(p, checked.items);
}

/** What a dream looks back on. */
function material(s: AppState) {
  const since = s.profile.lastDream;
  const mistakes = s.log.mistakes.filter((m) => m.at > since).slice(-90);
  const sessions = s.log.sessions.filter((x) => x.at > since).slice(-10);
  const weak = s.cards.filter((c) => c.m.lapses > 0).sort((a, b) => b.m.lapses - a.m.lapses).slice(0, 20);
  const skills = learnedSteps(s.skills).map((id) => {
    const t = tally(skill(s.skills, id), 0, Infinity, 24);
    return { step: id, title: stepOf(id)!.title, right: t.right, of: t.n };
  });
  const effects = s.profile.dreams.slice(-3).flatMap((d) =>
    (d.base ?? []).map((b) => {
      const t = tallyFresh(s.skills.steps[b.step], d.at);
      return { step: b.step, before: `${b.right}/${b.n}`, since: `${t.right}/${t.n}` };
    }),
  );
  const rules = (Object.keys(s.skills.rules) as ErrId[]).map((e) => ({ rule: ERR_DE[e], ...ruleTally(s.skills, e, 24) }));
  return { since, mistakes, sessions, weak, skills, effects, rules };
}

export function dreamPrompt(s: AppState): string {
  const { since, mistakes, sessions, weak, skills, effects, rules } = material(s);
  return `You are the dreaming step of a Turkish learning app. While the learner is away you review their recent practice together with their long-term learner memory, and propose how the memory and the study material should change. Like sleep consolidating memory: find what keeps happening across sessions.

Goal of the learner: write and talk with their Turkish girlfriend and her family in everyday Turkish. They practise in writing only. They speak German, so write every explanation, title, translation and note in German.

LEARNER MEMORY (with ids): ${JSON.stringify(s.profile.memories.map((m) => ({ id: m.id, kind: m.kind, text: m.text, seen: m.seen })))}
${learner(s)}

GRAMMAR STEPS (id: title): ${STEPS.map((x) => `${x.id}: ${x.title} ${x.tag}`).join(", ")}
RIGHT ANSWERS PER STUDIED STEP: ${JSON.stringify(skills)}
MOST FREQUENT SLIPS, found by fixed rules: ${JSON.stringify(topSlips(s.log, since).slice(0, 12).map((x) => ({ step: x.step, slip: ERR_DE[x.err], times: x.n, example: { wrote: x.ex.said, right: x.ex.better } })))}
HOW EACH RULE HOLDS ACROSS ALL STEPS (latest answers): ${JSON.stringify(rules)}
EARLIER GAP SENTENCES (tried, right): ${JSON.stringify(s.profile.drills.slice(-20).map((d) => ({ step: d.step, tr: d.tr, tried: d.tries, right: d.right })))}
DID EARLIER DREAMS HELP (right/total on new sentences before and since): ${JSON.stringify(effects)}
ALL MISTAKES SINCE THE LAST DREAM: ${JSON.stringify(mistakes.map((m) => ({ kind: m.kind, step: m.step, wrote: m.said, right: m.better, why: m.why })))}
WORDS THEY KEEP MISSING: ${JSON.stringify(weak.map((c) => ({ tr: c.tr, de: c.de, misses: c.m.lapses })))}
CHAT TRANSCRIPTS:
${sessions.map((x) => `--- ${x.scenario}\n` + x.turns.map((t) => `${t.who === "you" ? "LEARNER" : "FAMILY"}: ${t.tr}`).join("\n")).join("\n") || "(none)"}

${GRAMMAR_FACTS}
Logged corrections can themselves be wrong. Ignore any that contradict these facts.

Produce:
1. "changes" to the memory: "add" a pattern seen at least twice or clearly important; "update" (with id) to merge or sharpen; "remove" (with id) what is stale or contradicted. Kinds: weak, strength, focus (at most one), fact (only what the learner said). Each with "why", "count" and 1 to 3 "evidence" quotes from the data. Never invent evidence; propose nothing if nothing changed.
2. "targets": the 1 or 2 step ids this dream should improve most. If an earlier dream did not help a step, try a different angle this time. Do not repeat earlier gap sentences.
3. "drills": 6 short sentences from family life for exactly these slips. "tr" the full correct sentence (3 to 7 words), "gap" the ONE word in it to fill in, copied exactly, "wrong" 2 or 3 tempting wrong forms of that word that are truly wrong in this sentence, "de" the German meaning, unambiguous enough that only "gap" fits, "step" the step id, "why" one short German sentence with the rule.
4. "cards": 4 to 6 new flashcards in natural everyday Turkish that help with the weak spots. "topic" one of: ${TOPICS.map((t) => t.id).join(", ")}. "note" says when to use it. Not among the existing ones: ${JSON.stringify(s.cards.map((c) => c.tr).slice(-260))}
5. "scenarios": 1 new written scene with her or her family that makes the learner use the weak spots, with 3 short "goals". Use their real people, interests and an upcoming visit if known. "character" starts with the family role in German, for example "Der Vater: ...".
6. "summary": one sentence on what stood out. "note": two warm sentences to the learner (du), one small Turkish phrase included. "level": a short German level note.
With little data keep changes minimal and choose sensible next steps for a beginner.

Reply with only this JSON:
{"summary": string, "note": string, "level": string, "targets": string[], "changes": [{"op": "add"|"update"|"remove", "id": string, "kind": string, "text": string, "why": string, "count": number, "evidence": string[]}], "drills": [{"step": string, "tr": string, "gap": string, "wrong": string[], "de": string, "why": string}], "cards": [{"tr": string, "de": string, "note": string, "topic": string, "why": string}], "scenarios": [{"title": string, "character": string, "setting": string, "goals": string[], "why": string}]}`;

}

/** Clean up Claude's answer and throw out whatever breaks a rule the engine can check itself. */
export function finishDream(raw: RawDream, s: AppState, now: number): DreamProposal {
  const { mistakes, sessions, weak } = material(s);
  const p = cleanDream(raw, s, { sessions: sessions.length, mistakes: mistakes.length, cards: weak.length }, now);
  const offered = arr(raw.drills).length;
  const cards = p.cards.length;
  p.drills = p.drills.filter((d) => !misspelt(d.tr));
  p.cards = p.cards.filter((c) => !misspelt(c.tr));
  p.dropped = Math.max(0, offered - p.drills.length) + cards - p.cards.length;
  return p;
}

interface Line {
  tr: string;
  de: string;
  gap?: string;
  wrong?: string[];
}
export const toProofread = (p: DreamProposal): Line[] => [
  ...p.drills.map((d) => ({ tr: d.tr, de: d.de, gap: d.gap, wrong: d.wrong })),
  ...p.cards.map((c) => ({ tr: c.tr, de: c.de })),
];

export const proofPrompt = (lines: Line[]) => `Proofread Turkish teaching material as a strict native speaker. For each item decide whether a learner may safely learn it by heart.
"ok" is true only if "tr" is correct, natural everyday Turkish, "de" means the same, and, where "gap" and "wrong" are given, only "gap" fits the sentence while every word in "wrong" is really wrong there. When in doubt, ok is false.

${GRAMMAR_FACTS}

ITEMS: ${JSON.stringify(lines.map((x, i) => ({ i, ...x })))}

Reply with only this JSON: {"items": [{"i": number, "ok": boolean}]}`;

/** Keep only what the proofreader passed explicitly. */
export function applyProof(p: DreamProposal, items: unknown): DreamProposal {
  const ok = new Set(arr<Verdict>(items).filter((v) => v?.ok === true).map((v) => Number(v.i)));
  const n = p.drills.length;
  const drills = p.drills.filter((_, i) => ok.has(i));
  const cards = p.cards.filter((_, i) => ok.has(n + i));
  return { ...p, drills, cards, dropped: p.dropped + n + p.cards.length - drills.length - cards.length };
}

/** Dreams from the first version were written in English. Same proposals, German words. */
export async function dreamInGerman(sample: Sample, p: DreamProposal): Promise<DreamProposal> {
  const text = {
    summary: p.summary, note: p.note,
    changes: p.changes.map(({ text, why }) => ({ text, why })),
    cards: p.cards.map(({ tr, de, note, why }) => ({ tr, de, note, why })),
    scenarios: p.scenarios.map(({ title, character, setting, goals, why }) => ({ title, character, setting, goals, why })),
  };
  const r = await sample.json<typeof text>(
    `Translate the English text in this JSON into natural German, addressing the learner as "du". Keep all Turkish words and the value of every "tr" exactly as they are, keep keys, order and array lengths. Where a scenario has fewer than 3 "goals", split its goal into 3 short missions. Never infer anyone's gender beyond what the text says.
Reply with only the translated JSON.

${JSON.stringify(text)}`,
    { cache: false, modelTier: "default" },
  );
  const pick = <T extends object>(old: T, x: Partial<T> | undefined, keys: (keyof T)[]): T => ({ ...old, ...Object.fromEntries(keys.filter((k) => typeof x?.[k] === "string" && x[k]).map((k) => [k, x![k]])) });
  return {
    ...p, english: false, summary: str(r.summary) || p.summary, note: str(r.note, 500) || p.note,
    changes: p.changes.map((c, i) => pick(c, arr<Partial<MemoryChange>>(r.changes)[i], ["text", "why"])),
    cards: p.cards.map((c, i) => pick(c, arr<Partial<typeof c>>(r.cards)[i], ["de", "note", "why"])),
    scenarios: p.scenarios.map((s, i) => {
      const x = arr<Partial<typeof s>>(r.scenarios)[i];
      const goals = arr<string>(x?.goals).map((g) => str(g, 80)).filter(Boolean).slice(0, 3);
      return { ...pick(s, x, ["title", "character", "setting", "why"]), goals: goals.length ? goals : s.goals };
    }),
  };
}
