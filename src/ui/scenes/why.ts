// The picture under a wrong answer. Sound slips show the rule at the very letter that broke;
// meaning slips show what the answer said next to what was meant.

import type { Picture } from "../../content/visuals";
import type { Exercise, Target } from "../../learn/exercises";
import { normalize, type ErrId } from "../../tr/check";
import { HARD, isVowel, textOf, type Role } from "../../tr/morph";
import { h, icon } from "../dom";
import { bridgePicture, meltPicture, mouth, panel, picture, shell, sky } from "./index";

const TO_HARD: Record<string, string> = { b: "p", c: "ç", d: "t", ğ: "k", g: "k" };

/** Where the answer first differs from the right form, and what stands around that spot. */
export function slipAt(given: string, t: Target): { at: number; host: string; letter: string; role: Role; rest: string } {
  const g = normalize(given);
  const right = normalize(textOf(t.segs));
  let at = [...right].findIndex((c, i) => c !== g[i]);
  if (at < 0) at = right.length - 1;
  let end = 0;
  let role: Role = "stem";
  for (const s of t.segs) {
    end += s.t.length;
    role = s.role;
    if (at < end) break;
  }
  return { at, host: right.slice(0, at), letter: right[at] ?? "", role, rest: right.slice(at + 1, end) };
}

const caseState = (w: string, base: string): string | null => {
  const x = normalize(w).replace(/'/g, "");
  if (x === normalize(base)) return "ev";
  if (/[dt][ae]n$/.test(x)) return "den";
  if (/[dt][ae]$/.test(x)) return "de";
  return /[ae]$/.test(x) ? "e" : null;
};

const WHO: [RegExp, string][] = [[/^(ben|benim) /i, "ben"], [/^(sen|senin) /i, "sen"], [/^(o|onun) /i, "o"], [/^(biz|bizim) /i, "biz"], [/^(siz|sizin) /i, "siz"]];

/** What was meant, and if it can be told, what the given form means instead. */
export function meaningOf(t: Target, given: string): { meant: Picture; said?: Picture } | null {
  const right = textOf(t.segs);
  const sign = t.base.length < 9 ? t.base : undefined;
  if ((t.step === "where" || t.step === "from") && !t.after.includes("yardım")) {
    const loc = t.step === "where" ? "de" : caseState(right, t.base);
    if (!loc) return null;
    const mine = caseState(given, t.base);
    return { meant: { art: "place", state: loc, sign }, said: mine && mine !== loc ? { art: "place", state: mine, sign } : undefined };
  }
  if (t.step === "object") {
    const marked = t.segs.some((s) => s.role === "case");
    const plain = normalize(given) === normalize(t.base);
    if (marked && plain) return { meant: { art: "tray", state: "this" }, said: { art: "tray", state: "any" } };
    return marked ? null : { meant: { art: "tray", state: "any" }, said: { art: "tray", state: "this" } };
  }
  if (t.step === "of" && normalize(given) === normalize(t.base)) {
    // Without names: the sentence may be about Mehmet and his car.
    const rope = (state: string): Picture => ({ art: "ropes", state, sign: "" });
    return { meant: rope("both"), said: rope(t.after ? "none" : "one") };
  }
  return null;
}

function draw(t: Target, given: string, err: ErrId): HTMLElement | null {
  const s = slipAt(given, t);
  switch (err) {
    case "harmony": {
      if (!isVowel(s.letter)) return null;
      const from = [...s.host].reverse().find(isVowel);
      if (!from) return null;
      return panel("ae".includes(s.letter) ? sky(from, s.role) : mouth(from, s.role));
    }
    case "hard": {
      const prev = s.host.replace(/'$/, "").at(-1) ?? "";
      return HARD.includes(prev) ? panel(shell(prev)) : null;
    }
    case "soft":
      {
      const next = t.segs[t.segs.findIndex((x) => x.role !== "stem")];
      return TO_HARD[s.letter] && s.host && next ? meltPicture(s.host + TO_HARD[s.letter], textOf(t.segs).slice(s.at + 1), next.role) : null;
    }
    case "buffer": {
      const i = t.segs.findIndex((x) => x.role === "buffer");
      return i > 0 && t.segs[i + 1] ? bridgePicture(textOf(t.segs.slice(0, i)), t.segs[i + 1].t, t.segs[i].t, t.segs[i + 1].role) : null;
    }
    case "person": {
      const who = WHO.find(([re]) => re.test(t.before))?.[1];
      return who ? picture({ art: "people", state: who }, "one") : null;
    }
    case "missing":
    case "suffix": {
      const m = meaningOf(t, given);
      if (!m) return null;
      if (!m.said) return picture(m.meant, "one");
      const fig = (p: Picture, ok: boolean, text: string) => h("figure", { class: ok ? "ok" : "no" }, picture(p), h("figcaption", { lang: "tr" }, icon(ok ? "check" : "close", 16), text));
      return h("div", { class: "pair" }, fig(m.said, false, given.trim()), fig(m.meant, true, textOf(t.segs)));
    }
    default:
      return null;
  }
}

export function whyPicture(e: Exercise, given: string, err?: ErrId): HTMLElement | null {
  const t = "target" in e ? e.target : undefined;
  // Exercises from dreams come as plain text, without pieces to point at.
  if (!t || !err || t.segs.length < 1 || (t.segs.length === 1 && t.step !== "object")) return null;
  const el = draw(t, given, err);
  return el && h("div", { class: "mv-why" }, el);
}
