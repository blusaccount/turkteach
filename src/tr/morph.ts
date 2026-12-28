// Turkish word builder. Every form is built from labelled pieces (stem, plural, possessive, case …),
// so the UI can colour each suffix and the exercises can explain which rule shaped it.
//
// Suffix templates use the usual archiphonemes:
//   A  → a/e          (two-way harmony)
//   I  → ı/i/u/ü      (four-way harmony)
//   D  → d/t          (hardens after f s t k ç ş h p)
//   (y) (n) (s)       buffer, only after a vowel
//   (I)               linking vowel, only after a consonant

export type Role = "stem" | "plural" | "poss" | "case" | "neg" | "tense" | "mood" | "person" | "ask" | "buffer";

export interface Seg {
  t: string;
  role: Role;
}

export interface Rule {
  id: RuleId;
  text: string;
}

export type RuleId = "harm2" | "harm4" | "hard" | "soft" | "buffer" | "link" | "drop" | "apostrophe" | "pronominal";

export const VOWELS = "aeıioöuü";
const FRONT = "eiöü";
export const HARD = "fstkçşhp";

export const lower = (s: string) => s.toLocaleLowerCase("tr");
export const upperFirst = (s: string) => (s ? s[0].toLocaleUpperCase("tr") + s.slice(1) : s);
export const isVowel = (c: string | undefined) => !!c && VOWELS.includes(lower(c));
const lastVowelOf = (s: string) => [...lower(s)].reverse().find((c) => VOWELS.includes(c)) ?? "e";
export const lowVowel = (v: string) => (FRONT.includes(v) ? "e" : "a");
export const highVowel = (v: string) =>
  (({ a: "ı", ı: "ı", e: "i", i: "i", o: "u", u: "u", ö: "ü", ü: "ü" }) as Record<string, string>)[v];

const SOFT: Record<string, string> = { p: "b", ç: "c", t: "d", k: "ğ" };

export interface Stem {
  text: string;
  /** Final p/ç/t/k softens before a vowel: kitap → kitabı. */
  soft?: boolean;
  /** Stem used before vowels when a vowel drops out: isim → ism(i). */
  drop?: string;
  /** Loanword that takes front suffixes although its last vowel is back: saat → saatler. */
  front?: boolean;
  /** Takes y instead of n/s in the possessive and genitive: su → suyu, suyun. */
  ystem?: boolean;
  /** Names take an apostrophe before case endings. */
  proper?: boolean;
}

export class Word {
  segs: Seg[];
  rules: Rule[] = [];
  private softNext: boolean;
  private dropTo?: string;
  private front: boolean;
  private apostrophe: boolean;

  constructor(stem: Stem) {
    this.segs = [{ t: stem.text, role: "stem" }];
    this.softNext = !!stem.soft;
    this.dropTo = stem.drop;
    this.front = !!stem.front;
    this.apostrophe = !!stem.proper;
  }

  get text() {
    return this.segs.map((s) => s.t).join("");
  }

  private note(id: RuleId, text: string) {
    if (!this.rules.some((r) => r.id === id && r.text === text)) this.rules.push({ id, text });
  }

  private harmonyVowel(built: string): string {
    if (this.front && ![...built].some((c) => VOWELS.includes(c))) return "e";
    return lastVowelOf(this.text.replace(/'/g, "") + built);
  }

  /** Attach one suffix. `soften` says whether this suffix's own final k softens before a vowel. */
  add(role: Role, template: string, opts: { soften?: boolean } = {}): this {
    const endsInVowel = isVowel(this.text.at(-1));
    const tokens = template.match(/\([a-zI]\)|./gu) ?? [];
    let out = "";
    let buffer = "";
    let harmony: { id: "harm2" | "harm4"; from: string } | null = null;
    let hard = "";
    for (const tk of tokens) {
      if (tk === "(I)") {
        if (!endsInVowel) {
          const v = this.harmonyVowel(out);
          out += highVowel(v);
          harmony ??= { id: "harm4", from: v };
        } else this.note("link", "Endet das Wort auf einen Vokal, fällt der Vokal der Endung weg.");
      } else if (tk.length === 3) {
        if (endsInVowel) {
          buffer = tk[1];
          this.note("buffer", `Zwei Vokale treffen aufeinander, also kommt ein ${buffer} dazwischen.`);
        }
      } else if (tk === "A") {
        const v = this.harmonyVowel(out);
        out += lowVowel(v);
        harmony ??= { id: "harm2", from: v };
      } else if (tk === "I") {
        const v = this.harmonyVowel(out);
        out += highVowel(v);
        harmony ??= { id: "harm4", from: v };
      } else if (tk === "D") {
        const prev = lower((this.text + out).at(-1) ?? "");
        if (HARD.includes(prev)) hard = prev;
        out += hard ? "t" : "d";
      } else out += tk;
    }
    if (harmony) this.note(harmony.id, `Letzter Vokal ${harmony.from}, also -${out}.`);
    if (hard) this.note("hard", `Nach hartem ${hard} wird d zu t.`);
    const first = (buffer + out)[0];
    if (isVowel(first)) {
      if (this.dropTo) {
        this.note("drop", `Vor einem Vokal fällt ein Laut weg: ${this.segs[0].t} → ${this.dropTo}-.`);
        this.segs[0] = { t: this.dropTo, role: "stem" };
      } else if (this.softNext) this.softenLast();
    }
    if (this.apostrophe && role !== "plural") {
      this.note("apostrophe", "Namen bekommen vor der Endung einen Apostroph.");
      out = buffer ? out : "'" + out;
      if (buffer) buffer = "'" + buffer;
      this.apostrophe = false;
    }
    this.dropTo = undefined;
    this.front = false;
    this.softNext = !!opts.soften;
    if (buffer) this.segs.push({ t: buffer, role: "buffer" });
    if (out) this.segs.push({ t: out, role });
    return this;
  }

  private softenLast() {
    const last = this.segs[this.segs.length - 1];
    const c = lower(last.t.at(-1) ?? "");
    let to = SOFT[c];
    if (!to) return;
    if (c === "k" && lower(last.t.at(-2) ?? "") === "n") to = "g";
    last.t = last.t.slice(0, -1) + to;
    this.note("soft", `Vor einem Vokal wird ${c} zu ${to}.`);
  }

  /** Attach fixed text without any rule (irregular pieces). */
  raw(role: Role, t: string): this {
    this.segs.push({ t, role });
    this.softNext = false;
    return this;
  }
}

// ---------------------------------------------------------------- nouns

export type Case = "nom" | "acc" | "dat" | "loc" | "abl" | "gen" | "ins";
export type Person = 0 | 1 | 2 | 3 | 4 | 5; // ben sen o biz siz onlar

export const PRONOUNS = ["ben", "sen", "o", "biz", "siz", "onlar"] as const;

const POSS = ["(I)m", "(I)n", "(s)I", "(I)mIz", "(I)nIz", "lArI"];

export interface NounForm {
  plural?: boolean;
  poss?: Person;
  case?: Case;
}

export function noun(stem: Stem, f: NounForm): Word {
  const w = new Word(stem);
  if (f.plural) w.add("plural", "lAr");
  if (f.poss !== undefined) {
    let t = POSS[f.poss];
    if (f.poss === 5 && f.plural) t = "I"; // evler + leri → evleri
    if (stem.ystem && !f.plural) t = ["(y)Im", "(y)In", "(y)I", "(y)ImIz", "(y)InIz", "lArI"][f.poss];
    w.add("poss", t);
  }
  const third = f.poss === 2 || f.poss === 5;
  switch (f.case) {
    case "acc":
      return third ? pron(w).add("case", "I") : w.add("case", "(y)I");
    case "dat":
      return third ? pron(w).add("case", "A") : w.add("case", "(y)A");
    case "loc":
      return (third ? pron(w) : w).add("case", "DA");
    case "abl":
      return (third ? pron(w) : w).add("case", "DAn");
    case "gen":
      return w.add("case", stem.ystem && f.poss === undefined && !f.plural ? "(y)In" : "(n)In");
    case "ins":
      return w.add("case", "(y)lA");
    default:
      return w;
  }
}

function pron(w: Word): Word {
  w.rules.push({ id: "pronominal", text: "Nach „sein/ihr“ kommt vor der nächsten Endung ein n." });
  return w.raw("buffer", "n");
}

// ---------------------------------------------------------------- "to be"

const Z_PERSON = ["(y)Im", "sIn", "", "(y)Iz", "sInIz", "lAr"];
const K_PERSON = ["m", "n", "", "k", "nIz", "lAr"];

function person(w: Word, p: Person, set = Z_PERSON): Word {
  return set[p] ? w.add("person", set[p]) : w;
}

/** yorgunum, öğrenciyim, hazırsın */
export function be(stem: Stem, p: Person): Word {
  return person(new Word(stem), p);
}

/** yorgundum, hastaydım */
export function was(stem: Stem, p: Person): Word {
  return person(new Word(stem).add("tense", "(y)DI"), p, K_PERSON);
}

export const notBe = (p: Person): Word => be({ text: "değil" }, p);

/** The question word that follows `host`: mı, misin, muyuz … */
export function ask(host: string, p: Person, set: "z" | "bare" = "z"): Word {
  const w = new Word({ text: "" });
  const v = highVowel(lastVowelOf(host));
  w.segs = [{ t: "m" + v, role: "ask" }];
  w.rules.push({ id: "harm4", text: `Auch mı richtet sich nach dem letzten Vokal davor: ${lastVowelOf(host)} → ${v}.` });
  return set === "z" && p !== 5 ? person(w, p) : w;
}

// ---------------------------------------------------------------- verbs

export type Tense =
  | "iyor"
  | "di"
  | "ecek"
  | "ir"
  | "mis"
  | "ebil"
  | "eyim"
  | "in"
  | "iste";

/** Verbs whose one-syllable stem takes -Ir instead of -Ar in the aorist. */
const IR_VERBS = new Set(["al", "bil", "bul", "dur", "gel", "gör", "kal", "ol", "öl", "san", "var", "ver", "vur"]);
const SOFT_T = new Set(["git", "et", "tat", "güt"]);

export function verbStem(inf: string): { pre: string; stem: string } {
  const i = inf.lastIndexOf(" ");
  return { pre: i >= 0 ? inf.slice(0, i + 1) : "", stem: inf.slice(i + 1).replace(/m[ae]k$/, "") };
}

const syllables = (s: string) => [...s].filter((c) => VOWELS.includes(c)).length;

export interface VerbForm {
  tense: Tense;
  p: Person;
  neg?: boolean;
}

/** Conjugate a verb. The question particle is added separately with `ask`. */
export function verb(inf: string, f: VerbForm): Word {
  const { pre, stem } = verbStem(inf);
  const w = new Word({ text: stem, soft: SOFT_T.has(stem) });
  const eat = stem === "ye" || stem === "de"; // yemek, demek narrow their vowel
  const narrow = () => {
    w.segs[0] = { t: stem[0] + "i", role: "stem" };
  };

  switch (f.tense) {
    case "iyor": {
      if (f.neg) {
        w.add("neg", "mI").raw("tense", "yor");
      } else if (eat) {
        narrow();
        w.raw("tense", "yor");
      } else if (/[ae]$/.test(stem)) {
        const cut = stem.slice(0, -1);
        const v = highVowel(lastVowelOf(cut));
        w.segs[0] = { t: cut, role: "stem" };
        w.rules.push({ id: "harm4", text: `Vor -yor wird ${stem.at(-1)} schmal: ${stem} → ${cut}${v}yor.` });
        w.raw("tense", v + "yor");
      } else w.add("tense", isVowel(stem.at(-1)) ? "yor" : "Iyor");
      person(w, f.p);
      break;
    }
    case "di":
      if (f.neg) w.add("neg", "mA");
      person(w.add("tense", "DI"), f.p, K_PERSON);
      break;
    case "mis":
      if (f.neg) w.add("neg", "mA");
      person(w.add("tense", "mIş"), f.p);
      break;
    case "ecek":
      if (f.neg) w.add("neg", "mA");
      else if (eat) narrow();
      person(w.add("tense", "(y)AcAk", { soften: true }), f.p);
      break;
    case "ir":
      if (f.neg) {
        w.add("neg", "mA");
        if (f.p === 0) w.add("person", "m");
        else if (f.p === 3) w.add("person", "(y)Iz");
        else person(w.add("tense", "z"), f.p);
      } else {
        if (isVowel(stem.at(-1))) w.add("tense", "r");
        else w.add("tense", syllables(stem) > 1 || IR_VERBS.has(stem) ? "Ir" : "Ar");
        person(w, f.p);
      }
      break;
    case "ebil":
      if (eat) narrow();
      if (f.neg) {
        w.add("mood", "(y)A").add("neg", "mA");
        if (f.p === 0) w.add("person", "m");
        else if (f.p === 3) w.add("person", "(y)Iz");
        else person(w.add("tense", "z"), f.p);
      } else person(w.add("mood", "(y)Abil").raw("tense", "ir"), f.p);
      break;
    case "eyim":
      if (f.neg) w.add("neg", "mA");
      else if (eat) narrow();
      w.add("mood", f.p === 3 ? "(y)AlIm" : "(y)AyIm");
      break;
    case "in":
      if (f.neg) w.add("neg", "mA");
      else if (eat && f.p === 4 && stem === "ye") narrow();
      if (f.p === 4) w.add("person", "(y)In");
      break;
    case "iste": {
      const inner = new Word({ text: "iste" });
      const present = verb("istemek", { tense: "iyor", p: f.p, neg: f.neg });
      inner.segs = [
        { t: pre + stem, role: "stem" },
        { t: "m" + lowVowel(lastVowelOf(stem)) + "k", role: "mood" },
        { t: " ", role: "stem" },
        ...present.segs,
      ];
      inner.rules = present.rules;
      return inner;
    }
  }
  if (pre) w.segs[0] = { t: pre + w.segs[0].t, role: "stem" };
  return w;
}

/** Person used after the question particle: past keeps it on the verb, others move it to mı. */
export function verbQuestion(inf: string, tense: Exclude<Tense, "iste">, p: Person, neg = false): Seg[] {
  if (tense === "di" || tense === "eyim") {
    const v = verb(inf, { tense, p, neg });
    return [...v.segs, { t: " ", role: "stem" }, ...ask(v.text, p, "bare").segs];
  }
  if (p === 5) {
    const v = verb(inf, { tense, p, neg });
    return [...v.segs, { t: " ", role: "stem" }, ...ask(v.text, p, "bare").segs];
  }
  const v = verb(inf, { tense, p: 2, neg });
  return [...v.segs, { t: " ", role: "stem" }, ...ask(v.text, p).segs];
}

export const textOf = (segs: Seg[]) => segs.map((s) => s.t).join("");
