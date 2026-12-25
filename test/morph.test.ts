import { describe, expect, it } from "vitest";
import { ask, be, noun, notBe, textOf, verb, verbQuestion, was, type NounForm, type Person, type Stem, type Tense } from "../src/tr/morph";

const S: Record<string, Stem> = {
  ev: { text: "ev" }, araba: { text: "araba" }, okul: { text: "okul" }, göz: { text: "göz" }, anne: { text: "anne" },
  kitap: { text: "kitap", soft: true }, çocuk: { text: "çocuk", soft: true }, ağaç: { text: "ağaç", soft: true },
  renk: { text: "renk", soft: true }, süt: { text: "süt" }, top: { text: "top" }, saat: { text: "saat", front: true },
  su: { text: "su", ystem: true }, isim: { text: "isim", drop: "ism" }, oğul: { text: "oğul", drop: "oğl" },
  şehir: { text: "şehir", drop: "şehr" }, Ayşe: { text: "Ayşe", proper: true }, İstanbul: { text: "İstanbul", proper: true },
  Türkiye: { text: "Türkiye", proper: true }, Mehmet: { text: "Mehmet", proper: true }, kapı: { text: "kapı" }, baba: { text: "baba" },
  mutfak: { text: "mutfak", soft: true }, kardeş: { text: "kardeş" }, Can: { text: "Can", proper: true },
};
const n = (s: string, f: NounForm) => noun(S[s], f).text;

describe("nouns", () => {
  const cases: [string, NounForm, string][] = [
    ["ev", { plural: true }, "evler"], ["araba", { plural: true }, "arabalar"], ["saat", { plural: true }, "saatler"],
    ["göz", { plural: true }, "gözler"], ["çocuk", { plural: true }, "çocuklar"],
    ["ev", { case: "loc" }, "evde"], ["kitap", { case: "loc" }, "kitapta"], ["okul", { case: "loc" }, "okulda"],
    ["mutfak", { case: "loc" }, "mutfakta"], ["saat", { case: "loc" }, "saatte"], ["süt", { case: "abl" }, "sütten"],
    ["ev", { case: "abl" }, "evden"], ["ağaç", { case: "abl" }, "ağaçtan"],
    ["ev", { case: "dat" }, "eve"], ["araba", { case: "dat" }, "arabaya"], ["çocuk", { case: "dat" }, "çocuğa"],
    ["mutfak", { case: "dat" }, "mutfağa"], ["su", { case: "dat" }, "suya"], ["şehir", { case: "dat" }, "şehre"],
    ["ev", { case: "acc" }, "evi"], ["kitap", { case: "acc" }, "kitabı"], ["ağaç", { case: "acc" }, "ağacı"],
    ["renk", { case: "acc" }, "rengi"], ["top", { case: "acc" }, "topu"], ["göz", { case: "acc" }, "gözü"],
    ["süt", { case: "acc" }, "sütü"], ["su", { case: "acc" }, "suyu"], ["saat", { case: "acc" }, "saati"],
    ["isim", { case: "acc" }, "ismi"], ["araba", { case: "acc" }, "arabayı"], ["kapı", { case: "acc" }, "kapıyı"],
    ["ev", { case: "gen" }, "evin"], ["araba", { case: "gen" }, "arabanın"], ["su", { case: "gen" }, "suyun"],
    ["çocuk", { case: "gen" }, "çocuğun"], ["anne", { case: "gen" }, "annenin"],
    ["araba", { case: "ins" }, "arabayla"], ["ev", { case: "ins" }, "evle"],
    ["Ayşe", { case: "gen" }, "Ayşe'nin"], ["İstanbul", { case: "loc" }, "İstanbul'da"], ["İstanbul", { case: "dat" }, "İstanbul'a"],
    ["Türkiye", { case: "dat" }, "Türkiye'ye"], ["Mehmet", { case: "gen" }, "Mehmet'in"], ["Mehmet", { case: "loc" }, "Mehmet'te"],
    ["Türkiye", { case: "abl" }, "Türkiye'den"], ["Can", { case: "gen" }, "Can'ın"],
    ["ev", { poss: 0 }, "evim"], ["araba", { poss: 0 }, "arabam"], ["araba", { poss: 1 }, "araban"], ["araba", { poss: 2 }, "arabası"],
    ["ev", { poss: 2 }, "evi"], ["kitap", { poss: 0 }, "kitabım"], ["çocuk", { poss: 2 }, "çocuğu"], ["anne", { poss: 3 }, "annemiz"],
    ["ev", { poss: 4 }, "eviniz"], ["araba", { poss: 4 }, "arabanız"], ["ev", { poss: 5 }, "evleri"], ["oğul", { poss: 0 }, "oğlum"],
    ["isim", { poss: 1 }, "ismin"], ["su", { poss: 0 }, "suyum"], ["su", { poss: 2 }, "suyu"], ["isim", { poss: 4 }, "isminiz"],
    ["ev", { plural: true, poss: 3, case: "loc" }, "evlerimizde"], ["çocuk", { plural: true, poss: 0 }, "çocuklarım"],
    ["ev", { plural: true, poss: 5 }, "evleri"], ["kardeş", { plural: true, poss: 0, case: "ins" }, "kardeşlerimle"],
    ["ev", { poss: 2, case: "loc" }, "evinde"], ["araba", { poss: 2, case: "dat" }, "arabasına"], ["ev", { poss: 2, case: "acc" }, "evini"],
    ["ev", { poss: 0, case: "dat" }, "evime"], ["anne", { poss: 0, case: "acc" }, "annemi"], ["ev", { poss: 2, case: "abl" }, "evinden"],
    ["ev", { poss: 2, case: "gen" }, "evinin"], ["baba", { poss: 1, case: "gen" }, "babanın"], ["baba", { poss: 2, case: "ins" }, "babasıyla"],
  ];
  it.each(cases)("%s %o → %s", (s, f, out) => expect(n(s, f)).toBe(out));
});

describe("to be", () => {
  it.each([
    [{ text: "yorgun" }, 0, "yorgunum"], [{ text: "hazır" }, 1, "hazırsın"], [{ text: "öğrenci" }, 0, "öğrenciyim"],
    [{ text: "iyi" }, 3, "iyiyiz"], [{ text: "mutlu" }, 4, "mutlusunuz"], [{ text: "aç", soft: false }, 0, "açım"],
    [{ text: "üzgün" }, 0, "üzgünüm"], [{ text: "hasta" }, 2, "hasta"], [{ text: "çocuk", soft: true }, 0, "çocuğum"],
  ] as [Stem, Person, string][])("%o %i → %s", (s, p, out) => expect(be(s, p).text).toBe(out));
  it("değil", () => expect([0, 1, 2, 3, 4, 5].map((p) => notBe(p as Person).text)).toEqual(
    ["değilim", "değilsin", "değil", "değiliz", "değilsiniz", "değiller"]));
  it("was", () => {
    expect(was({ text: "yorgun" }, 0).text).toBe("yorgundum");
    expect(was({ text: "hasta" }, 0).text).toBe("hastaydım");
    expect(was({ text: "güzel" }, 2).text).toBe("güzeldi");
    expect(was({ text: "aç" }, 1).text).toBe("açtın");
  });
  it("question particle", () => {
    expect(ask("hazır", 1).text).toBe("mısın");
    expect(ask("yorgun", 4).text).toBe("musunuz");
    expect(ask("iyi", 1).text).toBe("misin");
    expect(ask("üzgün", 0).text).toBe("müyüm");
    expect(ask("çay", 2).text).toBe("mı");
    expect(ask("geliyor", 3).text).toBe("muyuz");
  });
});

describe("verbs", () => {
  const t: [string, Tense, Person, boolean, string][] = [
    ["gelmek", "iyor", 0, false, "geliyorum"], ["gitmek", "iyor", 0, false, "gidiyorum"], ["yemek", "iyor", 0, false, "yiyorum"],
    ["demek", "iyor", 2, false, "diyor"], ["beklemek", "iyor", 0, false, "bekliyorum"], ["anlamak", "iyor", 0, false, "anlıyorum"],
    ["söylemek", "iyor", 1, false, "söylüyorsun"], ["oynamak", "iyor", 5, false, "oynuyorlar"], ["okumak", "iyor", 3, false, "okuyoruz"],
    ["uyumak", "iyor", 2, false, "uyuyor"], ["görmek", "iyor", 4, false, "görüyorsunuz"], ["yardım etmek", "iyor", 0, false, "yardım ediyorum"],
    ["gelmek", "iyor", 0, true, "gelmiyorum"], ["anlamak", "iyor", 0, true, "anlamıyorum"], ["yemek", "iyor", 0, true, "yemiyorum"],
    ["okumak", "iyor", 1, true, "okumuyorsun"], ["gitmek", "iyor", 0, true, "gitmiyorum"], ["içmek", "iyor", 0, true, "içmiyorum"],
    ["gelmek", "di", 0, false, "geldim"], ["gitmek", "di", 0, false, "gittim"], ["yapmak", "di", 1, false, "yaptın"],
    ["görmek", "di", 3, false, "gördük"], ["uyumak", "di", 4, false, "uyudunuz"], ["yemek", "di", 0, false, "yedim"],
    ["içmek", "di", 5, false, "içtiler"], ["gelmek", "di", 0, true, "gelmedim"], ["anlamak", "di", 0, true, "anlamadım"],
    ["yapmak", "di", 3, true, "yapmadık"], ["konuşmak", "di", 3, false, "konuştuk"],
    ["gelmek", "ecek", 0, false, "geleceğim"], ["yapmak", "ecek", 0, false, "yapacağım"], ["gitmek", "ecek", 1, false, "gideceksin"],
    ["yemek", "ecek", 0, false, "yiyeceğim"], ["demek", "ecek", 2, false, "diyecek"], ["okumak", "ecek", 3, false, "okuyacağız"],
    ["beklemek", "ecek", 4, false, "bekleyeceksiniz"], ["gelmek", "ecek", 5, false, "gelecekler"], ["gelmek", "ecek", 0, true, "gelmeyeceğim"],
    ["yapmak", "ecek", 2, true, "yapmayacak"],
    ["gelmek", "ir", 0, false, "gelirim"], ["yapmak", "ir", 0, false, "yaparım"], ["içmek", "ir", 0, false, "içerim"],
    ["almak", "ir", 0, false, "alırım"], ["okumak", "ir", 0, false, "okurum"], ["sevmek", "ir", 0, false, "severim"],
    ["gitmek", "ir", 0, false, "giderim"], ["konuşmak", "ir", 3, false, "konuşuruz"], ["yemek", "ir", 0, false, "yerim"],
    ["görmek", "ir", 1, false, "görürsün"], ["yardım etmek", "ir", 0, false, "yardım ederim"], ["çalışmak", "ir", 0, false, "çalışırım"],
    ["gelmek", "ir", 0, true, "gelmem"], ["yapmak", "ir", 1, true, "yapmazsın"], ["içmek", "ir", 3, true, "içmeyiz"],
    ["yemek", "ir", 2, true, "yemez"], ["almak", "ir", 5, true, "almazlar"], ["sevmek", "ir", 4, true, "sevmezsiniz"],
    ["gelmek", "mis", 0, false, "gelmişim"], ["olmak", "mis", 2, false, "olmuş"], ["gitmek", "mis", 5, false, "gitmişler"],
    ["görmek", "mis", 1, false, "görmüşsün"], ["uyumak", "mis", 0, false, "uyumuşum"], ["gelmek", "mis", 2, true, "gelmemiş"],
    ["gelmek", "ebil", 0, false, "gelebilirim"], ["yapmak", "ebil", 1, false, "yapabilirsin"], ["okumak", "ebil", 0, false, "okuyabilirim"],
    ["yemek", "ebil", 0, false, "yiyebilirim"], ["gitmek", "ebil", 3, false, "gidebiliriz"], ["gelmek", "ebil", 0, true, "gelemem"],
    ["yapmak", "ebil", 0, true, "yapamam"], ["anlamak", "ebil", 2, true, "anlayamaz"], ["gitmek", "ebil", 3, true, "gidemeyiz"],
    ["yemek", "ebil", 0, true, "yiyemem"],
    ["gelmek", "eyim", 0, false, "geleyim"], ["yapmak", "eyim", 0, false, "yapayım"], ["gitmek", "eyim", 3, false, "gidelim"],
    ["yemek", "eyim", 3, false, "yiyelim"], ["okumak", "eyim", 3, false, "okuyalım"], ["yardım etmek", "eyim", 0, false, "yardım edeyim"],
    ["başlamak", "eyim", 3, false, "başlayalım"], ["almak", "eyim", 0, false, "alayım"],
    ["gelmek", "in", 1, false, "gel"], ["gelmek", "in", 4, false, "gelin"], ["oturmak", "in", 4, false, "oturun"],
    ["beklemek", "in", 4, false, "bekleyin"], ["yemek", "in", 4, false, "yiyin"], ["gitmek", "in", 4, false, "gidin"], ["gitmek", "in", 1, false, "git"],
    ["yapmak", "in", 1, true, "yapma"], ["yapmak", "in", 4, true, "yapmayın"], ["okumak", "in", 4, false, "okuyun"],
    ["gitmek", "iste", 0, false, "gitmek istiyorum"], ["yapmak", "iste", 1, false, "yapmak istiyorsun"], ["gelmek", "iste", 0, true, "gelmek istemiyorum"],
  ];
  it.each(t)("%s %s %i neg=%s → %s", (inf, tense, p, neg, out) => expect(verb(inf, { tense, p, neg }).text).toBe(out));

  it.each([
    ["gelmek", "iyor", 1, "geliyor musun"], ["almak", "ir", 4, "alır mısınız"], ["gelmek", "di", 1, "geldin mi"],
    ["yardım etmek", "ebil", 0, "yardım edebilir miyim"], ["yapmak", "eyim", 0, "yapayım mı"], ["gelmek", "ecek", 4, "gelecek misiniz"],
    ["konuşmak", "ir", 4, "konuşur musunuz"], ["gelmek", "iyor", 5, "geliyorlar mı"], ["içmek", "ir", 4, "içer misiniz"],
  ] as [string, "iyor", Person, string][])("%s %s? → %s", (inf, tense, p, out) => expect(textOf(verbQuestion(inf, tense, p))).toBe(out));
});
