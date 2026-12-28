// The end of a round says what you can do now, not how many points you got.

import { app, go, stage } from "../app";
import { FAL } from "../content/fal";
import { stepOf } from "../content/steps";
import { focusRound } from "../learn/session";
import { dayKey, nextStep, type Mistake } from "../state";
import { ERR_DE } from "../tr/check";
import { dish, steam, teaGlass } from "./art";
import { h, svg, type Child } from "./dom";
import { practise, startLesson } from "./lesson";
import { practiseWords } from "./words";
import { play, type RoundOpts, type RoundResult } from "./player";
import { sound } from "../sound";

const cup = () =>
  svg('<svg viewBox="0 0 120 90"><ellipse cx="60" cy="78" rx="52" ry="9" fill="#d5dfee"/><ellipse cx="60" cy="75" rx="52" ry="9" fill="#fff"/><path d="M28 72c0-34 10-50 32-50s32 16 32 50z" fill="#2b62c9"/><path d="M28 72c0-34 10-50 32-50-14 6-19 26-19 50z" fill="#5a8be6"/><path d="M52 22c0-5 16-5 16 0" stroke="#17408f" stroke-width="4" fill="none"/><path d="M90 40c18-2 18 24 2 24" stroke="#2b62c9" stroke-width="6" fill="none"/></svg>', "cup");

function fortune(): HTMLElement {
  const [tr, de] = FAL[Math.floor(Math.random() * FAL.length)];
  const box = h("div", { class: "fal" });
  const open = h("button", { class: "falcup", type: "button", onclick: () => {
    sound("cup");
    const gloss = h("button", { class: "link", type: "button", onclick: () => gloss.replaceWith(h("p", { class: "muted" }, de)) }, "Übersetzen");
    box.replaceChildren(h("p", { class: "faltext", lang: "tr" }, tr), gloss);
  } }, cup(), h("span", {}, "Dreh die Tasse um: Was sagt der Kaffeesatz?"));
  box.append(open);
  return box;
}

function slipLine(slips: Mistake[]): { text: string; m: Mistake } | null {
  const by = new Map<string, Mistake[]>();
  for (const s of slips) if (s.step && s.err) by.set(s.step + s.err, [...(by.get(s.step + s.err) ?? []), s]);
  const top = [...by.values()].sort((a, b) => b.length - a.length)[0];
  if (!top) return null;
  const m = top.at(-1)!;
  return { m, text: `${ERR_DE[m.err!]} bei „${stepOf(m.step!)!.title}“` };
}

export function endScreen(r: RoundResult, o: RoundOpts) {
  const step = o.step ? stepOf(o.step) : undefined;
  const today = app.S.skills.days[dayKey()] ?? 0;
  const solid = [...r.steps].filter(([, x]) => x.right / x.n >= 0.75).map(([id]) => stepOf(id)!);
  const newWords = r.cards.filter((c) => c.ok).map((c) => c.card.tr.split(" / ")[0]);
  const slip = slipLine(r.slips);
  const nxt = nextStep(app.S.skills);
  const share = r.right / Math.max(1, r.total);
  const missed = r.cards.filter((c) => !c.ok).map((c) => c.card);
  const passed = !!(o.step && app.S.skills.steps[o.step]?.learned);

  const solidStep = share >= 0.6;

  const lines: Child[] = [];
  if (o.kind === "step" || o.kind === "test") {
    if (passed) lines.push(h("li", { class: solidStep ? "good" : "" }, solidStep ? `Du kannst jetzt ${step!.can}.` : share >= 0.3 ? "Das Muster kennst du jetzt. Noch eine Runde, dann sitzt es." : "Das braucht noch etwas Übung. Am besten gleich noch eine Runde."));
    else if (o.kind === "test") lines.push(h("li", {}, "Zum Überspringen brauchst du 5 von 6. Die Lektion hilft dir weiter."));
  } else for (const s of solid.slice(0, 2)) lines.push(h("li", { class: "good" }, `Sitzt: ${s.can}`));
  if (newWords.length) lines.push(h("li", { class: "good" }, "Gewusst: ", h("span", { lang: "tr" }, newWords.slice(0, 4).join(", "))));
  if (missed.length) lines.push(h("li", { class: "wobble" }, h("span", {}, "Noch nicht gewusst"), missed.slice(0, 5).map((c) => h("small", {}, h("b", { lang: "tr" }, c.tr.split(" / ")[0]), ` ${c.de}`))));
  if (slip) lines.push(h("li", { class: "wobble" }, h("span", {}, `Wackelt noch: ${slip.text}`), slip.m.said && h("small", { lang: "tr" }, h("s", {}, slip.m.said), " → ", slip.m.better)));

  const title = o.kind === "step" || o.kind === "test" ? (!passed ? "Noch nicht ganz" : solidStep ? "Geschafft!" : "Das wackelt noch")
    : !r.total ? "Fertig!" : share > 0.8 ? "Stark gemacht!" : share >= 0.5 ? "Gut gemacht!" : "Das war knifflig";

  if (passed && solidStep) sound("learned");
  else if (passed || o.kind === "test") sound("soso");
  else {
    sound("done");
    if (!step) sound("pour", 0, 0.45);
  }
  stage("end",
    h("div", { class: "end-art", "data-course": step ? String(step.course) : null }, step ? [passed && steam(), dish(step.id)] : teaGlass(Math.min(1, today / 12), "pour")),
    h("h1", {}, title),
    r.total > 0 && h("p", { class: "muted" }, `${r.right} von ${r.total} richtig${r.bestStreak >= 5 ? `, ${r.bestStreak} am Stück` : ""}`),
    lines.length ? h("ul", { class: "gains" }, lines) : "",
    o.kind === "daily" && fortune(),
    h("div", { class: "col" },
      o.kind === "words" && h("button", { class: "btn ghost", type: "button", onclick: () => practiseWords(o.topic) }, "Weitere Wörter"),
      passed && step && !solidStep && h("button", { class: "btn ghost", type: "button", onclick: () => practise(step.id) }, "Noch eine Runde"),
      slip && h("button", { class: "btn ghost", type: "button", onclick: () => play(focusRound(slip.m.step!, slip.m.err, 6), { kind: "focus" }) }, "Genau das üben"),
      o.kind === "test" && !passed && step && h("button", { class: "btn", type: "button", onclick: () => startLesson(step.id) }, "Zur Lektion"),
      nxt && (passed || o.kind === "daily") && h("button", { class: "btn ghost", type: "button", onclick: () => startLesson(nxt) }, `Als Nächstes: ${stepOf(nxt)!.title}`),
      h("button", { class: "btn", type: "button", onclick: () => go() }, "Fertig"),
    ),
  );
}
