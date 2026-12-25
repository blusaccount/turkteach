// The sixteen grammar steps, each one a dish on the table. The order follows how often a form
// is needed at a family table and how hard it is for German speakers.

import type { Role } from "../tr/morph";
import type { VisualId } from "./visuals";

export type StepId =
  | "plural" | "be" | "not" | "where"
  | "from" | "now" | "mine" | "object"
  | "of" | "past" | "want" | "future"
  | "polite" | "lets" | "hearsay" | "talk";

/** A word split into labelled blocks: "ev|ler:plural|de:case". Unlabelled first part = stem. */
export type Blocks = string;

export type LessonCard =
  | { t: "look"; head: string; rows: [Blocks, string][] }
  | { t: "quiz"; head: string; word: string; options: string[]; answer: number; why: string; /** Colour of the ending, if it is not the one of the step. */ role?: Role }
  | { t: "rule"; head: string; visual: "two" | "four" | "hard" | "soft" | "buffer" | "trio" | "persons" | "none"; text: string; rows?: [Blocks, string][] }
  | { t: "trap"; head: string; wrong: string; right: Blocks; text: string }
  | { t: "see"; vis: VisualId }
  | { t: "tip"; text: string; tr: string; de: string };

export interface Sentence {
  tr: string;
  de: string;
  /** Index of the word that is swapped for a typical mistake, the mistake, and the reason. */
  bad?: [index: number, wrong: string, why: string];
}

export interface Meaning {
  tr: string;
  options: string[];
  answer: number;
  why: string;
}

export interface Step {
  id: StepId;
  course: 0 | 1 | 2 | 3;
  dish: string;
  title: string;
  /** Short suffix label shown on the plate. */
  tag: string;
  role: Role;
  /** "Du kannst jetzt …" */
  can: string;
  cards: LessonCard[];
  sentences: Sentence[];
  meanings?: Meaning[];
}

export const COURSES = ["Frühstück", "Vorspeisen", "Hauptgang", "Nachtisch"];

export const STEPS: Step[] = [
  {
    id: "plural", course: 0, dish: "Simit", title: "Mehrzahl", tag: "-ler", role: "plural",
    can: "von mehreren Dingen und Menschen sprechen",
    cards: [
      { t: "look", head: "Ein Baustein macht mehrere", rows: [["ev|ler:plural", "Häuser"], ["kedi|ler:plural", "Katzen"], ["çocuk|lar:plural", "Kinder"], ["araba|lar:plural", "Autos"]] },
      { t: "see", vis: "sky" },
      { t: "rule", head: "Der letzte Vokal entscheidet", visual: "two", text: "Hell bleibt hell, dunkel bleibt dunkel. Diese Regel steckt in fast jeder Endung." },
      { t: "trap", head: "Nach Zahlen: Einzahl", wrong: "üç evler", right: "üç ev", text: "Die Zahl sagt schon, dass es mehrere sind." },
      { t: "tip", text: "Für die ganze Runde:", tr: "İyi akşamlar!", de: "Guten Abend!" },
    ],
    sentences: [
      { tr: "Çocuklar bahçede oynuyor.", de: "Die Kinder spielen im Garten.", bad: [0, "Çocukler", "Nach u kommt a: çocuklar."] },
      { tr: "İki kedim var.", de: "Ich habe zwei Katzen.", bad: [1, "kedilerim", "Nach einer Zahl bleibt die Einzahl."] },
      { tr: "Bu çiçekler çok güzel.", de: "Diese Blumen sind sehr schön.", bad: [1, "çiçeklar", "Nach e kommt e: çiçekler."] },
      { tr: "Bize üç çay lütfen.", de: "Drei Tee für uns, bitte.", bad: [2, "çaylar", "Nach einer Zahl bleibt die Einzahl."] },
      { tr: "Arkadaşlar akşam geliyor.", de: "Die Freunde kommen heute Abend.", bad: [0, "Arkadaşler", "Nach a kommt a: arkadaşlar."] },
      { tr: "Bardaklar masada.", de: "Die Gläser sind auf dem Tisch.", bad: [0, "Bardakler", "Nach a kommt a: bardaklar."] },
    ],
  },
  {
    id: "be", course: 0, dish: "Çay", title: "Ich bin, du bist", tag: "-im", role: "person",
    can: "sagen, wie es dir und anderen geht",
    cards: [
      { t: "look", head: "„Ich bin“ hängt hinten dran", rows: [["yorgun|um:person", "ich bin müde"], ["hazır|ım:person", "ich bin fertig"], ["üzgün|üm:person", "ich bin traurig"], ["iyi|y:buffer|im:person", "mir geht es gut"]] },
      { t: "see", vis: "mouth" },
      { t: "rule", head: "Vier Vokale", visual: "four", text: "Manche Endungen richten sich noch genauer nach dem letzten Vokal." },
      { t: "see", vis: "peopleBe" },
      { t: "tip", text: "Eltern und Ältere fragst du mit -sınız:", tr: "Nasılsınız?", de: "Wie geht es Ihnen?" },
    ],
    sentences: [
      { tr: "Ben çok yorgunum.", de: "Ich bin sehr müde.", bad: [2, "yorgunım", "Nach u kommt u: yorgunum."] },
      { tr: "Siz bugün nasılsınız?", de: "Wie geht es Ihnen heute?", bad: [2, "nasılsınuz", "Die Vokale laufen durch: nasılsınız."] },
      { tr: "Bugün çok mutluyum.", de: "Heute bin ich sehr glücklich.", bad: [2, "mutluum", "Zwischen zwei Vokalen steht ein y."] },
      { tr: "Biz artık hazırız.", de: "Wir sind jetzt fertig.", bad: [2, "hazıriz", "Nach ı kommt ı: hazırız."] },
      { tr: "Annem biraz hasta.", de: "Meine Mutter ist ein bisschen krank.", bad: [2, "hastayım", "Bei er/sie kommt keine Endung."] },
      { tr: "Sen çok tatlısın.", de: "Du bist sehr süß.", bad: [2, "tatlısin", "Nach ı kommt ı: tatlısın."] },
    ],
  },
  {
    id: "not", course: 0, dish: "Zeytin", title: "Nicht und fragen", tag: "değil · mi", role: "ask",
    can: "verneinen und Ja/Nein-Fragen stellen",
    cards: [
      { t: "see", vis: "train" },
      { t: "trap", head: "Die Person steht nur einmal", wrong: "açım değilim", right: "aç değil|im:person", text: "Sie wandert vom Adjektiv ans değil." },
      { t: "look", head: "mı macht die Frage", rows: [["hazır mı:ask|sın:person", "bist du fertig?"], ["yorgun mu:ask|sun:person", "bist du müde?"], ["iyi mi:ask|siniz:person", "geht es Ihnen gut?"]] },
      { t: "quiz", head: "Ist der Tee heiß?", word: "Çay sıcak", options: ["mı", "mi", "mu", "mü"], answer: 0, why: "Letzter Vokal a, also mı. Es steht immer als eigenes Wort." },
      { t: "tip", text: "Höflich, wenn man dir nachlegen will:", tr: "Aç değilim ama biraz alırım.", de: "Ich habe keinen Hunger, aber ein bisschen nehme ich." },
    ],
    sentences: [
      { tr: "Ben aç değilim.", de: "Ich bin nicht hungrig.", bad: [1, "açım", "Die Person steht nur einmal, am değil."] },
      { tr: "Siz yorgun musunuz?", de: "Sind Sie müde?", bad: [2, "mısınız", "Nach u kommt u: musunuz."] },
      { tr: "Bu çay sıcak mı?", de: "Ist dieser Tee heiß?", bad: [3, "mi", "Nach a kommt ı: mı."] },
      { tr: "Annem evde değil.", de: "Meine Mutter ist nicht zu Hause.", bad: [2, "değilim", "Bei er/sie kommt keine Endung."] },
      { tr: "Sen hazır mısın?", de: "Bist du fertig?", bad: [2, "musun", "Nach ı kommt ı: mısın."] },
      { tr: "Bu soru zor değil.", de: "Diese Frage ist nicht schwer." },
    ],
  },
  {
    id: "where", course: 0, dish: "Menemen", title: "Wo?", tag: "-de", role: "case",
    can: "sagen, wo jemand ist und was es gibt",
    cards: [
      { t: "see", vis: "placeWhere" },
      { t: "look", head: "Wo? Dann -de oder -da", rows: [["ev|de:case", "zu Hause"], ["okul|da:case", "in der Schule"], ["park|ta:case", "im Park"], ["mutfak|ta:case", "in der Küche"]] },
      { t: "see", vis: "shell" },
      { t: "rule", head: "Hart trifft hart", visual: "hard", text: "Nach diesen Buchstaben wird d zu t. Merkhilfe: Fıstıkçı Şahap, der Pistazienhändler." },
      { t: "look", head: "var: es gibt, yok: es gibt nicht", rows: [["Ev|de:case süt var", "Zu Hause gibt es Milch"], ["Ev|de:case süt yok", "Zu Hause gibt es keine Milch"], ["Vaktim var", "Ich habe Zeit"]] },
      { t: "tip", text: "Die häufigste Nachricht der Welt:", tr: "Neredesin? – Evdeyim.", de: "Wo bist du? – Zu Hause." },
    ],
    sentences: [
      { tr: "Babam balkonda oturuyor.", de: "Mein Vater sitzt auf dem Balkon.", bad: [1, "balkonta", "n ist weich, also bleibt d: balkonda."] },
      { tr: "Evde ekmek yok.", de: "Zu Hause ist kein Brot.", bad: [0, "Evda", "Nach e kommt e: evde."] },
      { tr: "Mutfakta taze çay var.", de: "In der Küche ist frischer Tee.", bad: [0, "Mutfakda", "k ist hart, also t: mutfakta."] },
      { tr: "Ben şimdi evdeyim.", de: "Ich bin jetzt zu Hause.", bad: [2, "evdeim", "Zwischen zwei Vokalen steht ein y."] },
      { tr: "Teyzem Ankara'da yaşıyor.", de: "Meine Tante lebt in Ankara.", bad: [1, "Ankara'de", "Nach a kommt a: Ankara'da."] },
      { tr: "Otobüste çok insan var.", de: "Im Bus sind viele Leute.", bad: [0, "Otobüsde", "s ist hart, also t: otobüste."] },
    ],
  },
  {
    id: "from", course: 1, dish: "Çorba", title: "Wohin und woher?", tag: "-e · -den", role: "case",
    can: "sagen, wohin du gehst und woher du kommst",
    cards: [
      { t: "see", vis: "place" },
      { t: "see", vis: "bridge" },
      { t: "look", head: "Nach Vokal hilft ein y", rows: [["okul|a:case", "in die Schule"], ["ev|e:case", "nach Hause"], ["bahçe|y:buffer|e:case", "in den Garten"], ["okul|dan:case", "aus der Schule"]] },
      { t: "quiz", head: "Ich komme von der Arbeit", word: "iş", options: ["ten", "den", "tan", "te"], answer: 0, why: "Woher? Also -den, nach hartem ş mit t: işten." },
      { t: "see", vis: "melt" },
      { t: "tip", text: "helfen braucht wie im Deutschen das Wem:", tr: "Anneme yardım ediyorum.", de: "Ich helfe meiner Mutter." },
    ],
    sentences: [
      { tr: "Akşam eve gidiyorum.", de: "Am Abend gehe ich nach Hause.", bad: [1, "evde", "Wohin? Dann -e: eve."] },
      { tr: "Annem işten geliyor.", de: "Meine Mutter kommt von der Arbeit.", bad: [1, "işden", "ş ist hart, also t: işten."] },
      { tr: "Yarın İstanbul'a gidiyoruz.", de: "Morgen fahren wir nach Istanbul.", bad: [1, "İstanbul'e", "Nach u kommt a: İstanbul'a."] },
      { tr: "Ben anneme yardım ediyorum.", de: "Ich helfe meiner Mutter.", bad: [1, "annemi", "yardım etmek braucht -e: anneme."] },
      { tr: "Ben Almanya'dan geliyorum.", de: "Ich komme aus Deutschland.", bad: [1, "Almanya'da", "Woher? Dann -dan."] },
      { tr: "Çocuklar okula gidiyor.", de: "Die Kinder gehen in die Schule.", bad: [1, "okule", "Nach u kommt a: okula."] },
    ],
    meanings: [
      { tr: "okuldan", options: ["aus der Schule", "in die Schule", "in der Schule"], answer: 0, why: "-dan heißt von … weg." },
      { tr: "okula", options: ["in die Schule", "in der Schule", "aus der Schule"], answer: 0, why: "-a zeigt die Richtung." },
      { tr: "mutfakta", options: ["in der Küche", "in die Küche", "aus der Küche"], answer: 0, why: "-ta ist der Ort." },
      { tr: "Ayşe'ye", options: ["zu Ayşe", "bei Ayşe", "von Ayşe"], answer: 0, why: "-ye zeigt die Richtung." },
      { tr: "annemden", options: ["von meiner Mutter", "zu meiner Mutter", "bei meiner Mutter"], answer: 0, why: "-den heißt von." },
    ],
  },
  {
    id: "now", course: 1, dish: "Dolma", title: "Gerade jetzt", tag: "-iyor", role: "tense",
    can: "erzählen, was gerade passiert",
    cards: [
      { t: "see", vis: "teaNow" },
      { t: "look", head: "yor bleibt immer gleich", rows: [["gel|iyor:tense|um:person", "ich komme"], ["yaz|ıyor:tense|um:person", "ich schreibe"], ["oku|yor:tense|um:person", "ich lese"], ["gör|üyor:tense|um:person", "ich sehe"]] },
      { t: "quiz", head: "Ich trinke", word: "iç", options: ["iyorum", "ıyorum", "uyorum", "üyorum"], answer: 0, why: "Letzter Vokal i: içiyorum." },
      { t: "rule", head: "a und e werden schmal", visual: "none", text: "Endet das Verb auf a oder e, wird der Vokal vor yor zu ı, i, u oder ü.", rows: [["anla", "verstehen"], ["anl|ıyor:tense|um:person", "ich verstehe"], ["bekle", "warten"], ["bekl|iyor:tense|um:person", "ich warte"]] },
      { t: "look", head: "Nicht: ein kleines m davor", rows: [["gel|mi:neg|yor:tense|um:person", "ich komme nicht"], ["anla", "verstehen"], ["anla|mı:neg|yor:tense|um:person", "ich verstehe nicht"]] },
      { t: "trap", head: "Zwei Ausreißer", wrong: "gitiyorum, yeyorum", right: "gid|iyor:tense|um:person", text: "git wird zu gid, ye wird zu yi: gidiyorum, yiyorum." },
    ],
    sentences: [
      { tr: "Ben Türkçe öğreniyorum.", de: "Ich lerne Türkisch.", bad: [2, "öğrenıyorum", "Nach e kommt i: öğreniyorum."] },
      { tr: "Şimdi yemek yiyoruz.", de: "Wir essen gerade.", bad: [2, "yeyoruz", "ye wird vor yor zu yi."] },
      { tr: "Ben seni anlamıyorum.", de: "Ich verstehe dich nicht.", bad: [2, "anlamayorum", "ma wird vor yor zu mı."] },
      { tr: "Babam kitap okuyor.", de: "Mein Vater liest ein Buch.", bad: [2, "okıyor", "Nach u bleibt u: okuyor."] },
      { tr: "Annem mutfakta yemek pişiriyor.", de: "Meine Mutter kocht in der Küche.", bad: [3, "pişirıyor", "Nach i kommt i: pişiriyor."] },
      { tr: "Sen şimdi ne yapıyorsun?", de: "Was machst du gerade?", bad: [3, "yapiyorsun", "Nach a kommt ı: yapıyorsun."] },
    ],
  },
  {
    id: "mine", course: 1, dish: "Cacık", title: "Mein, dein, unser", tag: "-im", role: "poss",
    can: "über deine Familie und deine Sachen sprechen",
    cards: [
      { t: "look", head: "„mein“ steckt in der Endung", rows: [["ev|im:poss", "mein Haus"], ["anne|m:poss", "meine Mutter"], ["telefon|um:poss", "mein Handy"], ["göz|üm:poss", "mein Auge"]] },
      { t: "quiz", head: "Mein Auto", word: "araba", options: ["m", "ım", "im", "yım"], answer: 0, why: "Nach einem Vokal reicht das m: arabam." },
      { t: "see", vis: "peopleMine" },
      { t: "trap", head: "k wird zu ğ", wrong: "çocukum", right: "çocuğ|um:poss", text: "Vor einem Vokal wird das Ende weich: çocuğum, kitabım." },
      { t: "tip", text: "Kommt immer gut an:", tr: "Anneniz nasıl?", de: "Wie geht es Ihrer Mutter?" },
    ],
    sentences: [
      { tr: "Bizim evimiz çok küçük.", de: "Unser Haus ist sehr klein.", bad: [1, "evimız", "Die Vokale laufen durch: evimiz."] },
      { tr: "Senin kitabın nerede?", de: "Wo ist dein Buch?", bad: [1, "kitapın", "p wird vor einem Vokal zu b."] },
      { tr: "Onun arabası yeni.", de: "Sein Auto ist neu.", bad: [1, "arabaı", "Nach einem Vokal kommt ein s: arabası."] },
      { tr: "Sizin kızınız çok tatlı.", de: "Ihre Tochter ist sehr süß.", bad: [1, "kızın", "sizin verlangt -ınız."] },
      { tr: "Benim telefonum nerede?", de: "Wo ist mein Handy?", bad: [1, "telefonim", "Nach o kommt u: telefonum."] },
      { tr: "Senin annen çok iyi.", de: "Deine Mutter ist sehr nett.", bad: [1, "annem", "senin verlangt -n: annen."] },
    ],
  },
  {
    id: "object", course: 1, dish: "Börek", title: "Den, die, das", tag: "-i", role: "case",
    can: "genau sagen, wen oder was du meinst",
    cards: [
      { t: "see", vis: "tray" },
      { t: "look", head: "Ein Buch oder das Buch?", rows: [["kitap okuyorum", "ich lese ein Buch"], ["kitab|ı:case okuyorum", "ich lese das Buch"], ["çay içiyorum", "ich trinke Tee"], ["çay|ı:case içiyorum", "ich trinke den Tee"]] },
      { t: "see", vis: "mouthObject" },
      { t: "rule", head: "Bestimmt? Dann -i", visual: "four", text: "„den, die, das“ als Objekt bekommt die Endung. „ein“ oder gar kein Artikel bleibt nackt." },
      { t: "trap", head: "Namen und „mein“ sind immer bestimmt", wrong: "annem seviyorum", right: "annem|i:case seviyorum", text: "Hier vergessen Lernende die Endung am häufigsten." },
      { t: "tip", text: "Du kennst sie schon längst:", tr: "Seni seviyorum.", de: "Ich liebe dich. (sen + i)" },
    ],
    sentences: [
      { tr: "Çocuklar seni çok seviyor.", de: "Die Kinder mögen dich sehr.", bad: [1, "sen", "Wen? Dann -i: seni."] },
      { tr: "Lütfen kapıyı açar mısın?", de: "Machst du bitte die Tür auf?", bad: [1, "kapıı", "Zwischen zwei Vokalen steht ein y."] },
      { tr: "Ben bu filmi seviyorum.", de: "Ich mag diesen Film.", bad: [2, "film", "„diesen“ ist bestimmt, also filmi."] },
      { tr: "Bana tuzu uzatır mısınız?", de: "Könnten Sie mir das Salz reichen?", bad: [1, "tuzı", "Nach u kommt u: tuzu."] },
      { tr: "Annem çocuğu bekliyor.", de: "Meine Mutter wartet auf das Kind.", bad: [1, "çocuku", "k wird vor einem Vokal zu ğ."] },
      { tr: "Ben bir kitap okuyorum.", de: "Ich lese ein Buch.", bad: [2, "kitabı", "Nach bir (ein) kommt keine Endung."] },
    ],
    meanings: [
      { tr: "Kahve içiyorum.", options: ["Ich trinke Kaffee.", "Ich trinke den Kaffee."], answer: 0, why: "Ohne Endung: irgendein Kaffee." },
      { tr: "Kahveyi içiyorum.", options: ["Ich trinke den Kaffee.", "Ich trinke Kaffee."], answer: 0, why: "Mit -yi: genau dieser Kaffee." },
      { tr: "Hediyeyi aldım.", options: ["Ich habe das Geschenk gekauft.", "Ich habe ein Geschenk gekauft."], answer: 0, why: "Mit -yi: das bestimmte Geschenk." },
    ],
  },
  {
    id: "of", course: 2, dish: "Köfte", title: "Ayşes Haus", tag: "-nin … -i", role: "case",
    can: "sagen, wem etwas gehört",
    cards: [
      { t: "see", vis: "ropes" },
      { t: "rule", head: "Beide bekommen einen Baustein", visual: "none", text: "Endet das Wort auf einen Vokal, kommt ein n oder s dazwischen: -nin und -si.", rows: [["Ayşe|'nin:case ev|i:poss", "Ayşes Haus"], ["annem|in:case telefon|u:poss", "das Handy meiner Mutter"], ["komşu|nun:case kedi|si:poss", "die Katze des Nachbarn"]] },
      { t: "trap", head: "Vergiss den zweiten Baustein nicht", wrong: "Ayşe'nin ev", right: "Ayşe|'nin:case ev|i:poss", text: "Im Deutschen reicht das s an Ayşe. Im Türkischen bekommt auch das Haus eine Endung." },
      { t: "quiz", head: "Das Auto meines Vaters", word: "babamın araba", options: ["sı", "ı", "yı", "nın"], answer: 0, why: "araba endet auf einen Vokal, also mit s: arabası.", role: "poss" },
      { t: "tip", text: "Feste Begriffe: nur hinten eine Endung", tr: "akşam yemeği, çay bardağı", de: "Abendessen, Teeglas" },
    ],
    sentences: [
      { tr: "Ayşe'nin evi çok güzel.", de: "Ayşes Haus ist sehr schön.", bad: [1, "ev", "Auch das zweite Wort braucht eine Endung: evi."] },
      { tr: "Bu annemin telefonu.", de: "Das ist das Handy meiner Mutter.", bad: [2, "telefon", "Auch das zweite Wort braucht eine Endung: telefonu."] },
      { tr: "Bu çocuğun adı ne?", de: "Wie heißt dieses Kind?", bad: [1, "çocukun", "k wird vor einem Vokal zu ğ."] },
      { tr: "Babamın arabası yeni.", de: "Das Auto meines Vaters ist neu.", bad: [1, "arabaı", "Nach einem Vokal kommt ein s: arabası."] },
      { tr: "Bu yemeğin adı ne?", de: "Wie heißt dieses Gericht?", bad: [1, "yemekin", "k wird vor einem Vokal zu ğ."] },
      { tr: "Mehmet'in kedisi çok tatlı.", de: "Mehmets Katze ist sehr süß.", bad: [0, "Mehmet'ın", "Nach e kommt i: Mehmet'in."] },
    ],
  },
  {
    id: "past", course: 2, dish: "Pilav", title: "Gestern", tag: "-di", role: "tense",
    can: "erzählen, was du erlebt hast",
    cards: [
      { t: "see", vis: "teaPast" },
      { t: "look", head: "Fertig? Dann -di", rows: [["gel|di:tense|m:person", "ich bin gekommen, ich kam"], ["yap|tı:tense|m:person", "ich habe es gemacht"], ["oku|du:tense|m:person", "ich habe gelesen"], ["gör|dü:tense|m:person", "ich habe gesehen"]] },
      { t: "quiz", head: "Ich habe getrunken", word: "iç", options: ["tim", "dim", "tım", "dım"], answer: 0, why: "ç ist hart, also t. Nach i kommt i: içtim." },
      { t: "see", vis: "peoplePast" },
      { t: "look", head: "Verneint: -me oder -ma vor -di", rows: [["gel|me:neg|di:tense|m:person", "ich bin nicht gekommen"], ["anla|ma:neg|dı:tense|m:person", "ich habe nicht verstanden"]] },
      { t: "tip", text: "Deutsch: Gegenwart. Türkisch: Vergangenheit.", tr: "Doydum. Acıktım. Anladım.", de: "Ich bin satt. Ich habe Hunger. Ich verstehe." },
    ],
    sentences: [
      { tr: "Dün çok çalıştım.", de: "Gestern habe ich viel gearbeitet.", bad: [2, "çalışdım", "ş ist hart, also t: çalıştım."] },
      { tr: "Biz dün geldik.", de: "Wir sind gestern gekommen.", bad: [2, "geldiz", "Nach -di ist „wir“ ein k: geldik."] },
      { tr: "Siz bugün ne yaptınız?", de: "Was haben Sie heute gemacht?", bad: [3, "yapdınız", "p ist hart, also t: yaptınız."] },
      { tr: "Ben hiç uyumadım.", de: "Ich habe gar nicht geschlafen.", bad: [2, "uyumedim", "Nach u kommt a: uyumadım."] },
      { tr: "Annem seni gördü mü?", de: "Hat meine Mutter dich gesehen?", bad: [3, "mi", "Nach ü kommt ü: mü."] },
      { tr: "Ben bunu anlamadım.", de: "Das habe ich nicht verstanden.", bad: [2, "anlamedim", "Nach a kommt a: anlamadım."] },
    ],
  },
  {
    id: "want", course: 2, dish: "Balık", title: "Wollen und können", tag: "-ebil", role: "mood",
    can: "sagen, was du willst und kannst, und höflich fragen",
    cards: [
      { t: "see", vis: "gate" },
      { t: "look", head: "Wollen: Grundform + istiyorum", rows: [["gel|mek:mood isti|yor:tense|um:person", "ich will kommen, ich möchte kommen"], ["konuş|mak:mood isti|yor:tense|um:person", "ich will sprechen"]] },
      { t: "look", head: "Können: -ebil oder -abil in der Mitte", rows: [["gel|ebil:mood|ir:tense|im:person", "ich kann kommen"], ["yap|abil:mood|ir:tense|im:person", "ich kann es machen"], ["oku|y:buffer|abil:mood|ir:tense|im:person", "ich kann lesen"]] },
      { t: "trap", head: "Nicht können ist kürzer", wrong: "gelebilmem", right: "gel|e:mood|me:neg|m:person", text: "In der Verneinung fällt bil weg: gelemem, yapamam." },
      { t: "quiz", head: "Ich kann es machen", word: "yap", options: ["abilirim", "ebilirim", "ıbilirim", "amam"], answer: 0, why: "Nach a kommt a: yapabilirim." },
      { t: "tip", text: "So fragst du auch „Darf ich?“:", tr: "Biraz daha alabilir miyim?", de: "Darf ich noch etwas nehmen?" },
    ],
    sentences: [
      { tr: "Seninle Türkçe konuşmak istiyorum.", de: "Ich möchte mit dir Türkisch sprechen.", bad: [2, "konuşmek", "Nach u kommt a: konuşmak."] },
      { tr: "Size yardım edebilir miyim?", de: "Kann ich Ihnen helfen?", bad: [2, "edebilirim", "In der Frage wandert die Person ans mi."] },
      { tr: "Biraz daha alabilir miyim?", de: "Könnte ich noch etwas haben?", bad: [3, "mıyım", "Nach i kommt i: miyim."] },
      { tr: "Ben su içmek istiyorum.", de: "Ich möchte Wasser trinken.", bad: [2, "içmak", "Nach i kommt e: içmek."] },
      { tr: "Sen yarın gelebilirsin.", de: "Du kannst morgen kommen.", bad: [2, "gelabilirsin", "Nach e kommt e: gelebilirsin."] },
      { tr: "Ben bugün gelemem.", de: "Ich kann heute nicht kommen.", bad: [2, "gelebilmem", "Nicht können heißt -eme: gelemem."] },
    ],
  },
  {
    id: "future", course: 2, dish: "Kebap", title: "Morgen", tag: "-ecek", role: "tense",
    can: "Pläne machen",
    cards: [
      { t: "see", vis: "teaFuture" },
      { t: "rule", head: "Zukunft: -ecek oder -acak", visual: "none", text: "Deutsch sagt oft einfach „Ich komme morgen“. Im Türkischen passt hier -ecek.", rows: [["gel|ecek:tense", "er/sie wird kommen"], ["yap|acak:tense", "er/sie wird es machen"], ["oku|y:buffer|acak:tense", "er/sie wird lesen"]] },
      { t: "trap", head: "Bei „ich“ und „wir“: k wird ğ", wrong: "gelecekim", right: "gel|eceğ:tense|im:person", text: "Vor einem Vokal wird k weich: geleceğim, geleceğiz. Sonst bleibt es: geleceksin." },
      { t: "quiz", head: "Wir werden es machen", word: "yap", options: ["acağız", "acakız", "eceğiz", "acağım"], answer: 0, why: "Nach a kommt a, und k wird zu ğ." },
      { t: "look", head: "Verneint: -me oder -ma vor -ecek", rows: [["gel|me:neg|y:buffer|eceğ:tense|im:person", "ich werde nicht kommen"], ["yap|ma:neg|y:buffer|acak:tense", "er/sie wird es nicht machen"]] },
      { t: "tip", text: "Gesprochen wird es kürzer:", tr: "gelicem, yapıcam", de: "statt geleceğim, yapacağım" },
    ],
    sentences: [
      { tr: "Yarın size geleceğiz.", de: "Morgen kommen wir zu Ihnen.", bad: [2, "gelecekiz", "k wird vor einem Vokal zu ğ."] },
      { tr: "Akşam ne yapacaksın?", de: "Was machst du heute Abend?", bad: [2, "yapeceksin", "Nach a kommt a: yapacaksın."] },
      { tr: "Ben seni arayacağım.", de: "Ich werde dich anrufen.", bad: [2, "arayacakım", "k wird vor einem Vokal zu ğ."] },
      { tr: "Babam yarın gelmeyecek.", de: "Mein Vater kommt morgen nicht.", bad: [2, "gelmecek", "Zwischen zwei Vokalen steht ein y."] },
      { tr: "Yazın Türkiye'ye gideceğiz.", de: "Im Sommer fahren wir in die Türkei.", bad: [2, "giteceğiz", "t wird vor einem Vokal zu d."] },
      { tr: "Biz evde yemek yiyeceğiz.", de: "Wir werden zu Hause essen.", bad: [3, "yeyeceğiz", "ye wird vor -ecek zu yi."] },
    ],
  },
  {
    id: "polite", course: 3, dish: "Baklava", title: "Immer und höflich", tag: "-ir", role: "tense",
    can: "Gewohnheiten nennen und höflich bitten",
    cards: [
      { t: "see", vis: "teaAlways" },
      { t: "rule", head: "Was du regelmäßig tust", visual: "none", text: "Im Alltag hörst du dafür auch oft -iyor.", rows: [["iç|er:tense|im:person", "ich trinke das (regelmäßig)"], ["çalış|ır:tense|ım:person", "ich arbeite (regelmäßig)"], ["oku|r:tense|um:person", "ich lese das (regelmäßig)"]] },
      { t: "rule", head: "Kurz: -er, lang: -ir", visual: "none", text: "Zähl die Silben im Stamm. Ein paar kurze, häufige Verben sind Ausnahmen.", rows: [["yap|ar:tense iç|er:tense", "eine Silbe: -ar, -er"], ["çalış|ır:tense konuş|ur:tense", "mehrere: -ır, -ir, -ur, -ür"], ["oku|r:tense", "nach einem Vokal: nur -r"], ["gel|ir:tense al|ır:tense gör|ür:tense", "Ausnahmen, auch: verir, bilir, olur, kalır, bulur, durur"]] },
      { t: "look", head: "Als Frage: höflich anbieten und bitten", rows: [["Çay iç|er:tense mi:ask|siniz:person?", "Möchten Sie Tee?"], ["Ver|ir:tense mi:ask|sin:person?", "Könntest du mir das geben?"]] },
      { t: "trap", head: "Verneint: -mem, -mezsin, -mez", wrong: "içerim değil", right: "iç|me:neg|m:person", text: "içmem heißt: Ich trinke das grundsätzlich nicht. Bei „wir“ sagst du içmeyiz." },
      { t: "quiz", head: "Würden Sie kommen?", word: "Gel", options: ["ir misiniz", "er misiniz", "ir misin", "iyor musunuz"], answer: 0, why: "gel ist eine Ausnahme: gelir. Mit -siniz sprichst du höflich an." },
    ],
    sentences: [
      { tr: "Bir çay içer misiniz?", de: "Möchten Sie einen Tee?", bad: [3, "mısınız", "Nach e kommt i: misiniz."] },
      { tr: "Ben kahve içmem.", de: "Ich trinke keinen Kaffee.", bad: [2, "içmezim", "Bei „ich“ heißt es -mem: içmem."] },
      { tr: "Bana tuzu verir misin?", de: "Könntest du mir das Salz geben?", bad: [2, "verer", "ver ist eine Ausnahme: verir."] },
      { tr: "Her gün Türkçe çalışırım.", de: "Ich lerne jeden Tag Türkisch.", bad: [3, "çalışarım", "Zwei Silben bekommen -ır: çalışırım."] },
      { tr: "Babam hiç et yemez.", de: "Mein Vater isst nie Fleisch.", bad: [3, "yemer", "Verneint heißt es -mez: yemez."] },
      { tr: "Biraz yavaş konuşur musunuz?", de: "Könnten Sie etwas langsamer sprechen?", bad: [3, "misiniz", "Nach u kommt u: musunuz."] },
    ],
  },
  {
    id: "lets", course: 3, dish: "Karpuz", title: "Los, lass uns!", tag: "-elim", role: "mood",
    can: "Vorschläge machen, Hilfe anbieten und um etwas bitten",
    cards: [
      { t: "see", vis: "peopleLets" },
      { t: "look", head: "Lass uns: -elim oder -alım", rows: [["gid|elim:mood", "lass uns gehen"], ["yap|alım:mood", "lass uns machen"], ["başla|y:buffer|alım:mood", "lass uns anfangen"]] },
      { t: "look", head: "Etwas anbieten: -eyim oder -ayım", rows: [["yardım ed|eyim:mood", "ich helfe mal"], ["Yap|ayım:mood mı:ask?", "soll ich es machen?"]] },
      { t: "rule", head: "Bitten und auffordern", visual: "none", text: "Der Stamm allein gilt für „du“. Mit -in redest du höflich oder mit mehreren Leuten.", rows: [["gel", "komm"], ["gel|in:person", "kommen Sie"], ["gel|me:neg", "komm nicht"], ["bekle|y:buffer|in:person", "warten Sie"]] },
      { t: "quiz", head: "Lass uns essen", word: "Yemek yi", options: ["yelim", "elim", "yalım", "yeyim"], answer: 0, why: "ye wird hier zu yi. Nach dem Vokal ein y, dann -elim: yiyelim." },
      { t: "tip", text: "Das hörst du, wenn es losgehen soll:", tr: "Hadi gidelim!", de: "Los, gehen wir!" },
    ],
    sentences: [
      { tr: "Hadi eve gidelim.", de: "Los, lass uns nach Hause gehen.", bad: [2, "gitelim", "t wird vor einem Vokal zu d."] },
      { tr: "Ben size yardım edeyim.", de: "Ich helfe Ihnen mal.", bad: [3, "edeyım", "Nach e kommt i: edeyim."] },
      { tr: "Lütfen buraya oturun.", de: "Setzen Sie sich bitte hierher.", bad: [2, "oturın", "Nach u kommt u: oturun."] },
      { tr: "Birlikte yemek yapalım.", de: "Lass uns zusammen kochen.", bad: [2, "yapelim", "Nach a kommt a: yapalım."] },
      { tr: "Size çay koyayım mı?", de: "Soll ich Ihnen Tee einschenken?", bad: [3, "mi", "Nach ı kommt ı: mı."] },
      { tr: "Lütfen beni bekleyin.", de: "Warten Sie bitte auf mich.", bad: [2, "beklein", "Zwischen zwei Vokalen steht ein y."] },
    ],
  },
  {
    id: "hearsay", course: 3, dish: "Künefe", title: "Offenbar, angeblich", tag: "-miş", role: "tense",
    can: "Gehörtes weitererzählen und Essen loben",
    cards: [
      { t: "see", vis: "shoes" },
      { t: "look", head: "Selbst erlebt oder gehört?", rows: [["gel|di:tense", "er/sie ist gekommen (ich war dabei)"], ["gel|miş:tense", "er/sie ist wohl gekommen (nur gehört)"], ["unut|muş:tense|um:person", "ich habe es wohl vergessen"]] },
      { t: "rule", head: "Vier Vokale", visual: "four", text: "-miş passt sich dem letzten Vokal an: gelmiş, yağmış, olmuş, görmüş." },
      { t: "quiz", head: "Es hat wohl geschneit", word: "Kar yağ", options: ["mış", "miş", "muş", "müş"], answer: 0, why: "Letzter Vokal a, also ı: yağmış." },
      { t: "trap", head: "Nicht für bewusst Erlebtes", wrong: "Dün sinemaya gitmişim", right: "Dün sinemaya git|ti:tense|m:person", text: "gitmişim klingt, als hättest du selbst nichts davon gemerkt." },
      { t: "tip", text: "Auch für Ergebnisse, die dir gerade auffallen:", tr: "Çok güzel olmuş!", de: "Das ist ja toll geworden!" },
    ],
    sentences: [
      { tr: "Ellerinize sağlık, çok güzel olmuş.", de: "Danke fürs Kochen, es ist toll geworden.", bad: [4, "olmış", "Nach o kommt u: olmuş."] },
      { tr: "Ayşe dün İstanbul'a gitmiş.", de: "Ayşe ist gestern wohl nach Istanbul gefahren.", bad: [3, "gitmış", "Nach i kommt i: gitmiş."] },
      { tr: "Çocuklar çok büyümüş.", de: "Die Kinder sind aber groß geworden.", bad: [2, "büyümiş", "Nach ü kommt ü: büyümüş."] },
      { tr: "Mehmet geçen ay evlenmiş.", de: "Mehmet hat wohl letzten Monat geheiratet.", bad: [3, "evlenmış", "Nach e kommt i: evlenmiş."] },
      { tr: "Anahtarımı evde unutmuşum.", de: "Ich habe meinen Schlüssel wohl zu Hause vergessen.", bad: [2, "unutmişim", "Nach u kommt u: unutmuşum."] },
      { tr: "Bu gece kar yağmış.", de: "Heute Nacht hat es wohl geschneit.", bad: [3, "yağmiş", "Nach a kommt ı: yağmış."] },
    ],
    meanings: [
      { tr: "Ayşe gelmiş.", options: ["Ayşe ist wohl gekommen.", "Ayşe ist gekommen, ich habe es gesehen.", "Ayşe wird kommen."], answer: 0, why: "-miş: gehört oder am Ergebnis gesehen." },
      { tr: "Ayşe geldi.", options: ["Ayşe ist gekommen, ganz sicher.", "Ayşe soll gekommen sein.", "Ayşe kommt gerade."], answer: 0, why: "-di: selbst erlebt oder sicher." },
      { tr: "Uyuyakalmışım.", options: ["Ich bin wohl eingeschlafen.", "Ich will schlafen.", "Ich schlafe nie."], answer: 0, why: "Man merkt es erst hinterher, also -miş." },
    ],
  },
  {
    id: "talk", course: 3, dish: "Türk kahvesi", title: "Wie man wirklich redet", tag: "napıyosun", role: "stem",
    can: "Nachrichten verstehen, wie man sie im Alltag schreibt",
    cards: [
      { t: "see", vis: "spoken" },
      { t: "look", head: "Gesprochen fällt viel weg", rows: [["napıyosun?", "ne yapıyorsun? (was machst du?)"], ["geliyom", "geliyorum (ich komme)"], ["gidicem", "gideceğim (ich werde gehen)"], ["bi dakka", "bir dakika (Moment)"]] },
      { t: "look", head: "Kleine Wörter, große Wirkung", rows: [["yani", "also, das heißt"], ["işte", "eben, halt"], ["valla", "echt, ehrlich"], ["aynen", "genau"], ["hadi", "los, komm"]] },
      { t: "quiz", head: "Wie schreibt man „gelicem“ aus?", word: "", options: ["geleceğim", "geliyorum", "geldim", "gelirim"], answer: 0, why: "-icem ist das gesprochene -eceğim." },
      { t: "trap", head: "Verstehen ja, schreiben selten", wrong: "Teyzecim geliyom", right: "Teyzeciğim, geliyorum", text: "Unter Freunden völlig normal. Eltern und Älteren schreibst du lieber die lange Form." },
      { t: "tip", text: "Das hörst du am Telefon ständig:", tr: "Hı hı. Aynen. Yani.", de: "Mhm. Genau. Also." },
    ],
    sentences: [
      { tr: "Valla ben de bilmiyorum.", de: "Ehrlich, ich weiß es auch nicht." },
      { tr: "Yani bence çok güzel.", de: "Also ich finde es sehr schön." },
      { tr: "Hadi görüşürüz, kendine iyi bak.", de: "Also dann, bis bald, pass auf dich auf." },
      { tr: "Aynen, ben de öyle düşünüyorum.", de: "Genau, das denke ich auch." },
      { tr: "Bir dakika, hemen geliyorum.", de: "Moment, ich komme sofort." },
    ],
    meanings: [
      { tr: "Naber?", options: ["Was gibt’s Neues?", "Wo bist du?", "Wer ist da?"], answer: 0, why: "Kurz für „Ne haber?“" },
      { tr: "Noldu?", options: ["Was ist passiert?", "Wie viel?", "Warum nicht?"], answer: 0, why: "Kurz für „Ne oldu?“" },
      { tr: "Nerdesin?", options: ["Wo bist du?", "Woher kommst du?", "Wie geht’s dir?"], answer: 0, why: "Kurz für „Neredesin?“" },
      { tr: "Bişey yok.", options: ["Es ist nichts.", "Ich habe etwas.", "Noch etwas?"], answer: 0, why: "bişey ist „bir şey“ (etwas)." },
      { tr: "Valla mı?", options: ["Echt jetzt?", "Bitte?", "Willst du?"], answer: 0, why: "valla heißt ehrlich, echt." },
      { tr: "Kolay gelsin!", options: ["Frohes Schaffen!", "Komm gut nach Hause!", "Das ist einfach!"], answer: 0, why: "Sagt man zu allen, die gerade arbeiten." },
    ],
  },
];

/** Spoken form, written form, meaning. */
export const SPOKEN: [string, string, string][] = [
  ["napıyosun", "ne yapıyorsun", "was machst du"],
  ["geliyom", "geliyorum", "ich komme"],
  ["gidicem", "gideceğim", "ich werde gehen"],
  ["yapıcam", "yapacağım", "ich werde es machen"],
  ["nasısın", "nasılsın", "wie geht’s dir"],
  ["nerdesin", "neredesin", "wo bist du"],
  ["bi dakka", "bir dakika", "Moment"],
  ["bişey", "bir şey", "etwas"],
  ["diyo", "diyor", "er/sie sagt"],
  ["noldu", "ne oldu", "was ist passiert"],
  ["bilmiyom", "bilmiyorum", "ich weiß nicht"],
  ["burda", "burada", "hier"],
];

export const stepOf = (id: string): Step | undefined => STEPS.find((s) => s.id === id);
