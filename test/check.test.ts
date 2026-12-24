import { describe, expect, it } from "vitest";
import { check, diagnose, distractors } from "../src/tr/check";
import { noun, verb, type Seg } from "../src/tr/morph";

describe("checking answers", () => {
  it("ignores case, punctuation and spacing", () => {
    expect(check("  merhaba ", "Merhaba!")).toBe("right");
    expect(check("Teşekkür ederim", "Teşekkür ederim.")).toBe("right");
  });
  it("accepts either side of a slash", () => expect(check("baba", "anne / baba")).toBe("right"));
  it("calls missing Turkish letters almost", () => {
    expect(check("tesekkur ederim", "Teşekkür ederim.")).toBe("almost");
    expect(check("tesekur ederim", "Teşekkür ederim.")).toBe("almost");
  });
  it("is strict in grammar, but forgives an apostrophe", () => {
    expect(check("kitabi", "kitabı", { strict: true })).toBe("wrong");
    expect(check("Ayşenin", "Ayşe'nin", { strict: true })).toBe("almost");
  });
  it("rejects wrong and empty answers", () => {
    expect(check("hoşça kal", "Merhaba!")).toBe("wrong");
    expect(check("", "Merhaba!")).toBe("wrong");
  });
});

describe("naming the broken rule", () => {
  const kitap = noun({ text: "kitap", soft: true }, { case: "acc" }).segs;
  const mutfakta = noun({ text: "mutfak", soft: true }, { case: "loc" }).segs;
  const araba = noun({ text: "araba" }, { case: "acc" }).segs;
  const geliyorum = verb("gelmek", { tense: "iyor", p: 0 }).segs;
  it.each([
    ["kitabi", kitap, "harmony"],
    ["kitapı", kitap, "soft"],
    ["kitap", kitap, "missing"],
    ["mutfakda", mutfakta, "hard"],
    ["mutfakte", mutfakta, "harmony"],
    ["mutfaktan", mutfakta, "suffix"],
    ["arabaı", araba, "buffer"],
    ["geliyorsun", geliyorum, "person"],
    ["evde", geliyorum, "word"],
    ["çocuklar", noun({ text: "arkadaş" }, { plural: true }).segs, "word"],
    ["gorüyorum", verb("görmek", { tense: "iyor", p: 0 }).segs, "letters"],
  ] as [string, Seg[], string][])("%s → %3$s", (given, target, err) => expect(diagnose(given, target)).toBe(err));
});

describe("wrong tiles", () => {
  it("offers the other harmonies and d/t", () => {
    expect(distractors("ev", "de").sort()).toEqual(["da", "ta", "te"]);
    expect(distractors("ev", "im").sort()).toEqual(["um", "ım", "üm"].sort());
  });
  it("never bends -yor or -bil", () => {
    expect(distractors("gel", "iyor").every((x) => x.endsWith("yor"))).toBe(true);
    expect(distractors("gel", "ebil")).toEqual(["abil"]);
  });
  it("offers -ar next to -ir", () => expect(distractors("yap", "ar")).toContain("ır"));
});
