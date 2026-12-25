// FSRS-6 memory model (open-spaced-repetition), default weights. It estimates how likely
// you still know something today and picks the next date so that chance stays near 90 %.

export type Grade = 1 | 2 | 3 | 4; // again, hard, good, easy

export interface Memo {
  /** Stability in days: after this long, recall has dropped to 90 %. */
  s: number;
  /** Difficulty 1–10. */
  d: number;
  /** Last review, epoch ms. 0 = never. */
  last: number;
  /** Next review, epoch ms. 0 = new. */
  due: number;
  reps: number;
  lapses: number;
}

export const DAY = 86_400_000;
const MIN = 60_000;
const W = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483,
  0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
];
const DECAY = -W[20];
const FACTOR = Math.pow(0.9, 1 / DECAY) - 1;
const RETENTION = 0.9;
const MAX_DAYS = 365;

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const d0 = (g: Grade) => W[4] - Math.exp(W[5] * (g - 1)) + 1;

export const freshMemo = (): Memo => ({ s: 0, d: 0, last: 0, due: 0, reps: 0, lapses: 0 });

/** Chance of still knowing it now, 0–1. */
export function recall(m: Memo, now = Date.now()): number {
  if (!m.last || !m.s) return 0;
  const t = Math.max(0, now - m.last) / DAY;
  return Math.pow(1 + (FACTOR * t) / m.s, DECAY);
}

export const intervalFor = (s: number) =>
  clamp((s / FACTOR) * (Math.pow(RETENTION, 1 / DECAY) - 1), 0.5, MAX_DAYS);

export function review(m: Memo, g: Grade, now = Date.now()): Memo {
  let { s, d } = m;
  if (!m.last) {
    s = W[g - 1];
    d = clamp(d0(g), 1, 10);
  } else {
    const r = recall(m, now);
    const sameDay = now - m.last < DAY / 2;
    const nd = d + ((-W[6] * (g - 3)) * (10 - d)) / 9;
    const next = clamp(W[7] * d0(4) + (1 - W[7]) * nd, 1, 10);
    if (sameDay) {
      const inc = Math.exp(W[17] * (g - 3 + W[18])) * Math.pow(s, -W[19]);
      s = s * (g >= 2 ? Math.max(1, inc) : inc);
    } else if (g === 1) {
      const forget = W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r));
      s = Math.min(forget, s / Math.exp(W[17] * W[18]));
    } else {
      const gain = Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1);
      s = s * (1 + gain * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
    }
    d = next;
  }
  s = clamp(s, 0.05, 3650);
  const due = g === 1 ? now + 10 * MIN : now + intervalFor(s) * DAY;
  return { s: +s.toFixed(4), d: +d.toFixed(3), last: now, due: Math.round(due), reps: m.reps + 1, lapses: m.lapses + (g === 1 ? 1 : 0) };
}

/** Turn an old SM-2 card (interval in days, ease 1.3–3) into an FSRS memory. */
export function fromSm2(c: { due: number; interval: number; ease: number; reps: number; lapses: number }): Memo {
  if (!c.due) return freshMemo();
  const s = Math.max(0.3, c.interval);
  const d = clamp(11 - (c.ease - 1.3) * 5, 1, 10);
  return { s, d, last: c.due - c.interval * DAY, due: c.due, reps: Math.max(1, c.reps), lapses: c.lapses };
}
