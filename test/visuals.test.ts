import { describe, expect, it } from "vitest";
import { ALT, VISUALS, type SceneArt, type Visual } from "../src/content/visuals";
import { STEPS } from "../src/content/steps";
import { ALL_STEPS, makePicture, makeTarget } from "../src/learn/exercises";
import { check, diagnose } from "../src/tr/check";
import { be, noun, textOf, verb } from "../src/tr/morph";
import { nounOf, PLACES } from "../src/tr/lexicon";
import { meaningOf, slipAt } from "../src/ui/scenes/why";

const all = Object.entries(VISUALS) as [string, Visual][];
const plain = (b = "") => b.replace(/:(plural|poss|case|neg|tense|mood|person|ask|buffer)/g, "").replace(/\|/g, "");

describe("moving pictures", () => {
  it.each(all)("%s: every task has its answer and every state a description", (_, v) => {
    const keys = v.options.map((x) => x.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(v.missions.length).toBeGreaterThan(0);
    const alt = ALT[v.art as SceneArt];
    for (const m of v.missions) {
      expect(keys).toContain(m.want);
      expect(m.tr ?? v.options.find((x) => x.key === m.want)!.tr).toBeTruthy();
      if (m.show) expect(alt).toHaveProperty(m.show);
    }
    if (alt) {
      expect(alt).toHaveProperty(v.start ?? "none");
      if (!v.missions.some((m) => m.show)) for (const k of keys) expect(alt).toHaveProperty(k);
    }
  });
  it("every lesson has at least one, and none is left over", () => {
    const used = new Set(STEPS.flatMap((s) => s.cards.flatMap((c) => (c.t === "see" ? [c.vis as string] : []))));
    for (const s of STEPS) expect(s.cards.some((c) => c.t === "see"), s.id).toBe(true);
    expect([...used].sort()).toEqual(all.map(([k]) => k).sort());
  });
  it("shows the forms the word builder makes", () => {
    const tr = (id: keyof typeof VISUALS, key: string) => plain((VISUALS[id] as Visual).options.find((x) => x.key === key)!.tr);
    const sol = (id: keyof typeof VISUALS) => (VISUALS[id] as Visual).missions.map((m) => plain(m.tr));
    const n = (t: string) => nounOf(t);
    const place = (t: string) => PLACES.find((p) => p.text === t)!;
    expect(sol("sky")).toEqual(["göz", "çocuk", "elma"].map((x) => noun(n(x), { plural: true }).text));
    expect(sol("mouth")).toEqual(["yorgun", "üzgün", "hazır"].map((x) => be({ text: x }, 0).text));
    expect(sol("mouthObject")).toEqual(["göz", "tuz", "ev"].map((x) => noun({ text: x }, { case: "acc" }).text));
    expect(sol("shell")).toEqual(["park", "balkon", "otobüs"].map((x) => noun(place(x), { case: "loc" }).text));
    expect(sol("melt")).toEqual([noun({ text: "dolap", soft: true }, { case: "dat" }).text, noun({ text: "mutfak", soft: true }, { case: "dat" }).text, noun(n("ağaç"), { case: "dat" }).text]);
    expect(sol("bridge")).toEqual(["bahçe", "okul"].map((x) => noun(place(x), { case: "dat" }).text));
    (["ben", "sen", "o", "biz", "siz"] as const).forEach((w, i) => {
      const p = i as 0 | 1 | 2 | 3 | 4;
      expect(tr("peopleBe", w)).toBe(be({ text: "yorgun" }, p).text);
      expect(tr("peopleMine", w)).toBe(noun(n("ev"), { poss: p }).text);
      expect(tr("peoplePast", w)).toBe(verb("gelmek", { tense: "di", p }).text);
    });
    expect(tr("teaAlways", "di")).toBe(verb("içmek", { tense: "di", p: 0 }).text);
    expect(tr("teaAlways", "iyor")).toBe(verb("içmek", { tense: "iyor", p: 0 }).text);
    expect(tr("teaNow", "miyor")).toBe(verb("içmek", { tense: "iyor", p: 0, neg: true }).text);
    expect(tr("teaAlways", "ecek")).toBe(verb("içmek", { tense: "ecek", p: 0 }).text);
    expect(tr("teaAlways", "ir")).toBe(verb("içmek", { tense: "ir", p: 0 }).text);
    expect(tr("gate", "want")).toBe(verb("gelmek", { tense: "iste", p: 0 }).text);
    expect(tr("gate", "can")).toBe(verb("gelmek", { tense: "ebil", p: 0 }).text);
    expect(tr("gate", "cannot")).toBe(verb("gelmek", { tense: "ebil", p: 0, neg: true }).text);
    expect(tr("peopleLets", "ben")).toBe(verb("gitmek", { tense: "eyim", p: 0 }).text);
    expect(tr("peopleLets", "biz")).toBe(verb("gitmek", { tense: "eyim", p: 3 }).text);
    expect(tr("peopleLets", "siz")).toBe(verb("gitmek", { tense: "in", p: 4 }).text);
  });
  it("picture questions have one right answer and a drawn state", () => {
    let n = 0;
    for (const step of ALL_STEPS)
      for (let i = 0; i < 80; i++) {
        const e = makePicture(step);
        if (e?.k !== "see") continue;
        n++;
        expect(new Set(e.options).size).toBe(e.options.length);
        expect(e.answer).toBeGreaterThanOrEqual(0);
        expect(ALT[e.pic.art]).toHaveProperty(e.pic.state);
      }
    expect(n).toBeGreaterThan(700);
  });
});

describe("the picture after a mistake", () => {
  const t = (step: "from" | "object", base: string, w: ReturnType<typeof noun>) => ({ step, cue: "", before: "Ben ", after: " x.", base, segs: w.segs, rules: [], wrong: [] });
  it("sets what was said against what was meant", () => {
    const eve = t("from", "ev", noun(nounOf("ev"), { case: "dat" }));
    expect(meaningOf(eve, "evde")).toMatchObject({ meant: { state: "e" }, said: { state: "de" } });
    expect(meaningOf(eve, "evden")).toMatchObject({ said: { state: "den" } });
    const kitabi = t("object", "kitap", noun(nounOf("kitap"), { case: "acc" }));
    expect(meaningOf(kitabi, "kitap")).toMatchObject({ meant: { state: "this" }, said: { state: "any" } });
  });
  it("points at the letter that broke", () => {
    const okula = t("from", "okul", noun({ text: "okul" }, { case: "dat" }));
    expect(diagnose("okule", okula.segs)).toBe("harmony");
    expect(slipAt("okule", okula)).toMatchObject({ host: "okul", letter: "a", role: "case" });
    const kitabi = t("object", "kitap", noun(nounOf("kitap"), { case: "acc" }));
    expect(slipAt("kitapı", kitabi)).toMatchObject({ host: "kita", letter: "b" });
  });
  it("never trips over any answer", () => {
    for (const step of ALL_STEPS)
      for (let i = 0; i < 60; i++) {
        const x = makeTarget(step);
        for (const g of ["", "x", x.base, textOf(x.segs) + "a", ...x.wrong]) {
          if (check(g || "-", textOf(x.segs)) === "right") continue;
          expect(() => (slipAt(g, x), meaningOf(x, g))).not.toThrow();
        }
      }
  });
});
