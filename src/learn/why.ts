// The one or two German sentences under a mistake. They speak about what actually went wrong,
// in words that need no grammar book: "Nach u kommt a", "Wohin? Dann -a", "Für „du“ endet es auf -sun".

import type { ErrId } from "../tr/check";
import { normalize } from "../tr/check";
import { HARD, isVowel, lower, textOf, verbStem, type Seg } from "../tr/morph";
import type { StepId } from "../content/steps";
import type { Target } from "./exercises";

const join = (segs: Seg[]) => segs.map((s) => s.t).join("").trim();
const only = (t: Target, ...roles: Seg["role"][]) => join(t.segs.filter((s) => roles.includes(s.role)));

/** The last ending of a kind with the letter that joins it on: "yim", "sı", "ya". */
function ending(t: Target, role: Seg["role"]): string {
  const i = t.segs.map((s) => s.role).lastIndexOf(role);
  if (i < 0) return "";
  return ((t.segs[i - 1]?.role === "buffer" ? t.segs[i - 1].t : "") + t.segs[i].t).replace(/^'/, "");
}

/** First letter that differs, in the right form and in the answer. */
function slip(given: string, t: Target) {
  const right = normalize(textOf(t.segs));
  const g = normalize(given);
  const at = [...right].findIndex((c, i) => c !== g[i]);
  return { right, at, letter: right[at] ?? "", before: at < 0 ? right : right.slice(0, at) };
}

const WHO: [RegExp, string][] = [
  [/^(ben|benim) /i, "ich"], [/^(sen|senin) /i, "du"], [/^(o|onun) /i, "er/sie"],
  [/^(biz|bizim) /i, "wir"], [/^(siz|sizin) /i, "Sie"], [/^(onlar|onların) /i, "sie alle"],
];
const MINE: Record<string, string> = { ich: "mein", du: "dein", "er/sie": "sein/ihr", wir: "unser", Sie: "Ihr" };

/** Who the form is about: from the pronoun, or in questions from the ending itself. */
function whoOf(t: Target): string {
  const said = WHO.find(([re]) => re.test(t.before))?.[1];
  if (said) return said;
  const end = lower(only(t, "person"));
  if (/n[ıiuü]z$/.test(end)) return "Sie";
  if (/n$/.test(end)) return "du";
  if (/m$/.test(end)) return "ich";
  return end ? "wir" : "er/sie";
}

function personLine(t: Target): string {
  const end = ending(t, "person");
  return end ? `Für „${whoOf(t)}“ kommt am Ende -${end}.` : "Bei er/sie kommt keine Endung für die Person.";
}

/** What the missing or mixed-up ending is for. */
export function purpose(t: Target): string {
  const end = ending(t, "case");
  const right = textOf(t.segs);
  const not = t.segs.some((s) => s.role === "neg");
  const tense = only(t, "tense").replace(/ğ$/, "k");
  const when = (text: string) => (not ? `Erst „nicht“ mit -${only(t, "neg")}, dann die Zeit mit -${tense}.` : `${text} Dann -${tense}.`);
  switch (t.step) {
    case "plural":
      return t.segs.length > 1 ? `Mehrere? Dann -${only(t, "plural")}.` : "Nach einer Zahl bleibt die Einzahl.";
    case "be":
      return personLine(t);
    case "not":
      return t.base === "değil" ? personLine(t) : `Für „${whoOf(t)}“ heißt das Fragewort hier ${right}.`;
    case "where":
      return t.segs.some((s) => s.role === "person") ? `Erst der Ort mit -${end}, dann „ich bin“ mit -${ending(t, "person")}.` : `Wo? Dann -${end}.`;
    case "from":
      if (t.after.includes("yardım")) return `Wem? yardım etmek braucht -${end}.`;
      return /n$/.test(end) ? `Woher? Dann -${end}.` : `Wohin? Dann -${end}.`;
    case "object":
      return end ? `Etwas Bestimmtes (den, die, das) bekommt -${end}.` : "„ein“ bleibt ohne Endung.";
    case "of":
      return end ? `Wem gehört es? Dann -${end}.` : `Auch das zweite Wort braucht eine Endung: ${right}.`;
    case "mine":
      return `Für „${MINE[whoOf(t)]}“ kommt am Ende -${ending(t, "poss")}.`;
    case "now":
      return when("Gerade jetzt?");
    case "past":
      return when("Schon vorbei?");
    case "future":
      return when("Kommt erst noch?");
    case "want":
      if (right.includes(" ist")) return `Wollen: Grundform plus ${right.split(" ").at(-1)}.`;
      return not ? `Nicht können: -${only(t, "mood", "neg")}, ohne bil.` : `Können: -${only(t, "mood")}.`;
    case "polite":
      return not ? `Nie oder grundsätzlich nicht: ${right}.` : `${t.after === "?" ? "Höfliche Frage?" : "Immer wieder?"} Dann -${tense}.`;
    case "lets":
      if (not) return `Verbot: -${only(t, "neg")} direkt ans Verb.`;
      if (t.segs.some((s) => s.role === "ask")) return `Soll ich? Dann -${only(t, "mood")} und das Fragewort.`;
      return only(t, "person") ? `Höflich bitten: -${only(t, "person")}.` : `Lass uns: -${only(t, "mood")}.`;
    case "hearsay":
      return when("Nur gehört, nicht erlebt?");
    case "talk":
      return "";
  }
}

/** -er or -ir: the choice has its own rule and is no matter of harmony. */
function shortOrLong(t: Target, letter: string, given: string): string | null {
  const tense = t.segs.find((s) => s.role === "tense")?.t ?? "";
  const { stem } = verbStem(t.base);
  const at = normalize(textOf(t.segs)).indexOf(stem) + stem.length;
  const g = normalize(given)[at] ?? "";
  const low = (c: string) => "ae".includes(c);
  if (t.step !== "polite" || !/^.r$/.test(tense) || letter !== tense[0] || !isVowel(g) || low(g) === low(tense[0])) return null;
  if ([...stem].filter(isVowel).length > 1) return `Mehrere Silben bekommen -ır, -ir, -ur oder -ür: ${stem}${tense}.`;
  return low(tense[0]) ? `Eine Silbe bekommt -ar oder -er: ${stem}${tense}.` : `${stem} ist eine Ausnahme: ${stem}${tense}.`;
}

/** Steps whose forms carry a person at the end. */
const VERBAL = new Set<StepId>(["be", "now", "past", "want", "future", "polite", "hearsay"]);

/** Explains a wrong answer. Null when only the exercise itself knows the reason. */
export function whyWrong(t: Target, given: string, err?: ErrId): string | null {
  // Gap sentences from dreams have no pieces, but bring their own reason.
  if (!err || !t.base || t.step === "talk") return null;
  const rule = (id: string) => t.rules.filter((r) => r.id === id).map((r) => r.text).at(-1);
  const { right: plain, at, letter, before } = slip(given, t);
  const right = textOf(t.segs);
  const prev = before.replace(/'$/, "").at(-1) ?? "";
  switch (err) {
    case "letters":
      return "Im Türkischen sind i und ı, o und ö, u und ü, s und ş verschiedene Buchstaben.";
    case "harmony": {
      const narrow = plain.slice(at + 1).startsWith("yor") ? t.rules.find((r) => r.text.startsWith("Vor -yor"))?.text : undefined;
      const special = shortOrLong(t, letter, given) ?? narrow;
      if (special) return special;
      const from = [...before].reverse().find(isVowel);
      return from && isVowel(letter) ? `Nach ${from} kommt ${letter}: ${right}.` : null;
    }
    case "hard":
      if (letter === "t" && HARD.includes(prev)) return `${prev} ist hart, also t: ${right}.`;
      if (letter === "d") return isVowel(prev) ? `Nach einem Vokal bleibt d: ${right}.` : `${prev} ist weich, also bleibt d: ${right}.`;
      return null;
    case "soft":
      return rule("soft") ?? null;
    case "buffer":
      return rule("buffer") ?? null;
    case "person":
      return personLine(t);
    case "missing":
    case "suffix":
    case "word": {
      // The right ending for the wrong person is about the person, not about the tense.
      const end = only(t, "person");
      const stem = end && plain.endsWith(lower(end)) ? plain.slice(0, -end.length) : plain;
      const other = t.wrong.some((w) => normalize(w) === normalize(given)) || normalize(given).startsWith(stem);
      if (VERBAL.has(t.step) && other) return personLine(t);
      return purpose(t) || null;
    }
    default:
      return null;
  }
}
