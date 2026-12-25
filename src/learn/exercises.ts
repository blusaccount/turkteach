// Builds exercises for every grammar step. All forms come from the morphology engine, so
// answers, wrong options and explanations are rule-based and never guessed by an AI.

import { ask, be, noun, notBe, textOf, verb, verbQuestion, type Person, type Rule, type Seg, type Word } from "../tr/morph";
import {
  ADJS, bin, dative, DEN, EINEN, FOLKS, germanAsk, germanVerb, mein, NOUNS, nounOf, owned, PLACES, SUBJ, VERBS, verbOf,
  type Noun, type Verb,
} from "../tr/lexicon";
import { distractors, type ErrId } from "../tr/check";
import type { Picture } from "../content/visuals";
import { SPOKEN, stepOf, STEPS, type Sentence, type StepId } from "../content/steps";

/** A sentence with one gap whose filling the engine knows piece by piece. */
export interface Target {
  step: StepId;
  /** German meaning of the whole line. */
  cue: string;
  before: string;
  after: string;
  /** The word as it stands in the dictionary. */
  base: string;
  segs: Seg[];
  rules: Rule[];
  /** Other forms that make sense as wrong options, with the slip they stand for. */
  wrong: string[];
}

export type Exercise =
  | { k: "type"; step: StepId; target: Target }
  | { k: "build"; step: StepId; target: Target; tiles: string[]; blocks: { t: string; role: Seg["role"] }[] }
  | { k: "pick"; step: StepId; cue: string; before: string; after: string; options: string[]; answer: number; why: string; target?: Target }
  | { k: "mean"; step: StepId; tr: string; options: string[]; answer: number; why: string }
  | { k: "see"; step: StepId; pic: Picture; options: string[]; answer: number; why: string; de: string }
  | { k: "order"; step: StepId; cue: string; words: string[]; answer: string }
  | { k: "spot"; step: StepId; cue: string; words: string[]; bad: number; fix: string; why: string };

export type Kind = Exercise["k"];

/** Which slips this word invites, read off the rules that shaped it. */
export function traps(t: Target): Set<ErrId> {
  const out = new Set<ErrId>();
  if (t.segs.length < 2) return out;
  for (const x of t.rules) {
    if (x.id === "harm2" || x.id === "harm4") out.add("harmony");
    else if (x.id === "hard" || x.id === "soft" || x.id === "buffer") out.add(x.id);
  }
  if (t.segs.some((s) => s.role === "person")) out.add("person");
  return out.add("missing").add("suffix");
}

type Rand = () => number;
const pickOf = <T>(a: readonly T[], r: Rand): T => a[Math.floor(r() * a.length)];
export function shuffle<T>(a: readonly T[], r: Rand = Math.random): T[] {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}
const cap = (s: string) => (s ? s[0].toLocaleUpperCase("tr") + s.slice(1) : s);
const capDe = (s: string) => s[0].toUpperCase() + s.slice(1);

const mk = (step: StepId, cue: string, before: string, after: string, base: string, w: Word | { segs: Seg[]; rules: Rule[] }, wrong: string[] = []): Target => ({
  step, cue, before, after, base, segs: w.segs, rules: w.rules, wrong,
});

const BEN = ["Ben", "Sen", "O", "Biz", "Siz", "Onlar"];
const BENIM = ["Benim", "Senin", "Onun", "Bizim", "Sizin", "Onların"];
const others = (inf: string, tense: Parameters<typeof verb>[1]["tense"], p: Person, neg = false) =>
  ([0, 1, 2, 3, 4] as Person[]).filter((q) => q !== p).map((q) => verb(inf, { tense, p: q, neg }).text);

const adjDe = (x: { de: string; dePl?: string }, p: Person) => (p === 3 && x.dePl) || x.de;
const PLACE_STEMS = () => PLACES;
const withObj = (x: Verb) => (x.with ? x.with[0] + " " : "");
/** Verbs that make a natural short sentence, some with their everyday object. */
const SOLO = VERBS.filter((v) => ["gelmek", "gitmek", "beklemek", "okumak", "yazmak", "anlamak", "konuşmak", "oturmak", "çalışmak", "uyumak", "öğrenmek", "yemek", "içmek", "pişirmek", "sormak", "oynamak", "gülmek", "yardım etmek", "başlamak"].includes(v.inf));

function verbTarget(step: StepId, x: Verb, tense: "iyor" | "di" | "ecek" | "ebil" | "iste" | "mis", p: Person, neg: boolean): Target {
  return mk(step, capDe(germanVerb(x, tense, p, neg)) + ".", `${BEN[p]} ${withObj(x)}`, ".", x.inf, verb(x.inf, { tense, p, neg }), others(x.inf, tense, p, neg));
}

const questionTarget = (step: StepId, x: Verb, tense: "iyor" | "di" | "ecek" | "ebil", p: Person): Target =>
  mk(step, germanAsk(x, tense, p), cap(withObj(x)), "?", x.inf, { segs: verbQuestion(x.inf, tense, p), rules: ask(verb(x.inf, { tense, p: tense === "di" ? p : 2 }).text, p).rules });

const persons: Person[] = [0, 0, 1, 1, 2, 3, 4, 4];

const OBJECTS: [string, string[], (de: string, n: Noun) => string][] = [
  ["görmek", ["ev", "çocuk", "köpek", "kedi", "araba", "ağaç", "komşu", "telefon", "anahtar", "çiçek"], (d) => `Ich sehe ${d}.`],
  ["almak", ["kitap", "tabak", "bardak", "kaşık", "hediye", "telefon", "anahtar", "çiçek", "elma", "yumurta"], (d) => `Ich nehme ${d}.`],
  ["okumak", ["kitap", "mesaj"], (d) => `Ich lese ${d}.`],
  ["beklemek", ["misafir", "arkadaş", "komşu", "kuzen"], (d) => `Ich warte auf ${d}.`],
];
const WEAK_N = new Set(["komşu"]); // den Nachbarn

const ASKABLE = new Set(["gelmek", "beklemek", "yazmak", "konuşmak", "içmek", "yardım etmek", "başlamak", "okumak", "pişirmek"]);
/** Offered to a guest rather than asked of them: "Möchten Sie Tee trinken?" */
const OFFER = new Set(["içmek", "almak"]);
/** "sitzen" sounds odd as a request; German says "sich setzen". */
const SIT = { lets: "Lass uns hinsetzen!", shall: "Soll ich mich hinsetzen?", please: "Bitte setzen Sie sich!", not: "Setz dich nicht!" };
const HABIT = new Set(["gelmek", "gitmek", "okumak", "yazmak", "konuşmak", "çalışmak", "uyumak", "öğrenmek", "yemek", "içmek", "pişirmek", "oynamak", "gülmek", "yardım etmek"]);

/** One generator per step. `r` is a random source so tests can be repeatable. */
const MAKE: Record<StepId, (r: Rand) => Target> = {
  plural(r) {
    const x = pickOf(NOUNS, r);
    if (r() < 0.2) {
      const [num, de] = pickOf([["İki", "Zwei"], ["Üç", "Drei"], ["Beş", "Fünf"]], r);
      const y = pickOf(NOUNS.filter((q) => q.text !== "göz"), r);
      return mk("plural", `${de} ${y.pl}`, num + " ", "", y.text, { segs: [{ t: y.text, role: "stem" }], rules: [{ id: "link", text: "Nach einer Zahl bleibt die Einzahl." }] }, [noun(y, { plural: true }).text]);
    }
    return mk("plural", x.pl === x.de ? `${x.pl} (mehrere)` : capDe(x.pl), "", "", x.text, noun(x, { plural: true }));
  },
  be(r) {
    const x = pickOf(ADJS, r);
    const p = pickOf([0, 0, 1, 3, 4] as Person[], r);
    return mk("be", `${capDe(SUBJ[p])} ${bin(p)} ${adjDe(x, p)}.`, BEN[p] + " ", ".", x.text, be(x, p), ([0, 1, 3, 4] as Person[]).filter((q) => q !== p).map((q) => be(x, q).text));
  },
  not(r) {
    const x = pickOf(ADJS, r);
    const p = pickOf([0, 0, 1, 3, 4] as Person[], r);
    if (r() < 0.5)
      return mk("not", `${capDe(SUBJ[p])} ${bin(p)} ${x.not ? x.not[p === 3 ? 1 : 0] : `nicht ${x.de}`}.`, `${BEN[p]} ${x.text} `, ".", "değil", notBe(p), ([0, 1, 3, 4] as Person[]).filter((q) => q !== p).map((q) => notBe(q).text));
    const q = pickOf([1, 1, 4, 2] as Person[], r);
    return mk("not", q === 2 ? `Ist er/sie ${x.de}?` : `${capDe(bin(q))} ${SUBJ[q]} ${x.de}?`, `${BEN[q]} ${x.text} `, "?", "mi", ask(x.text, q));
  },
  where(r) {
    const x = pickOf(PLACE_STEMS(), r);
    if (r() < 0.25) {
      const loc = noun(x, { case: "loc" });
      const b = be({ text: loc.text }, 0);
      return mk("where", `Ich bin ${x.wo}.`, "Ben ", ".", x.text, { segs: [...loc.segs, ...b.segs.slice(1)], rules: [...loc.rules, ...b.rules] }, [noun(x, { case: "dat" }).text, loc.text]);
    }
    const f = pickOf(FOLKS, r);
    return mk("where", `${capDe(f.de)} ${f.tr === "çocuklar" ? "sind" : "ist"} ${x.wo}.`, cap(f.tr) + " ", ".", x.text, noun(x, { case: "loc" }), [noun(x, { case: "dat" }).text, noun(x, { case: "abl" }).text]);
  },
  from(r) {
    const x = pickOf(PLACE_STEMS().filter((q) => q.text !== "otobüs"), r);
    if (r() < 0.2) {
      const f = pickOf(FOLKS.slice(0, 6).filter((q) => q.tr !== "çocuklar"), r);
      return mk("from", `Ich helfe ${dative(f.de)}.`, "Ben ", " yardım ediyorum.", f.tr, noun(f.stem, { case: "dat" }), [noun(f.stem, { case: "acc" }).text, noun(f.stem, { case: "loc" }).text]);
    }
    const to = r() < 0.5;
    const all = { dat: noun(x, { case: "dat" }), loc: noun(x, { case: "loc" }), abl: noun(x, { case: "abl" }) };
    return to
      ? mk("from", `Ich ${x.proper ? "fahre" : "gehe"} ${x.wohin}.`, "Ben ", " gidiyorum.", x.text, all.dat, [all.loc.text, all.abl.text])
      : mk("from", `Ich komme ${x.woher}.`, "Ben ", " geliyorum.", x.text, all.abl, [all.loc.text, all.dat.text]);
  },
  now(r) {
    const x = pickOf(SOLO, r);
    const q = r();
    if (q < 0.18) return questionTarget("now", x, "iyor", pickOf([1, 4] as Person[], r));
    return verbTarget("now", x, "iyor", pickOf(persons, r), q < 0.45);
  },
  mine(r) {
    const x = pickOf([...NOUNS.filter((q) => !["gün", "ağaç", "şarkı", "film", "yumurta", "zeytin"].includes(q.text)), nounOf("anne"), nounOf("baba"), nounOf("aile"), nounOf("abla"), nounOf("isim")], r);
    const p = pickOf([0, 0, 1, 2, 3, 4] as Person[], r);
    return mk("mine", capDe(mein(p, x.g)) + " " + x.de, BENIM[p] + " ", "", x.text, noun(x, { poss: p }), ([0, 1, 2, 3, 4] as Person[]).filter((q) => q !== p).map((q) => noun(x, { poss: q }).text));
  },
  object(r) {
    const [inf, words, de] = pickOf(OBJECTS, r);
    const x = nounOf(pickOf(words, r));
    const tail = ` ${verb(inf, { tense: "iyor", p: 0 }).text}.`;
    const acc = noun(x, { case: "acc" });
    const name = x.de + (WEAK_N.has(x.text) ? "n" : "");
    if (r() < 0.25)
      return mk("object", de(`${EINEN[x.g]} ${name}`, x), "Ben bir ", tail, x.text, { segs: [{ t: x.text, role: "stem" }], rules: [{ id: "link", text: "„ein“ bleibt ohne Endung." }] }, [acc.text, noun(x, { case: "dat" }).text]);
    return mk("object", de(`${DEN[x.g]} ${name}`, x), "Ben ", tail, x.text, acc, [x.text, noun(x, { case: "dat" }).text]);
  },
  of(r) {
    const f = pickOf(FOLKS.filter((q) => q.tr !== "çocuklar"), r);
    const x = pickOf(["ev", "araba", "telefon", "kedi", "köpek", "kitap", "anahtar", "tabak"].map(nounOf), r);
    const cue = capDe(owned(x, f.de));
    const owner = noun({ ...f.stem, text: cap(f.stem.text) }, { case: "gen" });
    const thing = noun(x, { poss: 2 });
    return r() < 0.5
      ? mk("of", cue, owner.text + " ", "", x.text, thing, [x.text, noun(x, { case: "loc" }).text])
      : mk("of", cue, "", " " + thing.text, cap(f.tr), owner, [cap(f.tr), noun({ ...f.stem, text: cap(f.stem.text) }, { case: "dat" }).text]);
  },
  past(r) {
    const x = pickOf(SOLO, r);
    const q = r();
    if (q < 0.15) return questionTarget("past", x, "di", pickOf([1, 4] as Person[], r));
    return verbTarget("past", x, "di", pickOf(persons, r), q < 0.4);
  },
  want(r) {
    const x = pickOf(SOLO, r);
    const q = r();
    if (q < 0.2) return questionTarget("want", x, "ebil", 0);
    if (q < 0.4) return verbTarget("want", x, "iste", pickOf([0, 0, 1, 3] as Person[], r), r() < 0.3);
    return verbTarget("want", x, "ebil", pickOf(persons, r), q > 0.75);
  },
  future(r) {
    const x = pickOf(SOLO, r);
    const q = r();
    if (q < 0.15) return questionTarget("future", x, "ecek", pickOf([1, 4] as Person[], r));
    return verbTarget("future", x, "ecek", pickOf(persons, r), q < 0.35);
  },
  polite(r) {
    if (r() < 0.45) {
      const x = pickOf([...SOLO.filter((v) => ASKABLE.has(v.inf)), verbOf("almak")], r);
      const p = pickOf([1, 4, 4] as Person[], r);
      const cue = [(OFFER.has(x.inf) ? "Möchte" : "Würde") + (p === 1 ? "st du" : "n Sie"), x.with?.[1], x.de].filter(Boolean).join(" ") + "?";
      return mk("polite", cue, cap(withObj(x)), "?", x.inf, { segs: verbQuestion(x.inf, "ir", p), rules: verb(x.inf, { tense: "ir", p: 2 }).rules });
    }
    const x = pickOf(SOLO.filter((v) => HABIT.has(v.inf)), r);
    const p = pickOf([0, 0, 1, 2, 3] as Person[], r);
    const neg = r() < 0.45;
    const cue = [capDe(SUBJ[p]), x.pres[Math.min(p, 3) as 0], neg ? "nie" : "jeden Tag", x.with?.[1], x.tail].filter(Boolean).join(" ") + ".";
    return mk("polite", cue, `${BEN[p]} ${neg ? "hiç" : "her gün"} ${withObj(x)}`, ".", x.inf, verb(x.inf, { tense: "ir", p, neg }), others(x.inf, "ir", p, neg));
  },
  lets(r) {
    const x = pickOf(SOLO.filter((v) => !["anlamak", "sormak"].includes(v.inf)), r);
    const q = r();
    const obj = x.with?.[1] ? x.with[1] + " " : "";
    const tail = x.tail ? " " + x.tail : "";
    const sit = x.inf === "oturmak" ? SIT : null;
    if (q < 0.35) return mk("lets", sit?.lets ?? `Lass uns ${obj}${x.de}!`, "Hadi " + withObj(x), "!", x.inf, verb(x.inf, { tense: "eyim", p: 3 }), [verb(x.inf, { tense: "eyim", p: 0 }).text]);
    if (q < 0.6) return mk("lets", sit?.shall ?? `Soll ich ${obj}${x.de}?`, cap(withObj(x)), "?", x.inf, { segs: verbQuestion(x.inf, "eyim", 0), rules: verb(x.inf, { tense: "eyim", p: 0 }).rules });
    if (q < 0.8) return mk("lets", sit?.please ?? `Bitte ${x.pres[3]} Sie${obj ? " " + obj.trim() : ""}${tail}!`, "Lütfen " + withObj(x), "!", x.inf, verb(x.inf, { tense: "in", p: 4 }), [verb(x.inf, { tense: "in", p: 1 }).text]);
    return mk("lets", sit?.not ?? `${capDe(x.imp)} ${x.with?.[2] ?? "nicht"}${tail}!`, cap(withObj(x)), "!", x.inf, verb(x.inf, { tense: "in", p: 1, neg: true }), [verb(x.inf, { tense: "in", p: 4, neg: true }).text]);
  },
  hearsay(r) {
    const x = pickOf(SOLO, r);
    // Not "onlar": both gelmiş and gelmişler are right there.
    return verbTarget("hearsay", x, "mis", 2, r() < 0.2);
  },
  talk(r) {
    const [said, written, de] = pickOf(SPOKEN, r);
    const more = shuffle(SPOKEN.filter((s) => s[1] !== written), r).slice(0, 2).map((s) => s[1]);
    return mk("talk", `„${said}“ (${de})`, "", "", said, { segs: [{ t: written, role: "stem" }], rules: [] }, more);
  },
};

/** Pieces the learner clicks together: buffers belong to the suffix after them. */
export function blocksOf(segs: Seg[]): { t: string; role: Seg["role"] }[] {
  const out: { t: string; role: Seg["role"] }[] = [];
  let carry = "";
  for (const s of segs) {
    if (s.role === "buffer") carry += s.t;
    else if (s.t.trim() === "") carry += " ";
    else {
      out.push({ t: carry + s.t, role: s.role });
      carry = "";
    }
  }
  return out;
}

function toBuild(t: Target, r: Rand): Exercise | null {
  const blocks = blocksOf(t.segs);
  if (blocks.length < 2 || blocks.length > 5) return null;
  const tiles = blocks.slice(1).map((b) => b.t);
  let host = blocks[0].t;
  const extra: string[] = [];
  for (const b of blocks.slice(1)) {
    const lead = b.t.startsWith(" ") ? " " : "";
    extra.push(...distractors(host, b.t.trim()).map((x) => lead + x));
    host = b.t;
  }
  const uniq = [...new Set(extra)].filter((x) => !tiles.includes(x));
  // The unchanged dictionary stem is a tempting wrong first block: çocuk|u instead of çocuğ|u.
  const stemTile = fitStem(t);
  const all = [...tiles, ...shuffle(uniq, r).slice(0, Math.max(2, 5 - tiles.length))];
  if (stemTile) all.push(blocks[0].t, stemTile);
  return { k: "build", step: t.step, target: t, blocks, tiles: shuffle(all, r) };
}

/** The dictionary stem, if the word changes its stem in this form. */
function fitStem(t: Target): string | null {
  const stem = t.segs[0].t;
  const base = t.base.replace(/m[ae]k$/, "");
  return base !== stem && base[0] === stem[0] && t.step !== "talk" ? base : null;
}

function toPick(t: Target, r: Rand): Exercise {
  const right = textOf(t.segs);
  const last = blocksOf(t.segs).at(-1)!;
  const head = right.slice(0, right.length - last.t.length);
  const harmony = t.segs.length > 1 ? distractors(head, last.t.trim()).map((x) => head + (last.t.startsWith(" ") ? " " : "") + x) : [];
  const pool = [...shuffle(t.wrong, r).slice(0, 2), ...shuffle(harmony, r)].filter((x) => x !== right);
  const options = shuffle([right, ...[...new Set(pool)].slice(0, 3)], r);
  return {
    k: "pick", step: t.step, cue: t.cue, before: t.before, after: t.after, options, answer: options.indexOf(right),
    why: t.rules.map((x) => x.text).slice(-2).join(" "), target: t,
  };
}

const PROPER = /^(Ayşe|Mehmet|İstanbul|Ankara|İzmir|Türk|Alman)/;
export const strip = (w: string) => w.replace(/[.,!?…]+$/, "");
const plain = (w: string, i: number) => (i === 0 && !PROPER.test(w) ? w[0].toLocaleLowerCase("tr") + w.slice(1) : w);

function toOrder(step: StepId, s: Sentence, r: Rand): Exercise {
  const words = s.tr.split(" ").map(strip).map(plain);
  let mixed = shuffle(words, r);
  if (mixed.join(" ") === words.join(" ")) mixed = [...words].reverse();
  return { k: "order", step, cue: s.de, words: mixed, answer: s.tr };
}

function toSpot(step: StepId, s: Sentence): Exercise | null {
  if (!s.bad) return null;
  const [i, wrong, why] = s.bad;
  const words = s.tr.split(" ");
  const tail = words[i].slice(strip(words[i]).length);
  const fix = strip(words[i]);
  words[i] = wrong + tail;
  return { k: "spot", step, cue: s.de, words, bad: i, fix, why };
}

const SIGNS = ["ev", "okul", "market"];
const WHO = ["ben", "sen", "o", "biz", "siz"] as const;

/**
 * A picture and the forms it could stand for. Skipping the German sentence ties the ending
 * straight to what it means. Null for steps without a picture that is clear on its own.
 */
export function makePicture(step: StepId, r: Rand = Math.random): Exercise | null {
  const of = (pic: Picture, forms: [string, string, string][], at: number): Exercise => {
    const options = shuffle(forms.map((f) => f[0]), r);
    return { k: "see", step, pic, options, answer: options.indexOf(forms[at][0]), why: forms[at][2], de: forms[at][1] };
  };
  const tea = (states: ("di" | "iyor" | "ecek" | "ir")[], ask = states) => {
    const all = {
      di: [verb("içmek", { tense: "di", p: 0 }).text, "ich habe getrunken", "Leeres Glas, schon vorbei: -ti."],
      iyor: [verb("içmek", { tense: "iyor", p: 0 }).text, "ich trinke gerade", "Das Glas wird gerade leer: -iyor."],
      ecek: [verb("içmek", { tense: "ecek", p: 0 }).text, "ich werde trinken", "Das volle Glas wartet noch: -ecek."],
      ir: [verb("içmek", { tense: "ir", p: 0 }).text, "ich trinke das jeden Tag", "Jeden Tag ein Glas: -er."],
    } as Record<string, [string, string, string]>;
    const s = pickOf(ask, r);
    return of({ art: "tea", state: s }, states.map((x) => all[x]), states.indexOf(s));
  };
  switch (step) {
    case "where":
    case "from": {
      const sign = pickOf(SIGNS, r);
      const x = PLACES.find((p) => p.text === sign)!;
      const end = (c: "loc" | "dat" | "abl") => noun(x, { case: c }).segs.at(-1)!.t;
      const forms: [string, string, string][] = [
        [noun(x, { case: "loc" }).text, x.wo, `Drinnen, ohne Weg: -${end("loc")}.`],
        [noun(x, { case: "dat" }).text, x.wohin, `Der Pfeil geht hinein: -${end("dat")}.`],
        [noun(x, { case: "abl" }).text, x.woher, `Der Pfeil kommt heraus: -${end("abl")}.`],
      ];
      const at = step === "where" ? 0 : Math.floor(r() * 3);
      return of({ art: "place", state: ["de", "e", "den"][at], sign: x.text }, forms, at);
    }
    case "now":
      return null;
    case "mine": {
      const thing = pickOf(["ev", "araba", "kedi", "telefon"] as const, r);
      const x = nounOf(thing);
      const all = [0, 1, 2, 3, 4] as const;
      const p = pickOf(all, r);
      const near = shuffle(all.filter((q) => q !== p), r).slice(0, 3);
      const forms = [p, ...near].map((q): [string, string, string] => [noun(x, { poss: q }).text, `${mein(q, x.g)} ${x.de}`, `Zu ${WHO[q]} gehört ${noun(x, { poss: q }).text}.`]);
      return of({ art: "people", state: WHO[p], thing }, forms, 0);
    }
    case "object": {
      const any = r() < 0.5;
      return of({ art: "tray", state: any ? "any" : "this" }, [["çay içiyorum", "ich trinke Tee", "Irgendein Tee: keine Endung."], ["çayı içiyorum", "ich trinke den Tee", "Der Finger zeigt auf genau einen: -ı."]], any ? 0 : 1);
    }
    case "past":
      return tea(["di", "iyor"]);
    case "future":
      return tea(["di", "iyor", "ecek"]);
    case "polite":
      return tea(["di", "iyor", "ecek", "ir"], ["ir", "ir", "iyor"]);
    case "want": {
      const states = ["want", "can", "cannot"];
      const at = Math.floor(r() * 3);
      return of({ art: "gate", state: states[at] }, [
        [verb("gelmek", { tense: "iste", p: 0 }).text, "ich will kommen", "Nur ein Wunsch: -mek istiyorum."],
        [verb("gelmek", { tense: "ebil", p: 0 }).text, "ich kann kommen", "Der Weg ist frei: -ebil."],
        [verb("gelmek", { tense: "ebil", p: 0, neg: true }).text, "ich kann nicht kommen", "Die Schranke ist zu: -eme."],
      ], at);
    }
    case "hearsay": {
      const s = pickOf(["seen", "trace", "told"], r);
      return of({ art: "shoes", state: s }, [["Ayşe geldi", "Ayşe ist gekommen, ich war dabei", "Selbst gesehen: -di."], ["Ayşe gelmiş", "Ayşe ist wohl gekommen", s === "trace" ? "Nur die Schuhe gesehen: -miş." : "Nur davon gehört: -miş."]], s === "seen" ? 0 : 1);
    }
    default:
      return null;
  }
}

export const makeTarget = (step: StepId, r: Rand = Math.random): Target => MAKE[step](r);

/** One exercise for a step. `kind` is a wish; steps that cannot offer it fall back to typing or picking.
 *  With `want`, words that put this rule to the test are preferred. */
export function makeExercise(step: StepId, kind: Kind, r: Rand = Math.random, want?: ErrId): Exercise {
  const s = stepOf(step)!;
  if (kind === "order") return toOrder(step, pickOf(s.sentences, r), r);
  if (kind === "spot") {
    const x = pickOf(s.sentences.filter((q) => q.bad), r);
    if (x) return toSpot(step, x)!;
    kind = "mean";
  }
  if (kind === "see") {
    const p = makePicture(step, r);
    if (p) return p;
    kind = "mean";
  }
  if (kind === "mean") {
    if (s.meanings?.length) {
      const m = pickOf(s.meanings, r);
      const options = shuffle(m.options, r);
      return { k: "mean", step, tr: m.tr, options, answer: options.indexOf(m.options[m.answer]), why: m.why };
    }
    kind = "pick";
  }
  const tries = want ? 40 : 12;
  for (let i = 0; i < tries; i++) {
    const t = makeTarget(step, r);
    if (want && i < tries - 12 && !traps(t).has(want)) continue;
    if (kind === "build") {
      const b = toBuild(t, r);
      if (b) return b;
    } else if (kind === "pick") {
      const p = toPick(t, r);
      if (p.k === "pick" && p.options.length >= 2) return p;
    } else return { k: "type", step, target: t };
  }
  return { k: "type", step, target: makeTarget(step, r) };
}

/** Text of the right answer, for the log and the feedback line. */
export function answerText(e: Exercise): string {
  switch (e.k) {
    case "type":
    case "build":
      return textOf(e.target.segs);
    case "pick":
    case "mean":
    case "see":
      return e.options[e.answer];
    case "order":
      return e.answer;
    case "spot":
      return e.fix;
  }
}

/** Easy to hard: recognise, build from blocks, then write from memory. */
export function ladder(step: StepId, count: number, level: number, r: Rand = Math.random): Exercise[] {
  const early: Kind[] = ["pick", "build", "see", "build", "order", "type", "spot", "mean", "type"];
  const late: Kind[] = ["type", "build", "spot", "type", "order", "type", "see", "type", "spot"];
  const plan = level < 0.5 ? early : late;
  const out: Exercise[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < count && i < count * 6; i++) {
    const e = makeExercise(step, plan[out.length % plan.length], r);
    const key = e.k + answerText(e) + ("target" in e && e.target ? e.target.before : "");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(e);
  }
  return out;
}

export const slipOf: Partial<Record<Kind, ErrId>> = { order: "order", mean: "meaning", spot: "suffix" };
export const ALL_STEPS = STEPS.map((s) => s.id);
