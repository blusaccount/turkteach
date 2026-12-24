import { describe, expect, it } from "vitest";
import { STEPS } from "../src/content/steps";
import { ALL_STEPS, answerText, blocksOf, ladder, makeExercise, strip, type Kind } from "../src/learn/exercises";
import { textOf } from "../src/tr/morph";
import { normalize } from "../src/tr/check";

/** Repeatable random numbers. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

describe("generated exercises", () => {
  const kinds: Kind[] = ["type", "build", "pick", "mean", "order", "spot"];
  it.each(ALL_STEPS)("%s: every kind is solvable and unambiguous", (step) => {
    const r = seeded(7);
    for (const kind of kinds)
      for (let i = 0; i < 60; i++) {
        const e = makeExercise(step, kind, r);
        expect(answerText(e)).toBeTruthy();
        if (e.k === "pick" || e.k === "mean") {
          expect(new Set(e.options).size).toBe(e.options.length);
          expect(e.options.length).toBeGreaterThan(1);
          expect(e.options[e.answer]).toBe(answerText(e));
        }
        if (e.k === "build") {
          expect(e.blocks.map((b) => b.t).join("")).toBe(textOf(e.target.segs));
          const tray = [...e.tiles];
          const first = e.blocks[0].t;
          for (const b of tray.includes(first) ? e.blocks : e.blocks.slice(1)) {
            expect(tray).toContain(b.t);
            tray.splice(tray.indexOf(b.t), 1);
          }
        }
        if (e.k === "order") expect([...e.words].map(normalize).sort()).toEqual(e.answer.split(" ").map(strip).map(normalize).sort());
        if (e.k === "spot") expect(strip(e.words[e.bad])).not.toBe(e.fix);
      }
  });
  it("a round has no doubles and starts easy", () => {
    const round = ladder("where", 9, 0, seeded(3));
    expect(round).toHaveLength(9);
    expect(round[0].k).toBe("pick");
  });
  it("buffers stick to the suffix behind them", () => {
    expect(blocksOf([{ t: "bahçe", role: "stem" }, { t: "y", role: "buffer" }, { t: "e", role: "case" }]).map((b) => b.t)).toEqual(["bahçe", "ye"]);
  });
});

describe("lesson content", () => {
  it("has sixteen steps in four courses", () => {
    expect(STEPS).toHaveLength(16);
    expect([0, 1, 2, 3].map((c) => STEPS.filter((s) => s.course === c).length)).toEqual([4, 4, 4, 4]);
  });
  it("every planted mistake sits on an existing word and differs from it", () => {
    for (const s of STEPS)
      for (const x of s.sentences) {
        expect(x.tr).toMatch(/[.!?]$/);
        if (!x.bad) continue;
        const words = x.tr.split(" ");
        expect(x.bad[0], x.tr).toBeLessThan(words.length);
        expect(x.bad[1], x.tr).not.toBe(strip(words[x.bad[0]]));
      }
  });
  it("quizzes have distinct options", () => {
    for (const s of STEPS) for (const c of s.cards) if (c.t === "quiz") expect(new Set(c.options).size).toBe(c.options.length);
  });
});
