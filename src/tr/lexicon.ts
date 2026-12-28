// Words the exercises are built from, with enough German to phrase a natural cue.
// Everyday family vocabulary; nothing here needs a dictionary at the dinner table.

import type { Person, Stem } from "./morph";

export type Gender = "m" | "f" | "n";

export interface Noun extends Stem {
  de: string;
  g: Gender;
  pl: string;
}

const n = (text: string, de: string, g: Gender, pl: string, extra: Partial<Stem> = {}): Noun => ({ text, de, g, pl, ...extra });

export const NOUNS: Noun[] = [
  n("ev", "Haus", "n", "Häuser"),
  n("çocuk", "Kind", "n", "Kinder", { soft: true }),
  n("kitap", "Buch", "n", "Bücher", { soft: true }),
  n("araba", "Auto", "n", "Autos"),
  n("kapı", "Tür", "f", "Türen"),
  n("pencere", "Fenster", "n", "Fenster"),
  n("masa", "Tisch", "m", "Tische"),
  n("sandalye", "Stuhl", "m", "Stühle"),
  n("tabak", "Teller", "m", "Teller", { soft: true }),
  n("bardak", "Glas", "n", "Gläser", { soft: true }),
  n("kaşık", "Löffel", "m", "Löffel", { soft: true }),
  n("arkadaş", "Freund", "m", "Freunde"),
  n("kuzen", "Cousin", "m", "Cousins"),
  n("komşu", "Nachbar", "m", "Nachbarn"),
  n("misafir", "Gast", "m", "Gäste"),
  n("köpek", "Hund", "m", "Hunde", { soft: true }),
  n("kedi", "Katze", "f", "Katzen"),
  n("hediye", "Geschenk", "n", "Geschenke"),
  n("telefon", "Handy", "n", "Handys"),
  n("anahtar", "Schlüssel", "m", "Schlüssel"),
  n("fotoğraf", "Foto", "n", "Fotos"),
  n("çiçek", "Blume", "f", "Blumen", { soft: true }),
  n("yemek", "Essen", "n", "Gerichte", { soft: true }),
  n("zeytin", "Olive", "f", "Oliven"),
  n("elma", "Apfel", "m", "Äpfel"),
  n("yumurta", "Ei", "n", "Eier"),
  n("gün", "Tag", "m", "Tage"),
  n("göz", "Auge", "n", "Augen"),
  n("film", "Film", "m", "Filme"),
  n("şarkı", "Lied", "n", "Lieder"),
  n("mesaj", "Nachricht", "f", "Nachrichten"),
  n("ağaç", "Baum", "m", "Bäume", { soft: true }),
];

export const nounOf = (text: string): Noun => {
  const x = NOUNS.find((v) => v.text === text) ?? MORE[text];
  if (!x) throw new Error("unknown noun " + text);
  return x;
};

/** Words that only appear in set sentences. */
const MORE: Record<string, Noun> = {
  çay: n("çay", "Tee", "m", "Tees"),
  kahve: n("kahve", "Kaffee", "m", "Kaffees"),
  ekmek: n("ekmek", "Brot", "n", "Brote", { soft: true }),
  tuz: n("tuz", "Salz", "n", "Salze"),
  su: n("su", "Wasser", "n", "Wasser", { ystem: true }),
  çorba: n("çorba", "Suppe", "f", "Suppen"),
  anne: n("anne", "Mutter", "f", "Mütter"),
  baba: n("baba", "Vater", "m", "Väter"),
  aile: n("aile", "Familie", "f", "Familien"),
  abla: n("abla", "große Schwester", "f", "große Schwestern"),
  dede: n("dede", "Opa", "m", "Opas"),
  teyze: n("teyze", "Tante", "f", "Tanten"),
  isim: n("isim", "Name", "m", "Namen", { drop: "ism" }),
  oğul: n("oğul", "Sohn", "m", "Söhne", { drop: "oğl" }),
  oda: n("oda", "Zimmer", "n", "Zimmer"),
};

export const DER: Record<Gender, string> = { m: "der", f: "die", n: "das" };
export const DEN: Record<Gender, string> = { m: "den", f: "die", n: "das" };
export const EINEN: Record<Gender, string> = { m: "einen", f: "eine", n: "ein" };
const MEIN: Record<Gender, string> = { m: "", f: "e", n: "" };
const MY = ["mein", "dein", "sein", "unser", "Ihr", "ihr"];
/** mein Haus, deine Katze, unser Auto */
export const mein = (p: Person, g: Gender) => (p === 2 ? `sein${MEIN[g]}/ihr${MEIN[g]}` : MY[p] + MEIN[g]);

export interface Place extends Stem {
  wo: string;
  wohin: string;
  woher: string;
}

const pl = (text: string, wo: string, wohin: string, woher: string, extra: Partial<Stem> = {}): Place => ({ text, wo, wohin, woher, ...extra });

export const PLACES: Place[] = [
  pl("ev", "zu Hause", "nach Hause", "von zu Hause"),
  pl("mutfak", "in der Küche", "in die Küche", "aus der Küche", { soft: true }),
  pl("okul", "in der Schule", "in die Schule", "aus der Schule"),
  pl("bahçe", "im Garten", "in den Garten", "aus dem Garten"),
  pl("balkon", "auf dem Balkon", "auf den Balkon", "vom Balkon"),
  pl("salon", "im Wohnzimmer", "ins Wohnzimmer", "aus dem Wohnzimmer"),
  pl("market", "im Supermarkt", "in den Supermarkt", "aus dem Supermarkt"),
  pl("park", "im Park", "in den Park", "aus dem Park"),
  pl("iş", "bei der Arbeit", "zur Arbeit", "von der Arbeit"),
  pl("köy", "im Dorf", "ins Dorf", "aus dem Dorf"),
  pl("deniz", "am Meer", "ans Meer", "vom Meer"),
  pl("sokak", "auf der Straße", "auf die Straße", "von der Straße", { soft: true }),
  pl("restoran", "im Restaurant", "ins Restaurant", "aus dem Restaurant"),
  pl("otobüs", "im Bus", "in den Bus", "aus dem Bus"),
  pl("İstanbul", "in Istanbul", "nach Istanbul", "aus Istanbul", { proper: true }),
  pl("Ankara", "in Ankara", "nach Ankara", "aus Ankara", { proper: true }),
  pl("İzmir", "in Izmir", "nach Izmir", "aus Izmir", { proper: true }),
  pl("Almanya", "in Deutschland", "nach Deutschland", "aus Deutschland", { proper: true }),
  pl("Türkiye", "in der Türkei", "in die Türkei", "aus der Türkei", { proper: true }),
];

export interface Adj extends Stem {
  de: string;
  /** German plural where it differs: "Wir sind Studierende". */
  dePl?: string;
  /** With "kein", for nouns: "kein/e Student/in", "keine Studierenden". */
  not?: [one: string, more: string];
}
const a = (text: string, de: string, dePl?: string, not?: Adj["not"]): Adj => ({ text, de, dePl, not });

/** Things a person can be. */
export const ADJS: Adj[] = [
  a("yorgun", "müde"),
  a("mutlu", "glücklich"),
  a("aç", "hungrig"),
  a("tok", "satt"),
  a("hazır", "bereit"),
  a("hasta", "krank"),
  a("sakin", "ruhig"),
  a("memnun", "zufrieden"),
  a("meşgul", "beschäftigt"),
  a("üzgün", "traurig"),
  a("heyecanlı", "aufgeregt"),
  a("öğrenci", "Student/in", "Studierende", ["kein/e Student/in", "keine Studierenden"]),
  a("evli", "verheiratet"),
  a("Alman", "Deutsche/r", "Deutsche", ["kein/e Deutsche/r", "keine Deutschen"]),
];

export const FOLKS: { tr: string; stem: Stem; de: string }[] = [
  { tr: "annem", stem: { text: "annem" }, de: "meine Mutter" },
  { tr: "babam", stem: { text: "babam" }, de: "mein Vater" },
  { tr: "Ayşe", stem: { text: "Ayşe", proper: true }, de: "Ayşe" },
  { tr: "Mehmet", stem: { text: "Mehmet", proper: true }, de: "Mehmet" },
  { tr: "teyzem", stem: { text: "teyzem" }, de: "meine Tante" },
  { tr: "çocuklar", stem: { text: "çocuklar" }, de: "die Kinder" },
  { tr: "dedem", stem: { text: "dedem" }, de: "mein Opa" },
  { tr: "ablam", stem: { text: "ablam" }, de: "meine große Schwester" },
];

/** Names the engine can inflect safely: Turkish spelling, one word. */
export const usableName = (n: string) => /^[A-ZÇĞİÖŞÜ][a-zçğıöşü]{1,14}$/.test(n) && !/[qwx]/i.test(n) && /[aeıioöuü]/i.test(n);

/** Put the learner's own people into the exercises instead of Ayşe and Mehmet. */
export function setPeople(names: string[]) {
  const use = [...new Set(names.filter(usableName))];
  ["Ayşe", "Mehmet"].forEach((standard, i) => {
    const n = use[i] ?? (use.includes(standard) ? "Zeynep" : standard);
    FOLKS[2 + i] = { tr: n, stem: { text: n, proper: true }, de: n };
  });
}

export type Gov = "acc" | "dat" | "abl";

export interface Verb {
  inf: string;
  de: string;
  /** ich, du, er/sie, wir (= Sie = sie) */
  pres: [string, string, string, string];
  part: string;
  aux: "haben" | "sein";
  imp: string;
  /** Separable prefix or fixed part placed at the end: "auf", "Hilfe". */
  tail?: string;
  /** Case the verb asks for. */
  gov?: Gov;
  /** Everyday object that makes the sentence sound natural: Turkish, German, German negated. */
  with?: [tr: string, de: string, not: string];
}

const v = (inf: string, de: string, pres: Verb["pres"], part: string, aux: Verb["aux"], imp: string, extra: Partial<Verb> = {}): Verb => ({
  inf, de, pres, part, aux, imp, ...extra,
});

export const VERBS: Verb[] = [
  v("gelmek", "kommen", ["komme", "kommst", "kommt", "kommen"], "gekommen", "sein", "komm", { gov: "dat" }),
  v("gitmek", "gehen", ["gehe", "gehst", "geht", "gehen"], "gegangen", "sein", "geh", { gov: "dat" }),
  v("yemek", "essen", ["esse", "isst", "isst", "essen"], "gegessen", "haben", "iss", { gov: "acc", with: ["yemek", "", "nicht"] }),
  v("içmek", "trinken", ["trinke", "trinkst", "trinkt", "trinken"], "getrunken", "haben", "trink", { gov: "acc", with: ["çay", "Tee", "keinen Tee"] }),
  v("yapmak", "machen", ["mache", "machst", "macht", "machen"], "gemacht", "haben", "mach", { gov: "acc" }),
  v("almak", "nehmen", ["nehme", "nimmst", "nimmt", "nehmen"], "genommen", "haben", "nimm", { gov: "acc", with: ["bir şey", "etwas", "nichts"] }),
  v("vermek", "geben", ["gebe", "gibst", "gibt", "geben"], "gegeben", "haben", "gib", { gov: "acc" }),
  v("görmek", "sehen", ["sehe", "siehst", "sieht", "sehen"], "gesehen", "haben", "sieh", { gov: "acc" }),
  v("sevmek", "lieben", ["liebe", "liebst", "liebt", "lieben"], "geliebt", "haben", "liebe", { gov: "acc" }),
  v("beklemek", "warten", ["warte", "wartest", "wartet", "warten"], "gewartet", "haben", "warte", { gov: "acc" }),
  v("okumak", "lesen", ["lese", "liest", "liest", "lesen"], "gelesen", "haben", "lies", { gov: "acc", with: ["kitap", "ein Buch", "kein Buch"] }),
  v("yazmak", "schreiben", ["schreibe", "schreibst", "schreibt", "schreiben"], "geschrieben", "haben", "schreib", { gov: "acc", with: ["mesaj", "eine Nachricht", "keine Nachricht"] }),
  v("anlamak", "verstehen", ["verstehe", "verstehst", "versteht", "verstehen"], "verstanden", "haben", "versteh", { gov: "acc" }),
  v("konuşmak", "sprechen", ["spreche", "sprichst", "spricht", "sprechen"], "gesprochen", "haben", "sprich", { with: ["Türkçe", "Türkisch", "kein Türkisch"] }),
  v("oturmak", "sitzen", ["sitze", "sitzt", "sitzt", "sitzen"], "gesessen", "haben", "sitz"),
  v("çalışmak", "arbeiten", ["arbeite", "arbeitest", "arbeitet", "arbeiten"], "gearbeitet", "haben", "arbeite"),
  v("uyumak", "schlafen", ["schlafe", "schläfst", "schläft", "schlafen"], "geschlafen", "haben", "schlaf"),
  v("öğrenmek", "lernen", ["lerne", "lernst", "lernt", "lernen"], "gelernt", "haben", "lern", { gov: "acc", with: ["Türkçe", "Türkisch", "kein Türkisch"] }),
  v("pişirmek", "kochen", ["koche", "kochst", "kocht", "kochen"], "gekocht", "haben", "koch", { gov: "acc", with: ["yemek", "", "nicht"] }),
  v("sormak", "fragen", ["frage", "fragst", "fragt", "fragen"], "gefragt", "haben", "frag", { gov: "dat", with: ["bir şey", "etwas", "nichts"] }),
  v("oynamak", "spielen", ["spiele", "spielst", "spielt", "spielen"], "gespielt", "haben", "spiel"),
  v("gülmek", "lachen", ["lache", "lachst", "lacht", "lachen"], "gelacht", "haben", "lach", { gov: "dat" }),
  v("yardım etmek", "helfen", ["helfe", "hilfst", "hilft", "helfen"], "geholfen", "haben", "hilf", { gov: "dat" }),
  v("başlamak", "anfangen", ["fange", "fängst", "fängt", "fangen"], "angefangen", "haben", "fang", { tail: "an", gov: "dat" }),
];

export const verbOf = (inf: string): Verb => {
  const x = VERBS.find((q) => q.inf === inf);
  if (!x) throw new Error("unknown verb " + inf);
  return x;
};

export const SUBJ = ["ich", "du", "er/sie", "wir", "Sie", "sie alle"] as const;
const slot = (p: Person) => (p < 3 ? p : 3) as 0 | 1 | 2 | 3;
const HABEN = ["habe", "hast", "hat", "haben"];
const SEIN = ["bin", "bist", "ist", "sind"];
const WERDEN = ["werde", "wirst", "wird", "werden"];
const WOLLEN = ["will", "willst", "will", "wollen"];
const KOENNEN = ["kann", "kannst", "kann", "können"];
export const bin = (p: Person) => SEIN[slot(p)];

const join = (...x: (string | undefined | false)[]) => x.filter(Boolean).join(" ");

/** "gerade" tells -iyor from the -er of habits. Left out where German would not say it. */
const now = (x: Verb, neg = false) => x.inf !== "anlamak" && !(neg && ["gelmek", "gitmek"].includes(x.inf)) && "gerade";

/** German cue for a Turkish verb form, with its everyday object. */
export function germanVerb(x: Verb, tense: string, p: Person, neg = false): string {
  const s = SUBJ[p];
  const i = slot(p);
  const mid = neg ? x.with?.[2] ?? "nicht" : x.with?.[1];
  switch (tense) {
    case "di":
      return join(s, (x.aux === "sein" ? SEIN : HABEN)[i], mid, x.part);
    case "ecek":
      return join(s, WERDEN[i], mid, x.de);
    case "ebil":
      return join(s, KOENNEN[i], mid, x.de);
    case "iste":
      return join(s, WOLLEN[i], mid, x.de);
    case "mis":
      return join(s, (x.aux === "sein" ? SEIN : HABEN)[i], "wohl", mid, x.part);
    default:
      return join(s, x.pres[i], now(x, neg), mid, x.tail);
  }
}

/** Question word order: "Trinkst du Tee?" */
export function germanAsk(x: Verb, tense: string, p: Person): string {
  const s = SUBJ[p];
  const i = slot(p);
  const mid = x.with?.[1];
  const up = (t: string) => t[0].toUpperCase() + t.slice(1) + "?";
  switch (tense) {
    case "di":
      return up(join((x.aux === "sein" ? SEIN : HABEN)[i], s, mid, x.part));
    case "ecek":
      return up(join(WERDEN[i], s, mid, x.de));
    case "ebil":
      return up(join(KOENNEN[i], s, mid, x.de));
    default:
      return up(join(x.pres[i], s, now(x), mid, x.tail));
  }
}

/** mit + "meine große Schwester" → "meiner großen Schwester" */
export const dative = (de: string) =>
  de.replace(/^meine große /, "meiner großen ").replace(/^meine /, "meiner ").replace(/^mein /, "meinem ");

/** "das Haus" + "meine Mutter" → "das Haus meiner Mutter", "Ayşe" → "Ayşes Haus" */
export function owned(thing: Noun, owner: string): string {
  if (/^meine /.test(owner)) return `${DER[thing.g]} ${thing.de} ${dative(owner)}`;
  if (/^mein /.test(owner)) return `${DER[thing.g]} ${thing.de} ${owner.replace(/^mein /, "meines ")}s`;
  return /[sßxzç]$/.test(owner) ? `${DER[thing.g]} ${thing.de} von ${owner}` : `${owner}s ${thing.de}`;
}
