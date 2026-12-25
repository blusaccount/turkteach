// Words as coloured building blocks. Learners from Turkey and abroad both describe the
// language as "playing Lego", so that is what it looks like.

import type { Role, Seg } from "../tr/morph";
import type { Blocks } from "../content/steps";
import { h, type Child } from "./dom";

export const ROLE_DE: Record<Role, string> = {
  stem: "Wort", plural: "Mehrzahl", poss: "wessen", case: "Fall", neg: "nicht", tense: "Zeit", mood: "wollen/können", person: "wer", ask: "Frage", buffer: "Bindebuchstabe",
};

export const block = (t: string, role: Role, small = "") =>
  h("span", { class: `blk r-${role}${[...t.trim()].length > 3 ? " wide" : ""}`, title: ROLE_DE[role] }, t.trim(), small && h("small", {}, small));

export function segBlocks(segs: Seg[]): HTMLElement {
  const words: Seg[][] = [[]];
  for (const s of segs) {
    if (s.t === " ") words.push([]);
    else if (s.role === "stem" && s.t.includes(" ") && segs.length > 1) {
      const [pre, ...rest] = s.t.split(" ");
      words.at(-1)!.push({ t: pre, role: "stem" });
      words.push([{ t: rest.join(" "), role: "stem" }]);
    } else words.at(-1)!.push(s);
  }
  return h("span", { class: "blocks" }, words.filter((w) => w.length).map((w) => h("span", { class: "bw" }, w.map((s) => block(s.t, s.role)))));
}

const PIECE = /^(.*?):(plural|poss|case|neg|tense|mood|person|ask|buffer)(\W*)$/u;

/** "ev|ler:plural güzel" → coloured blocks for labelled words, plain text for the others. */
export function markup(text: Blocks): HTMLElement {
  const words = text.split(" ");
  const out: Child[] = words.map((w) => {
    if (!w.includes(":") && !(words.length === 1)) return h("span", { class: "pw" }, w);
    return h(
      "span",
      { class: "bw" },
      w.split("|").map((p) => {
        const m = p.match(PIECE);
        return m ? [block(m[1], m[2] as Role), m[3]] : block(p, "stem");
      }),
    );
  });
  return h("span", { class: "blocks" }, out);
}
