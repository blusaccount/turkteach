import { describe, expect, it } from "vitest";
import { PHRASES } from "../src/content/phrases";
import { ALL_STEPS, makeExercise, makeTarget, type Target } from "../src/learn/exercises";
import { whyWrong } from "../src/learn/why";
import { diagnose } from "../src/tr/check";
import { nounOf, owned, PLACES } from "../src/tr/lexicon";
import { noun, textOf, verb, type Word } from "../src/tr/morph";

const target = (step: Target["step"], before: string, base: string, w: Word, after = "", wrong: string[] = []): Target => ({ step, cue: "", before, after, base, segs: w.segs, rules: w.rules, wrong });
const why = (t: Target, given: string) => whyWrong(t, given, diagnose(given, t.segs));
const place = (text: string) => PLACES.find((p) => p.text === text)!;

describe("explaining a wrong answer", () => {
  it("names the vowel that decides", () => {
    expect(why(target("plural", "", "çocuk", noun({ text: "çocuk" }, { plural: true })), "çocukler")).toBe("Nach u kommt a: çocuklar.");
  });
  it("says what the place asks for", () => {
    const t = target("from", "Ben ", "okul", noun(place("okul"), { case: "dat" }), " gidiyorum.");
    expect(why(t, "okulda")).toBe("Wohin? Dann -a.");
    expect(why(target("where", "Babam ", "park", noun(place("park"), { case: "loc" })), "parkda")).toBe("k ist hart, also t: parkta.");
  });
  it("tells a wrong ending from a wrong vowel", () => {
    const t = target("from", "Ben ", "annem", noun({ text: "annem" }, { case: "dat" }), " yardım ediyorum.");
    expect(diagnose("annemi", t.segs)).toBe("suffix");
    expect(why(t, "annemi")).toBe("Wem? yardım etmek braucht -e.");
    expect(diagnose("annema", t.segs)).toBe("harmony");
  });
  it("points at the person, also when the stem looks different", () => {
    const t = target("future", "Siz ", "yazmak", verb("yazmak", { tense: "ecek", p: 4 }), ".", ["yazacağız"]);
    expect(why(t, "yazacağız")).toBe("Für „Sie“ kommt am Ende -sınız.");
    expect(why(target("now", "O ", "gelmek", verb("gelmek", { tense: "iyor", p: 2 })), "geliyorum")).toBe("Bei er/sie kommt keine Endung für die Person.");
  });
  it("explains -er and -ir by the length of the verb", () => {
    expect(why(target("polite", "O ", "gelmek", verb("gelmek", { tense: "ir", p: 2 })), "geler")).toBe("gel ist eine Ausnahme: gelir.");
    expect(why(target("polite", "O ", "konuşmak", verb("konuşmak", { tense: "ir", p: 2 })), "konuşar")).toContain("Mehrere Silben");
  });
  it("has a reason for every wrong option of every step", () => {
    for (const step of ALL_STEPS) {
      if (step === "talk") continue;
      for (let i = 0; i < 300; i++) {
        const e = makeExercise(step, "pick");
        if (e.k !== "pick" || !e.target) continue;
        for (const o of e.options) {
          if (o === textOf(e.target.segs)) continue;
          const text = why(e.target, o);
          expect(text, `${e.target.before}${o}`).toBeTruthy();
          expect(text).not.toMatch(/-[.,:]|undefined|--/);
        }
      }
    }
  });
});

describe("German prompts", () => {
  it("says who owns what", () => {
    expect(owned(nounOf("ev"), "meine große Schwester")).toBe("das Haus meiner großen Schwester");
    expect(owned(nounOf("araba"), "mein Vater")).toBe("das Auto meines Vaters");
    expect(owned(nounOf("ev"), "Ayşe")).toBe("Ayşes Haus");
    expect(owned(nounOf("ev"), "Deniz")).toBe("das Haus von Deniz");
  });
  it("never leaves a hole or a broken article", () => {
    for (const step of ALL_STEPS) for (let i = 0; i < 300; i++) expect(makeTarget(step).cue).not.toMatch(/undefined|false| {2}|kein\/e Studierende|kein\/e Deutsche\.| [.!?]/);
  });
  it("keeps the ids of reworded cards, so progress survives", () => {
    const ids = PHRASES.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ["teşekkür-ederim", "futbol-seviyor-musunuz-hangi-takımı-tutuyorsunuz"]) expect(ids).toContain(id);
  });
});
