import { describe, expect, it } from "vitest";
import { PHRASES } from "../src/content/phrases";
import { STEPS } from "../src/content/steps";
import { applyProof, dreamPrompt, finishDream, toProofread } from "../src/ai";
import { ALL_STEPS, makeExercise, makeTarget, traps } from "../src/learn/exercises";
import { focusRound, grammarMix, pickRule, ruleNeeds } from "../src/learn/session";
import { check, openNight, seal } from "../src/night";
import { daysToVisit, drillOpen, emptyAbout, emptyLog, emptyProfile, emptySkills, newCards, recordRules, ruleTally, skill, starterCards, topicsFirst, wobbles, type AppState } from "../src/state";
import { packDeck, takeNight } from "../src/store";
import { FOLKS, setPeople, usableName } from "../src/tr/lexicon";
import { textOf } from "../src/tr/morph";
import { misspelt } from "../src/tr/verify";

const DAY = 86_400_000;
const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const state = (): AppState => ({ cards: starterCards(), skills: emptySkills(), profile: emptyProfile(), log: emptyLog() });
const slip = (step: "where" | "now", err: "hard" | "harmony", at = Date.now()) => ({ at, kind: "grammar" as const, step, err });

describe("adapting to the slips you make", () => {
  it("tests the rule that broke", () => {
    const r = rnd(7);
    for (let i = 0; i < 40; i++) {
      const e = makeExercise("where", "type", r, "hard");
      expect(e.k === "type" && traps(e.target).has("hard")).toBe(true);
    }
  });
  it("still gives an exercise when a step cannot test the rule", () => {
    for (const id of ALL_STEPS) expect(makeExercise(id, "type", rnd(3), "hard").step).toBe(id);
  });
  it("needs a rule less when the slip is old or the rule holds again", () => {
    const s = state();
    s.log.mistakes = [slip("where", "hard")];
    const now = ruleNeeds(s, "where").get("hard")!;
    s.log.mistakes = [slip("where", "hard", Date.now() - 14 * DAY)];
    expect(ruleNeeds(s, "where").get("hard")!).toBeLessThan(now / 3);
    s.log.mistakes = [slip("where", "hard"), slip("where", "hard")];
    expect(wobbles(s)).toHaveLength(1);
    for (let i = 0; i < 8; i++) recordRules(s.skills, ["hard"]);
    expect(ruleNeeds(s, "where").get("hard")!).toBeLessThan(now);
    expect(wobbles(s)).toHaveLength(0);
  });
  it("carries a shaky rule over to other steps and leaves some choices open", () => {
    const s = state();
    for (let i = 0; i < 6; i++) recordRules(s.skills, ["harmony"], "harmony");
    expect(ruleTally(s.skills, "harmony")).toEqual({ right: 0, n: 6 });
    const r = rnd(5);
    const picks = Array.from({ length: 200 }, () => pickRule(s, "now", Date.now(), r));
    expect(picks.filter((x) => x === "harmony").length).toBeGreaterThan(100);
    expect(picks.filter((x) => !x).length).toBeGreaterThan(40);
  });
  it("builds more of what is shaky into the daily mix", () => {
    const share = (bad: boolean) => {
      const s = state();
      skill(s.skills, "where").learned = 1;
      if (bad) s.log.mistakes = [1, 2, 3].map(() => slip("where", "hard"));
      const t = grammarMix(s, 300, Date.now(), rnd(11)).flatMap((x) => (x.t === "ex" && "target" in x.ex && x.ex.target ? [x.ex.target] : []));
      return t.filter((x) => traps(x).has("hard")).length / t.length;
    };
    expect(share(true)).toBeGreaterThan(share(false) + 0.2);
  });
  it("makes a focus round for every kind of slip", () => {
    for (const e of ["harmony", "order", "meaning", "word", undefined] as const) expect(focusRound("from", e, 6)).toHaveLength(6);
  });
  it("retires gap sentences that sit or do not help", () => {
    const d = { id: "", step: "now" as const, de: "", tr: "", gap: "", wrong: [], why: "" };
    expect([{ ...d, tries: 3, right: 3 }, { ...d, tries: 6, right: 1 }, { ...d, tries: 5, right: 2 }].map(drillOpen)).toEqual([false, false, true]);
  });
});

describe("about you", () => {
  it("counts the days to a visit", () => {
    const at = (visit: string) => daysToVisit({ ...emptyAbout(), visit }, new Date(2026, 11, 25, 23));
    expect([at("2026-12-25"), at("2027-01-01"), at("2026-12-24"), at("")]).toEqual([0, 7, null, null]);
  });
  it("brings visiting words forward before a visit", () => {
    const first = topicsFirst({ ...emptyAbout(), visit: "2027-01-01", likes: ["Kochen"] }, new Date(2026, 11, 25));
    expect(first).toContain("Am Tisch");
    expect(first).toContain(newCards(starterCards().reverse(), undefined, first)[0].topic);
  });
  it("puts real names into the exercises, correctly inflected", () => {
    setPeople(["Elif", "Burak", "x y"]);
    expect(FOLKS.slice(2, 4).map((x) => x.tr)).toEqual(["Elif", "Burak"]);
    const r = rnd(9);
    const seen = new Set(Array.from({ length: 300 }, () => makeTarget("of", r)).flatMap((t) => [t.before.trim(), textOf(t.segs)]));
    expect(seen.has("Elif'in")).toBe(true);
    expect(seen.has("Burak'ın")).toBe(true);
    setPeople([]);
    expect(FOLKS.slice(2, 4).map((x) => x.tr)).toEqual(["Ayşe", "Mehmet"]);
    expect([usableName("Şule"), usableName("Anna Maria"), usableName("Max")]).toEqual([true, false, false]);
  });
});

describe("checking Turkish by rule", () => {
  it("finds broken endings", () => {
    expect(misspelt("Annem mutfakda.")).toEqual({ word: "mutfakda", right: "mutfakta" });
    expect(misspelt("Ben geliyarum")).toBeNull(); // not a harmony slip, left to the proofreader
    expect(misspelt("Çocukler geldi.")?.right).toBe("çocuklar");
    expect(misspelt("Dün geldım.")?.right).toBe("geldim");
  });
  it("never objects to the app's own Turkish", () => {
    const own = [...PHRASES.map((p) => p.tr), ...STEPS.flatMap((s) => s.sentences.map((x) => x.tr))];
    expect(own.map((t) => [t, misspelt(t)]).filter(([, m]) => m)).toEqual([]);
  });
  it("leaves similar real words alone", () => {
    for (const w of ["yapan adam", "yazın", "göre", "evli", "günlük", "alan", "gelen", "evden", "görev", "kapalı", "çaylak", "sevgili", "odun", "tuzlu", "suda", "bilet", "alt", "babacan", "okur", "masal", "içeri", "içinde", "aldatmak", "içten", "günde", "anneanne", "evet", "gözlük", "elmas"])
      expect([w, misspelt(w)]).toEqual([w, null]);
  });
});

describe("dreaming at night", () => {
  const raw = {
    summary: "s", note: "n", level: "A1", targets: ["where"], changes: [], scenarios: [],
    drills: [
      { step: "where", tr: "Annem mutfakta.", gap: "mutfakta", wrong: ["mutfakda"], de: "Mama ist in der Küche.", why: "" },
      { step: "where", tr: "Babam parkda.", gap: "parkda", wrong: ["parkta"], de: "Papa ist im Park.", why: "" },
    ],
    cards: [{ tr: "Az olsun, lütfen.", de: "Nur ein bisschen, bitte.", note: "", topic: "Am Tisch", why: "" }],
  };
  const docs = (over = {}, n = 8) => {
    const s = state();
    s.log.mistakes = Array.from({ length: n }, () => slip("where", "hard"));
    return { deck2: packDeck(s.cards), profile2: { ...s.profile, ...over }, log2: s.log, skills2: s.skills };
  };
  it("drops what breaks a rule, then what the proofreader doubts", () => {
    const p = finishDream(raw as never, state(), 5);
    expect(p.drills.map((d) => d.gap)).toEqual(["mutfakta"]);
    expect(p.dropped).toBe(1);
    expect(toProofread(p)).toHaveLength(2);
    expect(applyProof(p, [{ i: 0, ok: true }, { i: 1, ok: false }])).toMatchObject({ dropped: 2, cards: [], drills: [{ gap: "mutfakta" }] });
    expect(applyProof(p, undefined).drills).toHaveLength(0);
  });
  it("tells Claude about the people and the visit", () => {
    const s = state();
    s.profile.about = { at: 1, family: [{ role: "Vater", name: "Hasan" }], likes: ["Fußball"], visit: "" };
    expect(dreamPrompt(s)).toMatch(/Vater Hasan[\s\S]*Fußball/);
  });
  it("skips when there is nothing to do", async () => {
    expect((await openNight({})).skip).toMatch(/not opened/);
    expect((await openNight(docs({}, 1))).skip).toMatch(/too little/);
    expect((await openNight(docs({ pending: { at: 1, cards: [] } }))).skip).toMatch(/waiting/);
    expect((await openNight(docs())).skip).toBeNull();
  });
  it("arrives in the app once", async () => {
    const { S } = await openNight(docs());
    const at = Date.now();
    const night = JSON.parse(JSON.stringify(seal(check(S, raw, at).proposal, [{ i: 0, ok: true }, { i: 1, ok: true }])));
    const p = emptyProfile();
    expect(takeNight(p, night)).toBe(true);
    expect(p).toMatchObject({ lastDream: at, pending: { drills: [{ gap: "mutfakta" }], cards: [{ tr: "Az olsun, lütfen." }] } });
    p.pending = null;
    expect(takeNight(p, night)).toBe(false);
    expect(takeNight({ ...emptyProfile(), pending: { ...S.profile.pending } as never }, night)).toBe(false);
  });
});
