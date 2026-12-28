// Turns the picture data into elements: scenes that change state, sound pictures for one word,
// and the small pictures used in exercises and after a mistake.

import { ALT, visual, type Mission, type Picture, type SceneArt, type VisualId, type WordArt } from "../../content/visuals";
import { shuffle } from "../../learn/exercises";
import { vowelTrace } from "../../tr/check";
import { HARD, lower, type Role } from "../../tr/morph";
import { block, markup } from "../blocks";
import { glue, h, icon, svg, type Child } from "../dom";
import { SCENE } from "./art";
import { sound } from "../../sound";

// ------------------------------------------------------------------ scenes

export interface Scene {
  el: SVGSVGElement;
  /** Shows a state, from its beginning even if it is already showing. */
  set(state: string): void;
}

export function scene(art: SceneArt, state: string, o: { sign?: string; thing?: Picture["thing"] } = {}): Scene {
  const el = svg(`<svg viewBox="0 0 320 170">${SCENE[art](o)}</svg>`, `mv mv-${art}`, ALT[art][state]);
  const set = (s: string) => {
    el.removeAttribute("data-s");
    void el.getBoundingClientRect();
    el.setAttribute("data-s", s);
    el.setAttribute("aria-label", ALT[art][s] ?? "");
  };
  el.setAttribute("data-s", state);
  return { el, set };
}

export const picture = (p: Picture, cls = "") => h("div", { class: `mv-panel ${cls}` }, scene(p.art, p.state, p).el);

// ------------------------------------------------------------------ sounds

const LIGHT = ["e", "i", "ö", "ü"];
const DARK = ["a", "ı", "o", "u"];
const lastVowel = (w: string) => lower(vowelTrace(w).find((c) => c.last)?.ch ?? "e");
const SUN = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="9" fill="#f0a21c"/><path d="M20 3v5M20 32v5M3 20h5M32 20h5M8 8l3.500 3.500M28.500 28.500 32 32M32 8l-3.500 3.500M11.500 28.500 8 32" stroke="#f0a21c" stroke-width="3.500" stroke-linecap="round"/></svg>';
const MOON = '<svg viewBox="0 0 40 40"><path d="M31 25A14 14 0 1 1 17 7a11 11 0 0 0 14 18z" fill="#ffe39a"/></svg>';
const FLAT = '<svg viewBox="0 0 60 36"><path d="M5 15Q30 7 55 15 30 33 5 15z" fill="#c42d26"/><path d="M12 16Q30 12 48 16 30 23 12 16z" fill="#fff"/></svg>';
const ROUND = '<svg viewBox="0 0 60 36"><ellipse cx="30" cy="18" rx="15" ry="16" fill="#c42d26"/><ellipse cx="30" cy="18" rx="7" ry="8" fill="#4d0f0c"/></svg>';

const vowels = (list: readonly string[], on = "") => h("div", { class: "mv-vows" }, list.map((v) => h("b", { class: v === on ? "on" : "" }, v)));

/** Light vowels by day, dark ones by night. The dots on i, ö, ü are the giveaway. */
export const sky = (on = "", role: Role = "case") =>
  h("div", { class: `mv-sky ${on ? (LIGHT.includes(on) ? "is-day" : "is-night") : ""}` },
    h("div", { class: "d" }, svg(SUN), vowels(LIGHT, on), block("e", role)),
    h("div", { class: "n" }, svg(MOON), vowels(DARK, on), block("a", role)));

/** Two questions, light or dark and round or flat, make four vowels. */
export function mouth(on = "", role: Role = "person") {
  const cell = (tone: "d" | "n", lips: string, list: [string, string], to: string) =>
    h("div", { class: `${tone} ${list.includes(on) ? "on" : ""}` }, svg(lips, "lips"), vowels(list, on), block(to, role));
  return h("div", { class: `mv-mouth ${on ? "picked" : ""}` }, h("div", { class: "hd" }, svg(SUN)), h("div", { class: "hd" }, svg(MOON)),
    cell("d", FLAT, ["e", "i"], "i"), cell("n", FLAT, ["a", "ı"], "ı"), cell("d", ROUND, ["ö", "ü"], "ü"), cell("n", ROUND, ["o", "u"], "u"));
}

const NUT = '<svg viewBox="0 0 44 52"><path d="M22 2C8 10 3 24 6 36c2 9 9 14 16 14s14-5 16-14C41 24 36 10 22 2z" fill="#d9b382"/><path d="M22 2c14 8 19 22 16 34-2 9-9 14-16 14 6-8 9-32 0-48z" fill="#b98d58"/></svg>';
/** Fıstıkçı Şahap sells pistachios: the eight hard letters sit in hard shells. */
export const shell = (on = "") =>
  h("div", { class: `mv-shell ${on ? "picked" : ""}` },
    h("p", { class: "mv-mnemo", lang: "tr" }, [..."Fıstıkçı Şahap"].map((c) => (HARD.includes(lower(c)) ? h("b", {}, c) : c))),
    h("div", { class: "nuts" }, [..."fstkçşhp"].map((c) => h("span", { class: c === on ? "on" : "" }, svg(NUT), h("b", {}, c)))));

const SOFT: Record<string, string> = { p: "b", ç: "c", t: "d", k: "ğ" };
const melt = (word: string, add: string, done: boolean, role: Role = "case") => {
  const c = word.at(-1)!;
  return h("div", { class: `mv-word mv-melt ${done ? "done" : ""}`, lang: "tr" }, h("span", { class: "bw" }, block(word.slice(0, -1), "stem"), h("span", { class: "ice" }, block(c, "stem"), block(SOFT[c] ?? c, "stem")), block(add, role)));
};
/** `state` is the letter between the vowels, "" if none is needed, "ask" before the answer. */
const bridge = (word: string, add: string, state: string, role: Role = "case") =>
  h("div", { class: `mv-word mv-bridge ${state === "ask" ? "" : "done"}`, lang: "tr" }, h("span", { class: "bw" }, block(word, "stem"), h("span", { class: `gapw ${state === "" ? "shut" : ""}` }, state !== "ask" && state && block(state, "buffer")), block(add, role)));

const traced = (word: string) => h("p", { class: "mv-traced", lang: "tr" }, vowelTrace(word).map((c) => (c.last ? h("b", {}, c.ch) : c.ch)));
const lastLetter = (word: string) => h("p", { class: "mv-traced", lang: "tr" }, word.slice(0, -1), h("b", {}, word.at(-1)!));

function wordPicture(art: WordArt, m: Mission, solved: boolean, role: Role): Child[] {
  const w = m.word ?? "";
  switch (art) {
    case "sky":
      return [traced(w), sky(solved ? lastVowel(w) : "", role)];
    case "mouth":
      return [traced(w), mouth(solved ? lastVowel(w) : "", role)];
    case "shell":
      return [lastLetter(w), shell(solved && HARD.includes(w.at(-1)!) ? w.at(-1) : "")];
    case "melt":
      return [melt(w, m.add!, solved)];
    case "bridge":
      return [bridge(w, m.add!, solved ? m.want : "ask")];
    case "spoken":
      return [h("p", { class: "bubble", lang: "tr" }, w)];
  }
}
const isWord = (a: string): a is WordArt => ["sky", "mouth", "shell", "melt", "bridge", "spoken"].includes(a);

// ------------------------------------------------------------------ a card in a lesson

export interface VisualCard {
  top: Child[];
  bottom: Child[];
  /** Moves on to the next task on this card. False when there is none left. */
  advance(): boolean;
}

/** One task after the other: decide, see what the ending does, correct yourself if needed. */
export function visualCard(id: VisualId, unlock: () => void): VisualCard {
  const v = visual(id);
  let i = 0;
  let solved = false;
  const task = h("p", { class: "task", role: "status" });
  const panel = h("div", { class: "mv-panel" });
  const say = h("div", { class: "mv-say", role: "status" });
  const art = v.art;
  const pic = isWord(art) ? null : scene(art, v.start ?? "none", v);
  if (pic) panel.append(pic.el);
  else panel.classList.add("words");

  const opts = v.options.length === 4 || isWord(art) || art === "people" ? v.options : shuffle(v.options);
  const btns = opts.map((x) => h("button", { class: `mv-opt r-${x.role}`, type: "button", lang: "tr", onclick: () => tap(x.key) }, x.label));

  function show() {
    const m = v.missions[i];
    solved = false;
    task.textContent = m.ask;
    say.className = "mv-say";
    say.replaceChildren();
    btns.forEach((b) => b.classList.remove("ok", "no"));
    // The cat walks on from where it is. Other scenes start afresh, so the last answer is not left standing.
    if (pic) {
      if (m.show || art !== "place") pic.set(m.show ?? v.start ?? "none");
    }
    else panel.replaceChildren(...(wordPicture(art as WordArt, m, false, v.options[0].role) as Node[]));
  }

  function tap(key: string) {
    const m = v.missions[i];
    const x = v.options.find((q) => q.key === key)!;
    const ok = key === m.want;
    sound(ok ? "right" : "wrong", ok ? i : 0);
    btns.forEach((b, j) => {
      b.classList.toggle("ok", ok && opts[j].key === key);
      b.classList.toggle("no", !ok && opts[j].key === key);
    });
    // A tapped ending always shows what it means, right or wrong.
    if (pic && !m.show) pic.set(key);
    if (!pic && ok && !solved) panel.replaceChildren(...(wordPicture(art as WordArt, m, true, v.options[0].role) as Node[]));
    const tr = ok ? (m.tr ?? x.tr) : m.show || !pic ? undefined : x.tr;
    const de = ok ? (m.de ?? x.de) : m.show || !pic ? undefined : x.de;
    say.className = `mv-say ${ok ? "ok" : "no"}`;
    say.replaceChildren(icon(ok ? "check" : tr ? "undo" : "close", 24), h("div", {}, tr ? h("p", { lang: "tr" }, markup(tr)) : null, h("p", { class: "de" }, tr ? de : "Schau noch einmal hin."), ok && m.why ? h("p", { class: "why" }, glue(m.why)) : null));
    if (ok && !solved) {
      solved = true;
      unlock();
    }
  }

  show();
  return {
    top: [h("h2", {}, v.head), task],
    bottom: [panel, say, h("div", { class: `mv-opts n${btns.length}` }, btns)],
    advance() {
      if (i + 1 >= v.missions.length) return false;
      i++;
      show();
      return true;
    },
  };
}

// ------------------------------------------------------------------ after a mistake

export const panel = (el: HTMLElement) => h("div", { class: "mv-panel words" }, el);
export const meltPicture = (word: string, add: string, role: Role) => panel(melt(word, add, true, role));
export const bridgePicture = (word: string, add: string, letter: string, role: Role) => panel(bridge(word, add, letter, role));
