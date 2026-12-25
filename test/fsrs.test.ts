import { describe, expect, it } from "vitest";
import { DAY, freshMemo, fromSm2, intervalFor, recall, review } from "../src/learn/fsrs";

describe("memory model", () => {
  it("recall is 90 % after one stability", () => {
    const m = { ...freshMemo(), s: 10, d: 5, last: DAY };
    expect(recall(m, DAY + 10 * DAY)).toBeCloseTo(0.9, 5);
    expect(intervalFor(10)).toBeCloseTo(10, 5);
  });
  it("grows with success and shrinks after a miss", () => {
    let m = review(freshMemo(), 3, DAY);
    expect(m.s).toBeCloseTo(2.3065, 3);
    const first = m.s;
    m = review(m, 3, m.due);
    expect(m.s).toBeGreaterThan(first * 2);
    const missed = review(m, 1, m.due);
    expect(missed.s).toBeLessThan(m.s);
    expect(missed.lapses).toBe(1);
    expect(missed.due - m.due).toBeLessThan(DAY);
  });
  it("easy waits longer than good, good longer than hard", () => {
    const m = review(freshMemo(), 3, DAY);
    const [h, g, e] = ([2, 3, 4] as const).map((x) => review(m, x, m.due).s);
    expect(h).toBeLessThan(g);
    expect(g).toBeLessThan(e);
  });
  it("carries old cards over", () => {
    const m = fromSm2({ due: 20 * DAY, interval: 8, ease: 2.5, reps: 3, lapses: 1 });
    expect(m).toMatchObject({ s: 8, due: 20 * DAY, last: 12 * DAY, reps: 3, lapses: 1 });
    expect(fromSm2({ due: 0, interval: 0, ease: 2.5, reps: 0, lapses: 0 }).due).toBe(0);
  });
});
