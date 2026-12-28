// Pictures for the few sound rules that run through all of Turkish.

import { sheet } from "../app";
import { h } from "./dom";
import { block } from "./blocks";
import { bridgePicture, mouth, panel, picture, shell, sky } from "./scenes";

export const two = () => panel(sky());
export const four = () => panel(mouth());
export const hard = () =>
  h("div", { class: "vis vis-hard" }, panel(shell()),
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
    ([["eve", "ins Haus", "e"], ["evde", "im Haus", "de"], ["evden", "aus dem Haus", "den"]] as const).map(([tr, de, state]) =>
      h("div", {}, picture({ art: "place", state }), h("b", { lang: "tr" }, tr), h("small", {}, de)),
    ),
  );

export const VISUAL = { two, four, hard, soft, trio };

/** The cheat sheet, one tap away in every exercise. */
export const cheat = () =>
  sheet("Spickzettel",
    h("h3", {}, "Endungen mit e oder a: -ler, -de, -e, -mek"), two(),
    h("h3", {}, "Endungen mit i, ı, ü oder u: -im, -i, -di, -miş"), four(),
    h("h3", {}, "Nach hartem Buchstaben: t statt d"), hard(),
    h("h3", {}, "Vor einem Vokal wird es weich"), soft(),
    h("h3", {}, "Zwei Vokale brauchen eine Brücke"), bridgePicture("bahçe", "e", "y", "case"),
    h("h3", {}, "Wohin, wo, woher"), trio(),
  );
