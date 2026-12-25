// Pictures for the few sound rules that run through all of Turkish.

import { sheet } from "../app";
import { h } from "./dom";
import { block } from "./blocks";
import { svg } from "./dom";

const vowel = (v: string, cls: string) => h("b", { class: `vow ${cls}` }, v);

export const two = () =>
  h("div", { class: "vis vis-two" },
    h("div", { class: "side light" }, h("div", { class: "vows" }, ["e", "i", "ö", "ü"].map((v) => vowel(v, "light"))), h("span", { class: "arrow" }), block("e", "case")),
    h("div", { class: "side dark" }, h("div", { class: "vows" }, ["a", "ı", "o", "u"].map((v) => vowel(v, "dark"))), h("span", { class: "arrow" }), block("a", "case")),
  );

export const four = () =>
  h("div", { class: "vis vis-four" },
    ([["e", "i", "i", "light"], ["ö", "ü", "ü", "light"], ["a", "ı", "ı", "dark"], ["o", "u", "u", "dark"]] as const).map(([a, b, to, c]) =>
      h("div", { class: `side ${c}` }, h("div", { class: "vows" }, vowel(a, c), vowel(b, c)), h("span", { class: "arrow" }), block(to, "person")),
    ),
  );

export const hard = () =>
  h("div", { class: "vis vis-hard" },
    h("p", { class: "mnemo", "aria-label": "Fıstıkçı Şahap" }, [..."Fıstıkçı Şahap"].map((c) => (/[fstkçşhp]/i.test(c) || c === "Ş" ? h("b", {}, c) : c))),
    h("div", { class: "eq" }, h("span", {}, "park"), h("i", {}, "+"), block("da", "case"), h("i", {}, "="), h("span", { class: "bw" }, block("park", "stem"), block("ta", "case"))),
  );

export const soft = () =>
  h("div", { class: "vis vis-soft" },
    [["p", "b", "kitap", "kitabı"], ["ç", "c", "ağaç", "ağacı"], ["t", "d", "git", "gidiyor"], ["k", "ğ", "mutfak", "mutfağa"]].map(([a, b, x, y]) =>
      h("div", {}, h("b", {}, a), h("span", { class: "arrow" }), h("b", { class: "to" }, b), h("small", {}, `${x}, ${y}`)),
    ),
  );

export const trio = () =>
  h("div", { class: "vis vis-trio" },
    ([["eve", "nach Hause", '<path d="M4 34h26m-9-8 9 8-9 8"/>'], ["evde", "zu Hause", '<circle cx="60" cy="36" r="6" fill="currentColor"/>'], ["evden", "von zu Hause", '<path d="M88 34h26m-9-8 9 8-9 8"/>']] as const).map(([tr, de, mark]) =>
      h("div", {}, svg(`<svg viewBox="0 0 118 58" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M38 28 60 10l22 18v22H38z" class="house"/><g class="mark">${mark}</g></svg>`), h("b", {}, tr), h("small", {}, de)),
    ),
  );

export const VISUAL = { two, four, hard, soft, trio };

/** The cheat sheet, one tap away in every exercise. */
export const cheat = () =>
  sheet("Spickzettel",
    h("h3", {}, "Zwei Vokale: -ler, -de, -e, -mek"), two(),
    h("h3", {}, "Vier Vokale: -im, -i, -di, -miş"), four(),
    h("h3", {}, "Hart trifft hart"), hard(),
    h("h3", {}, "Weiche Enden vor Vokal"), soft(),
  );
