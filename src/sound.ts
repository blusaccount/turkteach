// All sounds of the app, made on the spot with Web Audio: no files to load. They come from the
// table the app is about: tea glasses, wood, cloth, a plucked saz, a darbuka. Everything is tuned
// to D, so sounds that overlap still fit together.

// ------------------------------------------------------------------ instruments

/** Where a sound is drawn: a context, an output, and the moment it starts. */
interface Pen {
  c: BaseAudioContext;
  out: AudioNode;
  t: number;
}

const D5 = 587.33;
/** Semitones above D5. */
const st = (n: number) => D5 * 2 ** (n / 12);
/** D major pentatonic: any two notes sound good together. */
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19];
const step = (n: number) => st(PENTA[Math.max(0, Math.min(PENTA.length - 1, n))]);

/** Fast attack, then a natural decay to silence. */
function env(p: Pen, at: number, gain: number, dur: number, attack = 0.003): GainNode {
  const g = p.c.createGain();
  const t = p.t + at;
  g.gain.value = 0; // a source can start a fraction of a sample early, which would click at full volume
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
  g.connect(p.out);
  return g;
}

function tone(p: Pen, f: number, at: number, dur: number, gain: number, o: { to?: number; type?: OscillatorType; attack?: number } = {}) {
  const osc = p.c.createOscillator();
  const t = p.t + at;
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  osc.connect(env(p, at, gain, dur, o.attack));
  osc.start(t);
  osc.stop(t + dur + (o.attack ?? 0.003) + 0.02);
}

const made = new Map<string, AudioBuffer>();
function buffer(c: BaseAudioContext, key: string, seconds: number, fill: (d: Float32Array, rate: number) => void): AudioBuffer {
  const id = `${key}@${c.sampleRate}`;
  let b = made.get(id);
  if (!b) {
    b = c.createBuffer(1, Math.ceil(seconds * c.sampleRate), c.sampleRate);
    fill(b.getChannelData(0), c.sampleRate);
    made.set(id, b);
  }
  return b;
}

/** Filtered noise: cloth, paper, pouring. The filter glides from `f` to `to`. */
function noise(p: Pen, f: number, to: number, at: number, dur: number, gain: number, o: { q?: number; attack?: number; type?: BiquadFilterType } = {}) {
  const src = p.c.createBufferSource();
  src.buffer = buffer(p.c, "noise", 2, (d) => d.forEach((_, i) => (d[i] = Math.random() * 2 - 1)));
  const flt = p.c.createBiquadFilter();
  const t = p.t + at;
  flt.type = o.type ?? "bandpass";
  flt.Q.value = o.q ?? 1;
  flt.frequency.setValueAtTime(f, t);
  flt.frequency.exponentialRampToValueAtTime(to, t + dur);
  src.connect(flt).connect(env(p, at, gain * 2, dur, o.attack));
  src.start(t, Math.random() * 0.5, dur + (o.attack ?? 0) + 0.05);
}

/** A plucked string (Karplus-Strong), close to a saz. */
function pluck(p: Pen, f: number, at: number, gain: number, dur = 0.7) {
  const src = p.c.createBufferSource();
  src.buffer = buffer(p.c, `pluck${f.toFixed(1)}`, 1.2, (d, rate) => {
    const n = Math.round(rate / f);
    const line = Float32Array.from({ length: n }, () => Math.random() * 2 - 1);
    // Softer pick: smooth the burst once before it starts to ring.
    for (let i = 1; i < n; i++) line[i] = (line[i] + line[i - 1]) / 2;
    // Without its average the string doesn't thump; the same peak every time keeps notes equally loud.
    const mean = line.reduce((a, b) => a + b, 0) / n;
    const peak = Math.max(...line.map((x) => Math.abs(x - mean)));
    line.forEach((x, i) => (line[i] = (x - mean) / peak));
    const loss = 0.5 ** (1 / (f * 0.22));
    for (let i = 0; i < d.length; i++) {
      const k = i % n;
      d[i] = line[k];
      line[k] = loss * (0.5 * line[k] + 0.5 * line[(k + 1) % n]);
    }
  });
  // The rounded string length detunes high notes; the playback rate puts it right.
  const n = Math.round(p.c.sampleRate / f);
  src.playbackRate.value = (f * (n - 0.5)) / p.c.sampleRate;
  src.connect(env(p, at, gain, dur, 0.002));
  src.start(p.t + at);
  src.stop(p.t + at + dur + 0.05);
}

/** A spoon against a tea glass: a few partials that don't line up, the high ones gone first. */
function glass(p: Pen, f: number, at: number, gain: number, dur = 0.5) {
  tone(p, f, at, dur, gain, { attack: 0.001 });
  tone(p, f * 2.76, at, dur * 0.45, gain * 0.4, { attack: 0.001 });
  tone(p, f * 5.4, at, dur * 0.18, gain * 0.18, { attack: 0.001 });
}

/** A knuckle or a tile on wood. */
function wood(p: Pen, f: number, at: number, gain: number, dur = 0.06) {
  tone(p, f * 1.5, at, dur, gain * 2, { to: f, attack: 0.001 });
  // The click on top is what small phone speakers can play.
  noise(p, f * 4, f * 3, at, 0.022, gain * 2.6, { q: 1.2, attack: 0.001 });
}

const dum = (p: Pen, at: number, gain: number) => tone(p, 170, at, 0.24, gain, { to: 82, attack: 0.002 });
const tek = (p: Pen, at: number, gain: number) => {
  noise(p, 3400, 2600, at, 0.05, gain, { q: 1.6, attack: 0.001 });
  tone(p, 520, at, 0.05, gain * 0.6, { to: 430, attack: 0.001 });
};

// ------------------------------------------------------------------ the sounds

/** `n` moves a sound along its scale: the nth tab, the nth tile, the length of a streak. */
type Draw = (p: Pen, n: number) => void;

export const SOUNDS = {
  // moving around
  tap: (p) => wood(p, 420, 0, 0.16, 0.045),
  key: (p, n) => wood(p, 620 + n * 35, 0, 0.11, 0.03),
  tab: (p, n) => {
    wood(p, 340, 0, 0.1, 0.04);
    pluck(p, step(n) / 2, 0, 0.24, 0.32);
  },
  back: (p) => {
    wood(p, 330, 0, 0.13, 0.05);
    wood(p, 250, 0.055, 0.1, 0.05);
  },
  open: (p) => noise(p, 500, 2100, 0, 0.17, 0.13, { q: 0.8, attack: 0.03 }),
  close: (p) => noise(p, 1900, 420, 0, 0.15, 0.11, { q: 0.8, attack: 0.015 }),
  unfold: (p) => {
    wood(p, 440, 0, 0.1, 0.03);
    noise(p, 900, 2400, 0.01, 0.08, 0.07, { attack: 0.01 });
  },
  fold: (p) => {
    noise(p, 2200, 800, 0, 0.07, 0.07, { attack: 0.005 });
    wood(p, 330, 0.05, 0.1, 0.03);
  },
  swish: (p, n) => {
    noise(p, 700, 2600, 0, 0.2, 0.12, { q: 0.7, attack: 0.05 });
    pluck(p, step(n) / 2, 0.05, 0.16, 0.3);
  },
  next: (p) => {
    noise(p, 1400, 3200, 0, 0.09, 0.08, { attack: 0.015 });
    wood(p, 480, 0.02, 0.09, 0.035);
  },
  on: (p) => {
    wood(p, 480, 0, 0.12, 0.03);
    tone(p, st(0), 0.03, 0.12, 0.09);
    tone(p, st(7), 0.09, 0.16, 0.09);
  },
  off: (p) => {
    wood(p, 380, 0, 0.12, 0.03);
    tone(p, st(7), 0.03, 0.1, 0.07);
    tone(p, st(0), 0.09, 0.16, 0.07);
  },
  plate: (p, n) => glass(p, step(n) * 2, 0, 0.09, 0.38),
  knock: (p) => {
    wood(p, 210, 0, 0.2, 0.09);
    wood(p, 215, 0.15, 0.16, 0.09);
  },

  // answering
  place: (p, n) => {
    wood(p, 500, 0, 0.17, 0.04);
    pluck(p, step(n) / 2, 0.01, 0.17, 0.22);
  },
  lift: (p) => {
    wood(p, 560, 0, 0.1, 0.03);
    noise(p, 1200, 2600, 0, 0.06, 0.06, { attack: 0.01 });
  },
  nudge: (p) => {
    wood(p, 240, 0, 0.18, 0.05);
    wood(p, 240, 0.08, 0.14, 0.05);
  },
  right: (p, n) => {
    pluck(p, step(n), 0, 0.3, 0.4);
    pluck(p, step(n + 2), 0.075, 0.34, 0.6);
    glass(p, step(n + 2) * 2, 0.08, 0.045, 0.4);
  },
  almost: (p) => {
    pluck(p, st(0), 0, 0.28, 0.35);
    pluck(p, st(2), 0.09, 0.26, 0.5);
  },
  // Low and soft: a slip is information, not a punishment.
  wrong: (p) => {
    pluck(p, st(-8), 0, 0.22, 0.3);
    pluck(p, st(-12), 0.11, 0.24, 0.5);
    dum(p, 0.11, 0.14);
  },
  streak: (p) => {
    dum(p, 0, 0.3);
    tek(p, 0.11, 0.13);
    tek(p, 0.19, 0.1);
    dum(p, 0.27, 0.26);
    tek(p, 0.38, 0.15);
  },

  // rounds
  start: (p) => {
    dum(p, 0, 0.26);
    tek(p, 0.12, 0.11);
    pluck(p, st(-12), 0.02, 0.24, 0.5);
    pluck(p, st(-5), 0.12, 0.26, 0.5);
    pluck(p, st(0), 0.22, 0.3, 0.7);
  },
  done: (p) => {
    [-5, 0, 4, 7].forEach((n, i) => pluck(p, st(n), i * 0.09, 0.28, 0.8));
    glass(p, st(12), 0.3, 0.09, 0.8);
  },
  soso: (p) => {
    [0, -3, -5].forEach((n, i) => pluck(p, st(n), i * 0.14, 0.27, 0.6));
  },
  // A run in hicaz, the scale with the wide step in the middle, home to D.
  learned: (p) => {
    [-12, -11, -8, -7, -5].forEach((n, i) => pluck(p, st(n), i * 0.085, 0.28, 0.4));
    [0, 0, 0].forEach((n, i) => pluck(p, st(n), 0.46 + i * 0.07, 0.24, 0.35));
    [-12, -5, 0].forEach((n) => pluck(p, st(n), 0.7, 0.26, 1.1));
    dum(p, 0, 0.24);
    tek(p, 0.255, 0.12);
    dum(p, 0.7, 0.3);
    glass(p, st(12), 0.72, 0.1, 1);
    glass(p, st(19), 0.84, 0.06, 0.9);
  },
  record: (p) => {
    [0, 1, 4, 5, 7, 12].forEach((n, i) => pluck(p, st(n - 5), i * 0.07, 0.28, 0.45));
    [7, 4, 0].forEach((n) => pluck(p, st(n - 5), 0.5, 0.22, 1));
    [0, 0.17, 0.35, 0.5].forEach((t) => dum(p, t, 0.24));
    [0.09, 0.26, 0.43].forEach((t) => tek(p, t, 0.12));
    glass(p, st(14), 0.52, 0.09, 0.9);
  },
  // The pitch rises as the glass fills up.
  pour: (p) => {
    noise(p, 520, 1500, 0, 0.8, 0.12, { q: 3.5, attack: 0.12 });
    for (let i = 0; i < 9; i++) tone(p, 420 + i * 75 + Math.random() * 90, 0.08 + i * 0.085 + Math.random() * 0.03, 0.05, 0.05, { to: 700 + i * 95, attack: 0.008 });
    glass(p, st(17), 1.0, 0.08, 0.6);
    glass(p, st(17) * 1.01, 1.12, 0.05, 0.5);
  },
  cup: (p) => {
    noise(p, 700, 1700, 0, 0.12, 0.09, { attack: 0.04 });
    wood(p, 760, 0.14, 0.11, 0.05);
    glass(p, 1320, 0.14, 0.07, 0.18);
    [0, 4, 7, 12, 16].forEach((n, i) => tone(p, st(n), 0.34 + i * 0.07, 0.5, 0.045, { attack: 0.02 }));
  },
  tick: (p, n) => wood(p, n % 2 ? 760 : 900, 0, 0.13, 0.03),
  timeup: (p) => {
    glass(p, st(5), 0, 0.14, 1);
    glass(p, st(0), 0.16, 0.13, 1.1);
  },

  // talking and collecting
  send: (p) => {
    noise(p, 800, 3000, 0, 0.13, 0.1, { attack: 0.03 });
    tone(p, st(0), 0.02, 0.1, 0.08, { to: st(7) });
  },
  message: (p) => {
    tone(p, st(4), 0, 0.14, 0.12, { attack: 0.006 });
    tone(p, st(9), 0.09, 0.24, 0.12, { attack: 0.006 });
  },
  mission: (p) => {
    [0, 4, 7].forEach((n, i) => pluck(p, st(n), i * 0.07, 0.27, 0.6));
    tek(p, 0.14, 0.1);
    glass(p, st(12), 0.15, 0.07, 0.6);
  },
  fix: (p) => {
    pluck(p, st(2), 0, 0.2, 0.3);
    pluck(p, st(0), 0.1, 0.2, 0.4);
  },
  card: (p) => {
    noise(p, 2600, 1100, 0, 0.09, 0.12, { attack: 0.01 });
    wood(p, 420, 0.08, 0.16, 0.04);
    glass(p, st(12), 0.1, 0.05, 0.35);
  },
  drop: (p) => {
    noise(p, 1600, 350, 0, 0.18, 0.13, { attack: 0.01 });
    wood(p, 190, 0.13, 0.12, 0.07);
  },
  note: (p) => glass(p, st(7), 0, 0.09, 0.4),
  error: (p) => {
    tone(p, st(-5), 0, 0.13, 0.13, { type: "triangle" });
    tone(p, st(-9), 0.12, 0.22, 0.13, { type: "triangle" });
  },

  // Claude at work
  scan: (p) => {
    tone(p, 300, 0, 0.55, 0.06, { to: 1500, attack: 0.06 });
    noise(p, 900, 4200, 0, 0.5, 0.06, { q: 4, attack: 0.1 });
  },
  reveal: (p) => [0, 4, 7, 12].forEach((n, i) => glass(p, st(n), i * 0.055, 0.07, 0.45)),
  dream: (p) => [-12, -5, 2, 4, 9, 14].forEach((n, i) => tone(p, st(n), i * 0.13, 0.9, 0.075, { attack: 0.08 })),
  accept: (p) => {
    [-5, 0, 7].forEach((n, i) => tone(p, st(n), i * 0.08, 0.6, 0.08, { attack: 0.02 }));
    glass(p, st(12), 0.24, 0.07, 0.7);
  },
} satisfies Record<string, Draw>;

export type SoundName = keyof typeof SOUNDS;

// ------------------------------------------------------------------ playing

/** Everything runs through a little room and a limiter, so it blends and never clips. */
export function output(c: BaseAudioContext): AudioNode {
  const input = c.createGain();
  input.gain.value = 1.5;
  const limit = c.createDynamicsCompressor();
  limit.threshold.value = -12;
  limit.ratio.value = 8;
  limit.attack.value = 0.002;
  limit.release.value = 0.12;
  const room = c.createConvolver();
  room.buffer = buffer(c, "room", 0.4, (d, rate) => d.forEach((_, i) => (d[i] = (Math.random() * 2 - 1) * Math.exp(-i / rate / 0.07))));
  const wet = c.createGain();
  wet.gain.value = 0.16;
  input.connect(limit);
  input.connect(room).connect(wet).connect(limit);
  limit.connect(c.destination);
  return input;
}

let ctx: AudioContext | null = null;
let out: AudioNode;
let isOn = () => true;
/** Did the click that is being handled already make a sound of its own? */
let spoke = false;
const lastAt = new Map<SoundName, number>();

/** Browsers only let sound begin inside a tap or key press, and phones stop it when you leave. */
function wake() {
  if (!isOn()) return;
  try {
    if (!ctx) {
      // Mixes with music that is already playing and respects the phone's silent switch.
      const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "ambient";
      ctx = new AudioContext({ latencyHint: "interactive" });
      out = output(ctx);
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  } catch {
    ctx = null; // no audio here; the app works without it
  }
}

export function sound(name: SoundName, n = 0, delay = 0) {
  spoke = true;
  const c = ctx;
  if (!c || !isOn() || document.hidden) return;
  const now = performance.now();
  if (now - (lastAt.get(name) ?? -1e9) < 35) return;
  lastAt.set(name, now);
  const draw = () => (SOUNDS[name] as Draw)({ c, out, t: c.currentTime + 0.005 + delay }, n);
  if (c.state === "running") draw();
  // The very first tap wakes the audio. A sound that would come too late is dropped.
  else c.resume().then(() => performance.now() - now < 400 && draw(), () => {});
}

/** Something went wrong. Stopping Claude yourself is no error and stays silent. */
export const errorSound = (e: unknown) => (e as { code?: string } | null)?.code !== "cancelled" && sound("error");

const among = (el: Element) => [...el.parentElement!.children].indexOf(el);

/** What a control sounds like when its own code stays silent. */
function plain(el: Element) {
  const own = el.getAttribute("data-snd") as SoundName | null;
  if (own) return sound(own);
  if (el instanceof HTMLInputElement) return sound(el.checked ? "on" : "off");
  // Runs before the browser toggles it.
  if (el.matches("summary")) return sound((el.parentElement as HTMLDetailsElement).open ? "fold" : "unfold");
  if (el.matches(".pickable")) return sound(el.getAttribute("aria-pressed") === "true" ? "on" : "off");
  if (el.matches(".tabbar button")) return sound("tab", among(el));
  if (el.matches(".courses button")) return sound("swish", among(el));
  if (el.matches(".letters button")) return sound("key", among(el));
  if (el.matches(".stagebar > .icon-btn:first-child")) return sound("back");
  sound("tap");
}

/** One listener gives every button a sound, also those added later. */
export function startSound(on: () => boolean) {
  isOn = on;
  for (const type of ["pointerup", "keydown", "click"]) document.addEventListener(type, wake, { capture: true, passive: true });
  document.addEventListener("click", () => (spoke = false), true);
  document.addEventListener("click", (e) => {
    const el = !spoke && e.target instanceof Element && e.target.closest("button, summary, input[type=checkbox]");
    if (el) plain(el);
  });
}
