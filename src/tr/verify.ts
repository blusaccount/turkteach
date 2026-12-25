// Spots endings that break vowel harmony or consonant rules in Turkish somebody else wrote.
// It only speaks up when it is sure: an unknown word is never called wrong.

import { be, noun, verb, verbStem, VOWELS, type Person, type Stem, type Tense } from "./morph";
import { ADJS, FOLKS, nounOf, NOUNS, PLACES, VERBS } from "./lexicon";
import { normalize } from "./check";

const PERSONS: Person[] = [0, 1, 2, 3, 4, 5];
const CASES = ["nom", "acc", "dat", "loc", "abl", "gen", "ins"] as const;
const TENSES: Exclude<Tense, "iste">[] = ["iyor", "di", "mis", "ecek", "ir", "ebil", "eyim", "in"];
const MORE = ["çay", "kahve", "ekmek", "tuz", "su", "çorba", "anne", "baba", "aile", "abla", "dede", "teyze", "isim", "oğul", "oda"];

/** a and e swap by harmony, and so do ı i u ü. d and t swap by the consonant before. */
const shape = (w: string) => [...w].map((c) => ("ae".includes(c) ? "A" : "ıiuü".includes(c) ? "I" : "dt".includes(c) ? "D" : c)).join("");

const vowels = (w: string) => [...w].filter((c) => VOWELS.includes(c)).join("");

let table: { real: Set<string>; byShape: Map<string, string[]> } | null = null;
function forms() {
  if (table) return table;
  const real = new Set<string>();
  const byShape = new Map<string, string[]>();
  const put = (stem: string, w: string) => {
    const f = normalize(w);
    real.add(f);
    const key = normalize(stem) + "|" + shape(f.slice(stem.length));
    byShape.set(key, [...(byShape.get(key) ?? []), f]);
  };
  const people = FOLKS.map((x) => x.stem);
  const nouns: Stem[] = [...NOUNS, ...MORE.map(nounOf), ...PLACES, ...people];
  for (const n of nouns)
    for (const c of CASES) {
      put(n.text, noun(n, { case: c }).text);
      if (n.proper || people.includes(n)) continue;
      put(n.text, noun(n, { plural: true, case: c }).text);
      for (const p of PERSONS) for (const plural of [false, true]) put(n.text, noun(n, { plural, poss: p, case: c }).text);
    }
  for (const a of ADJS) for (const p of PERSONS) put(a.text, be(a, p).text);
  for (const v of VERBS)
    for (const tense of TENSES)
      for (const p of PERSONS) for (const neg of [false, true]) {
        const { pre, stem } = verbStem(v.inf);
        put(stem, verb(v.inf, { tense, p, neg }).text.slice(pre.length));
      }
  return (table = { real, byShape });
}

/** The first word that is a known word with a broken ending, with the form it should have. */
export function misspelt(text: string): { word: string; right: string } | null {
  const { real, byShape } = forms();
  for (const word of normalize(text).split(" ")) {
    if (real.has(word)) continue;
    for (let i = word.length - 1; i >= 2; i--) {
      const rest = word.slice(i);
      // Without a vowel in the ending there is no harmony to break.
      if (![...rest].some((c) => VOWELS.includes(c))) continue;
      const right = byShape.get(word.slice(0, i) + "|" + shape(rest))?.[0];
      if (!right) continue;
      // Two letters and a d/t swap make other real words: altı is six, aldı is "took".
      if (i === 2 && vowels(right) === vowels(word)) continue;
      return { word, right };
    }
  }
  return null;
}
