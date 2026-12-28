// Checking typed answers and working out which rule went wrong.

import { HARD, highVowel, isVowel, lower, lowVowel, textOf, VOWELS, type Seg } from "./morph";

export type Verdict = "right" | "almost" | "wrong";

export function normalize(s: string): string {
  return s
    .toLocaleLowerCase("tr")
    .replace(/[’`´]/g, "'")
    .replace(/[.,!?;:"“”„()…]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const FOLD: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i" };
export const fold = (s: string) => [...s].map((c) => FOLD[c] ?? c).join("");
const bare = (s: string) => normalize(s).replace(/'/g, "");

export function lev(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++)
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

/** What the verb must end in for a pronoun in front of it to be right. */
const SPOKEN_FOR: [string, RegExp][] = [["ben ", /m$/], ["sen ", /n$/], ["biz ", /(k|[ıiuü]z)$/], ["siz ", /n[ıiuü]z$/]];
/** Turkish may leave out ben, sen, biz, siz: the ending already says who. "Sen iyiyim" stays wrong. */
const unspoken = (s: string) => {
  const p = SPOKEN_FOR.find(([w, end]) => s.startsWith(w) && end.test(s));
  return p ? s.slice(p[0].length) : s;
};
const joined = (s: string) => fold(s).replace(/ /g, "");

/** Accepts any of the alternatives in "A / B". `strict` refuses missing Turkish letters. */
export function check(given: string, expected: string, opts: { strict?: boolean } = {}): Verdict {
  const g = normalize(given);
  if (!g) return "wrong";
  const options = [expected, ...expected.split(" / ")].map(normalize);
  if (options.includes(g)) return "right";
  // A missing apostrophe is a spelling detail, not a grammar mistake.
  if (options.some((o) => o.replace(/'/g, "") === g.replace(/'/g, ""))) return "almost";
  if (opts.strict) return "wrong";
  if (options.some((o) => unspoken(o) === unspoken(g))) return "right";
  for (const o of options.flatMap((x) => [x, unspoken(x)])) {
    if (joined(o) === joined(unspoken(g)) || joined(o) === joined(g)) return "almost";
    if (o.length > 6 && lev(fold(o), fold(g)) <= 1) return "almost";
  }
  return "wrong";
}

export type ErrId = "harmony" | "hard" | "soft" | "buffer" | "missing" | "suffix" | "person" | "letters" | "word" | "order" | "meaning";

export const ERR_DE: Record<ErrId, string> = {
  harmony: "Vokal in der Endung",
  hard: "d oder t",
  soft: "p, ç, t, k werden weich",
  buffer: "Bindebuchstabe",
  missing: "Fehlende Endung",
  suffix: "Falsche Endung",
  person: "Falsche Person",
  letters: "ı/i, ö/o, ş/s …",
  word: "Falsches Wort",
  order: "Reihenfolge der Wörter",
  meaning: "Bedeutung",
};

/** Headline over a wrong answer: says what to look at. */
export const ERR_HEAD: Partial<Record<ErrId, string>> = {
  harmony: "Der Vokal passt nicht",
  hard: "d oder t?",
  soft: "Hier ändert sich ein Buchstabe",
  buffer: "Achte auf den Bindebuchstaben",
  missing: "Da fehlt eine Endung",
  suffix: "Falsche Endung",
  person: "Falsche Person",
  order: "Andere Reihenfolge",
};

const swapVowels = (s: string) => [...s].map((c) => (VOWELS.includes(c) ? "V" : c)).join("");
const HARDPAIR: Record<string, string> = { d: "t", t: "d", c: "ç", ç: "c" };
const SOFTPAIR: Record<string, string> = { b: "p", c: "ç", d: "t", ğ: "k", g: "k" };

/** Compare a wrong answer with the right form built by the engine and name the rule that broke. */
export function diagnose(given: string, target: Seg[]): ErrId {
  const g = bare(given);
  const t = bare(textOf(target));
  if (!g) return "missing";
  if (g === t) return "letters";
  const stem = bare(target.find((s) => s.role === "stem")?.t ?? "");
  const stemHard = stem.slice(0, -1) + (SOFTPAIR[stem.at(-1) ?? ""] ?? stem.at(-1) ?? "");
  if (g === stem || g === stemHard) return "missing";
  // Same consonants, other vowels: either harmony or untyped Turkish letters.
  if (swapVowels(g) === swapVowels(t)) {
    const stemPart = g.slice(0, stem.length);
    if (stemPart !== stem && fold(stemPart) === fold(stem) && fold(g) === fold(t)) return "letters";
    // anneme and annemi differ in one vowel, but they are two endings, not a slip in harmony.
    const at = [...t].findIndex((c, i) => c !== g[i]);
    let end = 0;
    const seg = target.find((s) => (end += bare(s.t).length) > at);
    const low = (c: string) => c === "a" || c === "e";
    if ((seg?.role === "case" || seg?.role === "poss") && low(g[at]) !== low(t[at])) return "suffix";
    return "harmony";
  }
  if (g.length === t.length) {
    const diff = [...g].map((c, i) => [c, t[i], i] as const).filter(([a, b]) => a !== b);
    const cons = diff.filter(([a]) => !VOWELS.includes(a));
    if (cons.every(([a, b]) => HARDPAIR[a] === b) && cons.length) {
      const i = cons[0][2];
      if (i >= stem.length || HARD.includes(t[i - 1] ?? "")) return "hard";
      return "soft";
    }
    if (cons.every(([a, b]) => SOFTPAIR[b] === a) && cons.length) return "soft";
    if (fold(g) === fold(t)) return "letters";
  }
  // Without buffers the rest agrees: evi-ı, araba-a …
  const noBuffer = bare(target.filter((s) => s.role !== "buffer").map((s) => s.t).join(""));
  if (swapVowels(g) === swapVowels(noBuffer)) return "buffer";
  if (target.some((s) => s.role === "buffer") && lev(swapVowels(g), swapVowels(t)) === 1 && g.length !== t.length) return "buffer";
  const person = target.filter((s) => s.role === "person").map((s) => s.t).join("");
  const withoutPerson = person && t.endsWith(bare(person)) ? t.slice(0, -bare(person).length) : "";
  if (withoutPerson && g.startsWith(withoutPerson)) return "person";
  // A strict prefix of the target: an ending is missing.
  if (t.startsWith(g) && g.length >= stem.length) return "missing";
  const same = Math.max(2, Math.min(stem.length, 4));
  if (fold(g.slice(0, same)) === fold(t.slice(0, same))) return "suffix";
  return "word";
}

/** Plausible wrong tiles for a suffix: wrong harmony, wrong d/t, missing buffer. */
export function distractors(host: string, suffix: string): string[] {
  // -yor and -bil never change, only what stands before them.
  const fixed = suffix.match(/^(.+?)(yor|bil)$/);
  if (fixed && VOWELS.includes(fixed[1].at(-1)!)) return distractors(host, fixed[1]).map((x) => x + fixed[2]);
  if (suffix === "yor") return ["yar", "yur"];
  const out = new Set<string>();
  const vowels = [...suffix].filter((c) => VOWELS.includes(c));
  if (vowels.length) {
    const low = vowels.every((c) => c === "a" || c === "e");
    const sets = low ? ["a", "e"] : ["ı", "i", "u", "ü"];
    for (const s of sets) {
      out.add(
        [...suffix]
          .map((c) => (!VOWELS.includes(c) ? c : low ? s : c === "a" || c === "e" ? lowVowel(s) : s))
          .join(""),
      );
    }
  }
  const first = suffix[0];
  if (first === "d" || first === "t") for (const x of [...out]) out.add((first === "d" ? "t" : "d") + x.slice(1));
  if (isVowel(first) && isVowel(host.at(-1))) out.add("y" + suffix);
  // -er or -ir: the aorist picks by syllable count, so the other pair is a real trap.
  const aorist = suffix.match(/^([aeıiuü])r$/);
  if (aorist) out.add("ae".includes(aorist[1]) ? highVowel(aorist[1]) + "r" : lowVowel(aorist[1]) + "r");
  out.delete(suffix);
  return [...out];
}

export const vowelTrace = (word: string): { ch: string; vowel: boolean; last: boolean }[] => {
  const chars = [...word];
  const lastI = chars.map((c) => VOWELS.includes(lower(c))).lastIndexOf(true);
  return chars.map((ch, i) => ({ ch, vowel: VOWELS.includes(lower(ch)), last: i === lastI }));
};
export { highVowel, lowVowel };
