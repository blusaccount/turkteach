// What the moving pictures in the lessons show. Only data here, the drawings are in ui/scenes.
//
// How they are built, and why (sources in docs/visuals.md):
//  - One picture language for the whole app: a cat and a house for the cases, a glass of tea for
//    the tenses, the same five people for every person ending.
//  - Something moves only where the grammar itself means movement or change.
//  - The learner decides first, then the picture answers. A wrong ending plays its own meaning.
//  - Nothing in a picture is mere decoration.

import type { Role } from "../tr/morph";
import type { Blocks } from "./steps";

/** Pictures drawn as a scene. Their state is what they show. */
export type SceneArt = "place" | "people" | "tea" | "tray" | "ropes" | "gate" | "shoes" | "train";
/** Pictures about the sounds of one word. */
export type WordArt = "sky" | "mouth" | "shell" | "melt" | "bridge" | "spoken";
export type Art = SceneArt | WordArt;

export type Thing = "ev" | "araba" | "kedi" | "telefon";

export interface Option {
  key: string;
  label: string;
  role: Role;
  /** What a scene says when this option is tapped. */
  tr?: Blocks;
  de?: string;
}

export interface Mission {
  ask: string;
  /** Key of the right option. */
  want: string;
  /** Scenes: the picture shown before the answer. Without it, the options themselves move the picture. */
  show?: string;
  /** Sound pictures: the word it is about, and the vowel that follows it. */
  word?: string;
  add?: string;
  /** Said once it is solved. Scenes take it from the option if it is missing. */
  tr?: Blocks;
  de?: string;
  why?: string;
}

export interface Visual {
  art: Art;
  head: string;
  /** The picture before anything is tapped. */
  start?: string;
  thing?: Thing;
  options: Option[];
  missions: Mission[];
}

const o = (key: string, label: string, role: Role, tr?: Blocks, de?: string): Option => ({ key, label, role, tr, de });

const HIGH = (role: Role, before = "", after = ""): Option[] => ["i", "ı", "ü", "u"].map((v) => o(v, before + v + after, role));
const TEA = {
  di: o("di", "-tim", "tense", "iç|ti:tense|m:person", "ich habe getrunken"),
  iyor: o("iyor", "-iyorum", "tense", "iç|iyor:tense|um:person", "ich trinke gerade"),
  miyor: o("miyor", "-miyorum", "neg", "iç|mi:neg|yor:tense|um:person", "ich trinke nicht"),
  ecek: o("ecek", "-eceğim", "tense", "iç|eceğ:tense|im:person", "ich werde trinken"),
  ir: o("ir", "-erim", "tense", "iç|er:tense|im:person", "ich trinke das jeden Tag"),
};

export const VISUALS = {
  sky: {
    art: "sky", head: "Heller oder dunkler Vokal?",
    options: [o("e", "ler", "plural"), o("a", "lar", "plural")],
    missions: [
      { ask: "Schau auf den letzten Vokal: ler oder lar?", word: "göz", want: "e", tr: "göz|ler:plural", de: "Augen", why: "ö ist hell, also ler mit e." },
      { ask: "Und hier?", word: "çocuk", want: "a", tr: "çocuk|lar:plural", de: "Kinder", why: "u ist dunkel, also lar mit a." },
      { ask: "Nur der letzte Vokal zählt", word: "elma", want: "a", tr: "elma|lar:plural", de: "Äpfel", why: "Der letzte Vokal ist a, also lar." },
    ],
  },
  mouth: {
    art: "mouth", head: "Hell oder dunkel, rund oder breit?",
    options: HIGH("person", "", "m"),
    missions: [
      { ask: "Sprich das u: Wird dein Mund rund?", word: "yorgun", want: "u", tr: "yorgun|um:person", de: "ich bin müde", why: "u ist dunkel, der Mund ist rund: um." },
      { ask: "Und beim ü?", word: "üzgün", want: "ü", tr: "üzgün|üm:person", de: "ich bin traurig", why: "ü ist hell, der Mund ist rund: üm." },
      { ask: "Und beim ı?", word: "hazır", want: "ı", tr: "hazır|ım:person", de: "ich bin bereit", why: "ı ist dunkel, der Mund bleibt breit: ım." },
    ],
  },
  mouthObject: {
    art: "mouth", head: "Welches -i ist es?",
    options: HIGH("case"),
    missions: [
      { ask: "Ich sehe das Auge", word: "göz", want: "ü", tr: "göz|ü:case", de: "das Auge (wen oder was?)", why: "ö ist hell, der Mund ist rund, also ü." },
      { ask: "Ich nehme das Salz", word: "tuz", want: "u", tr: "tuz|u:case", de: "das Salz (wen oder was?)", why: "u ist dunkel, der Mund ist rund, also u." },
      { ask: "Ich sehe das Haus", word: "ev", want: "i", tr: "ev|i:case", de: "das Haus (wen oder was?)", why: "e ist hell, der Mund ist breit, also i." },
    ],
  },
  shell: {
    art: "shell", head: "Wann wird d zu t?",
    options: [o("d", "d", "case"), o("t", "t", "case")],
    missions: [
      { ask: "im Park: Steckt das k in einer Schale?", word: "park", want: "t", tr: "park|ta:case", de: "im Park", why: "Ja, k ist hart, also wird d zu t." },
      { ask: "auf dem Balkon: Und das n?", word: "balkon", want: "d", tr: "balkon|da:case", de: "auf dem Balkon", why: "Nein, n ist weich, also bleibt d." },
      { ask: "im Bus: Und das s?", word: "otobüs", want: "t", tr: "otobüs|te:case", de: "im Bus", why: "Ja, s ist hart, also wird d zu t." },
    ],
  },
  melt: {
    art: "melt", head: "Vor einem Vokal wird das Ende weich",
    options: [o("b", "b", "stem"), o("c", "c", "stem"), o("ğ", "ğ", "stem")],
    missions: [
      { ask: "Was wird aus p?", word: "dolap", add: "a", want: "b", tr: "dolab|a:case", de: "in den Schrank", why: "p wird zu b." },
      { ask: "Was wird aus k?", word: "mutfak", add: "a", want: "ğ", tr: "mutfağ|a:case", de: "in die Küche", why: "k wird zu ğ." },
      { ask: "Was wird aus ç?", word: "ağaç", add: "a", want: "c", tr: "ağac|a:case", de: "zum Baum", why: "ç wird zu c. Kurze Wörter wie park bleiben meist hart: parka." },
    ],
  },
  bridge: {
    art: "bridge", head: "Zwei Vokale brauchen eine Brücke",
    options: [o("y", "y", "buffer"), o("", "ohne", "stem")],
    missions: [
      { ask: "in den Garten: Fehlt etwas dazwischen?", word: "bahçe", add: "e", want: "y", tr: "bahçe|y:buffer|e:case", de: "in den Garten", why: "e trifft auf e, also kommt ein y dazwischen." },
      { ask: "in die Schule: Und hier?", word: "okul", add: "a", want: "", tr: "okul|a:case", de: "in die Schule", why: "okul endet auf l. Hier treffen keine zwei Vokale aufeinander." },
    ],
  },
  placeWhere: {
    art: "place", head: "Eine Endung sagt, wo", start: "ev",
    options: [o("ev", "ev", "stem", "ev", "das Haus"), o("de", "ev-de", "case", "ev|de:case", "im Haus, zu Hause")],
    missions: [{ ask: "Die Katze soll drinnen sein", want: "de" }],
  },
  place: {
    art: "place", head: "Hin, drin, weg", start: "ev",
    options: [o("de", "-de", "case", "ev|de:case", "im Haus"), o("e", "-e", "case", "ev|e:case", "ins Haus"), o("den", "-den", "case", "ev|den:case", "aus dem Haus")],
    missions: [{ ask: "Schick die Katze hinein", want: "e" }, { ask: "Jetzt soll sie heraus", want: "den" }, { ask: "Jetzt ist sie wieder drin", want: "de" }],
  },
  train: {
    art: "train", head: "Die Endung für „du“ sitzt im letzten Wagen", start: "start",
    options: [o("degil", "değil", "neg", "hazır değil:neg|sin:person", "du bist nicht bereit"), o("mi", "mı?", "ask", "hazır mı:ask|sın:person ?", "bist du bereit?")],
    missions: [{ ask: "„Du bist bereit.“ Mach das Gegenteil daraus", want: "degil" }, { ask: "Frag: Bist du bereit?", want: "mi" }],
  },
  peopleBe: {
    art: "people", head: "Wer ist müde?", start: "none",
    options: [o("ben", "um", "person", "yorgun|um:person", "ich bin müde"), o("sen", "sun", "person", "yorgun|sun:person", "du bist müde"), o("o", "ohne", "stem", "yorgun", "er/sie ist müde"), o("biz", "uz", "person", "yorgun|uz:person", "wir sind müde"), o("siz", "sunuz", "person", "yorgun|sunuz:person", "Sie sind müde, ihr seid müde")],
    missions: [{ ask: "du bist müde", want: "sen" }, { ask: "wir sind müde", want: "biz" }, { ask: "er ist müde", want: "o" }],
  },
  peopleMine: {
    art: "people", head: "Wem gehört das Haus?", start: "none", thing: "ev",
    options: [o("ben", "im", "poss", "ev|im:poss", "mein Haus"), o("sen", "in", "poss", "ev|in:poss", "dein Haus"), o("o", "i", "poss", "ev|i:poss", "sein/ihr Haus"), o("biz", "imiz", "poss", "ev|imiz:poss", "unser Haus"), o("siz", "iniz", "poss", "ev|iniz:poss", "Ihr Haus, euer Haus")],
    missions: [{ ask: "dein Haus", want: "sen" }, { ask: "unser Haus", want: "biz" }, { ask: "sein Haus", want: "o" }],
  },
  peoplePast: {
    art: "people", head: "Wer ist gekommen?", start: "none",
    options: [o("ben", "m", "person", "gel|di:tense|m:person", "ich bin gekommen"), o("sen", "n", "person", "gel|di:tense|n:person", "du bist gekommen"), o("o", "ohne", "stem", "gel|di:tense", "er/sie ist gekommen"), o("biz", "k", "person", "gel|di:tense|k:person", "wir sind gekommen"), o("siz", "niz", "person", "gel|di:tense|niz:person", "Sie sind gekommen, ihr seid gekommen")],
    missions: [{ ask: "ich bin gekommen", want: "ben" }, { ask: "wir sind gekommen", want: "biz" }, { ask: "sie ist gekommen", want: "o" }],
  },
  peopleLets: {
    art: "people", head: "Wer geht los?", start: "none",
    options: [o("ben", "gideyim", "mood", "gid|eyim:mood", "ich gehe mal"), o("biz", "gidelim", "mood", "gid|elim:mood", "lass uns gehen"), o("sen", "git", "stem", "git", "geh!"), o("siz", "gidin", "person", "gid|in:person", "gehen Sie! geht!")],
    missions: [{ ask: "Wir gehen zusammen los", want: "biz" }, { ask: "Ich gehe, bleib du ruhig sitzen", want: "ben" }, { ask: "Schick die beiden höflich los", want: "siz" }],
  },
  teaNow: {
    art: "tea", head: "Mitten im Schluck", start: "none",
    options: [TEA.iyor, TEA.miyor],
    missions: [{ ask: "Du trinkst gerade Tee", want: "iyor" }, { ask: "Jetzt trinkst du keinen", want: "miyor" }],
  },
  teaPast: {
    art: "tea", head: "Schon leer oder noch dabei?", start: "none",
    options: [TEA.iyor, TEA.di],
    missions: [{ ask: "Das Glas ist schon leer", want: "di" }, { ask: "Du trinkst noch", want: "iyor" }],
  },
  teaFuture: {
    art: "tea", head: "Das Glas wartet noch", start: "none",
    options: [TEA.di, TEA.iyor, TEA.ecek],
    missions: [{ ask: "Der Tee kommt erst morgen", want: "ecek" }, { ask: "Der Tee war gestern", want: "di" }],
  },
  teaAlways: {
    art: "tea", head: "Ein Glas oder jeden Tag eins?", start: "none",
    options: [TEA.di, TEA.iyor, TEA.ecek, TEA.ir],
    missions: [{ ask: "Du trinkst jeden Tag Tee", want: "ir" }, { ask: "Du trinkst genau jetzt", want: "iyor" }],
  },
  tray: {
    art: "tray", head: "Irgendeiner oder genau der?", start: "none",
    options: [o("any", "çay", "stem", "çay içiyorum", "ich trinke Tee"), o("this", "çay-ı", "case", "çay|ı:case içiyorum", "ich trinke den Tee")],
    missions: [{ ask: "Irgendein Tee, egal welcher", want: "any", why: "Keine Endung: Es ist kein bestimmter Tee." }, { ask: "Genau der da", want: "this", why: "Das -ı zeigt wie ein Finger auf genau diesen." }],
  },
  ropes: {
    art: "ropes", head: "Beide halten das Seil", start: "none",
    options: [o("none", "Ayşe ev", "stem", "Ayşe ev", "Ayşe, Haus: keine Verbindung"), o("one", "Ayşe'nin ev", "stem", "Ayşe|'nin:case ev", "nur Ayşe hält, das Haus nicht"), o("both", "Ayşe'nin evi", "stem", "Ayşe|'nin:case ev|i:poss", "Ayşes Haus")],
    missions: [{ ask: "Verbinde Ayşe mit dem Haus", want: "both" }],
  },
  gate: {
    art: "gate", head: "Wollen, können, nicht können", start: "none",
    options: [o("want", "gelmek istiyorum", "mood", "gel|mek:mood isti|yor:tense|um:person", "ich will kommen"), o("can", "gelebilirim", "mood", "gel|ebil:mood|ir:tense|im:person", "ich kann kommen"), o("cannot", "gelemem", "neg", "gel|e:mood|me:neg|m:person", "ich kann nicht kommen")],
    missions: [{ ask: "Der Weg ist frei", want: "can" }, { ask: "Die Schranke bleibt zu", want: "cannot" }, { ask: "Noch ist es nur ein Wunsch", want: "want" }],
  },
  shoes: {
    art: "shoes", head: "Selbst gesehen oder nicht?", start: "seen",
    options: [o("di", "geldi", "tense", "Ayşe gel|di:tense", "Ayşe ist gekommen, ich war dabei"), o("mis", "gelmiş", "tense", "Ayşe gel|miş:tense", "Ayşe ist wohl gekommen")],
    missions: [
      { ask: "Du siehst sie hereinkommen", show: "seen", want: "di", why: "Selbst gesehen, also -di." },
      { ask: "Du siehst nur ihre Schuhe", show: "trace", want: "mis", why: "Nur die Spur gesehen, also -miş." },
      { ask: "Jemand erzählt es dir", show: "told", want: "mis", why: "Nur gehört, also -miş." },
    ],
  },
  spoken: {
    art: "spoken", head: "Was steckt dahinter?",
    options: [o("geliyorum", "geliyorum", "stem"), o("gideceğim", "gideceğim", "stem"), o("ne yapıyorsun", "ne yapıyorsun", "stem")],
    missions: [
      { ask: "Sie schreibt dir:", word: "geliyom", want: "geliyorum", tr: "gel|iyor:tense|um:person", de: "ich komme" },
      { ask: "Sie schreibt dir:", word: "napıyosun", want: "ne yapıyorsun", tr: "ne yap|ıyor:tense|sun:person", de: "was machst du?" },
      { ask: "Sie schreibt dir:", word: "gidicem", want: "gideceğim", tr: "gid|eceğ:tense|im:person", de: "ich werde gehen" },
    ],
  },
} satisfies Record<string, Visual>;

export type VisualId = keyof typeof VISUALS;
export const visual = (id: VisualId): Visual => VISUALS[id];

/** A still picture used in exercises and in the feedback after a mistake. */
export interface Picture {
  art: SceneArt;
  state: string;
  /** Sign on the house. On the rope picture, "" leaves out the names. */
  sign?: string;
  thing?: Thing;
}

/** What each picture shows in words, for screen readers. */
export const ALT: Record<SceneArt, Record<string, string>> = {
  place: { ev: "Eine Katze neben einem Haus", e: "Eine Katze geht in das Haus", de: "Eine Katze ist im Haus", den: "Eine Katze kommt aus dem Haus" },
  people: { none: "Fünf Personen", ben: "Ich", sen: "Du", o: "Eine dritte Person", biz: "Ich und jemand neben mir", siz: "Du und jemand neben dir" },
  tea: { none: "Eine Person auf einer Zeitlinie", di: "Gestern: ein leeres Teeglas", iyor: "Jetzt: ein Teeglas wird leer", miyor: "Jetzt: ein volles Teeglas, durchgestrichen", ecek: "Morgen: ein volles Teeglas", ir: "Jeden Tag ein Teeglas" },
  tray: { none: "Drei Teegläser", any: "Ein Kreis um alle drei Teegläser", this: "Ein Finger zeigt auf ein Teeglas" },
  ropes: { none: "Ayşe und ein Haus ohne Verbindung", one: "Nur Ayşe hält ein Seil", both: "Ayşe und das Haus sind durch ein Seil verbunden" },
  gate: { none: "Eine Person vor einer Schranke", want: "Eine Person denkt an die andere Seite der Schranke", can: "Die Schranke ist offen, die Person ist drüben", cannot: "Die Person steht vor der geschlossenen Schranke" },
  shoes: { seen: "Ein Auge sieht Ayşe in der offenen Tür", trace: "Die Tür ist zu, davor stehen Schuhe", told: "Jemand spricht über Ayşe, die Tür ist zu" },
  train: { start: "Ein Zug: hazır, sın", degil: "Ein Zug: hazır, değil, sin", mi: "Ein Zug: hazır, mı, sın" },
};
