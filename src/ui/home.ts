// The table. One course of four dishes at a time, one dish per grammar step; the big button starts today's mix.

import { app, go, room } from "../app";
import { COURSES, stepOf, STEPS, type StepId } from "../content/steps";
import { block } from "./blocks";
import { dailyRound, focusRound } from "../learn/session";
import { fill, isCold, learnedSteps, nextStep, week, wobbles } from "../state";
import { ERR_DE } from "../tr/check";
import { cloth, dish, steam, teaGlass } from "./art";
import { h, icon, iconBtn } from "./dom";
import { startLesson, stepSheet } from "./lesson";
import { play } from "./player";
import { aboutSheet } from "./about";
import { settings } from "./settings";
import { sprintMenu } from "./sprint";
import { xrayView } from "./xray";
import { sound } from "../sound";

const greeting = () => {
  const t = new Date().getHours();
  return t < 5 ? "Hallo" : t < 11 ? "Guten Morgen" : t < 18 ? "Hallo" : "Guten Abend";
};

const DAY_DE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/** Which course lies on the table. Moves on by itself when the next lesson changes. */
let shown = { course: -1, next: "" as string };

function plate(id: StepId, next: StepId | null): HTMLElement {
  const s = stepOf(id)!;
  const k = app.S.skills.steps[id];
  const learned = !!k?.learned;
  const cold = isCold(k);
  const f = fill(k);
  return h("button", {
    type: "button", class: `plate ${learned ? "served" : "raw"} ${id === next ? "next" : ""} ${cold ? "cold" : ""}`, style: `--f:${f}`,
    "aria-label": `${s.title}. ${learned ? (cold ? "Wird kalt, aufwärmen" : `Zu ${Math.round(f * 100)} Prozent gefestigt`) : id === next ? "Als Nächstes dran" : "Noch nicht gelernt"}`,
    onclick: () => stepSheet(id),
  },
    h("span", { class: "ringed" }, learned && !cold && steam(), dish(id), h("span", { class: "tag", lang: "tr" }, s.tag)),
    h("b", {}, s.title),
    (cold || id === next || (!learned && k?.at)) && h("small", {}, cold ? "wird kalt" : k?.at ? "angefangen" : "als Nächstes"));
}

/** Four courses side by side; swipe or tap. The cloth takes the colour of the course. */
function courses(next: StepId | null): { tabs: HTMLElement; table: HTMLElement; paint: (el: HTMLElement) => void } {
  if (shown.course < 0 || shown.next !== (next ?? "")) shown = { course: next ? stepOf(next)!.course : COURSES.length - 1, next: next ?? "" };
  let owner: HTMLElement | null = null;
  const tabs = COURSES.map((c, i) => h("button", { type: "button", "aria-label": c, onclick: () => slide(i) }, h("span", {}, c),
    h("span", { class: "pips", "aria-hidden": "true" }, STEPS.filter((s) => s.course === i).map((s) => h("i", { class: app.S.skills.steps[s.id]?.learned ? "on" : "" })))));
  const slides = COURSES.map((c, i) => h("div", { class: "slide", role: "group", "aria-label": c }, STEPS.filter((s) => s.course === i).map((s) => plate(s.id, next))));
  const table = h("div", { class: "table" }, slides);
  const mark = (i: number) => {
    shown.course = i;
    if (owner) owner.dataset.course = String(i);
    tabs.forEach((t, j) => t.setAttribute("aria-pressed", String(i === j)));
    slides.forEach((x, j) => (x.inert = i !== j));
  };
  const slide = (i: number, smooth = true) => {
    mark(i);
    table.scrollTo({ left: i * table.clientWidth, behavior: smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant" });
  };
  // Only a finished swipe changes the course, so tapping a far tab doesn't flash through the colours.
  let rest = 0;
  table.addEventListener("scroll", () => {
    clearTimeout(rest);
    rest = window.setTimeout(() => {
      if (!table.clientWidth) return;
      const i = Math.round(table.scrollLeft / table.clientWidth);
      if (i !== shown.course) sound("swish", i); // a tapped tab has already made its sound
      mark(i);
    }, 90);
  }, { passive: true });
  // The width is only known once it is on the page, and changes when the window does.
  new ResizeObserver(() => slide(shown.course, false)).observe(table);
  return { tabs: h("div", { class: "courses", role: "group", "aria-label": "Gänge" }, tabs), table, paint: (el) => { owner = el; mark(shown.course); } };
}

export function startDaily() {
  if (!learnedSteps(app.S.skills).length) return startLesson(STEPS[0].id);
  play(dailyRound(app.S), { kind: "daily" });
}

function view(): HTMLElement {
  const { S } = app;
  const next = nextStep(S.skills);
  const name = S.profile.learnerName;
  const none = !learnedSteps(S.skills).length;
  const slip = wobbles(S)[0];
  const days = week(S.skills);
  const { tabs, table, paint } = courses(next);

  const cover = h("section", { class: "cloth" }, cloth(),
    h("header", { class: "top" }, h("h1", {}, greeting() + (name ? `, ${name}` : "")), iconBtn("gear", "Einstellungen", settings)),
    h("div", { class: "week", role: "img", "aria-label": `Diese Woche an ${days.filter((d) => d.n).length} Tagen geübt` },
      days.map((d, i) => h("div", { class: `day ${d.today ? "today" : ""} ${d.future ? "future" : ""}` }, teaGlass(Math.min(1, d.n / 12)), h("small", {}, DAY_DE[i])))),
    tabs, table,
    h("button", { type: "button", class: "start", onclick: startDaily }, h("b", {}, "Los!"), h("span", {}, none ? (S.skills.steps[STEPS[0].id]?.at ? "Lektion fortsetzen" : "Erste Lektion") : `${dailyRound(S).length} Aufgaben gemischt`), icon("next", 24)));
  paint(cover);

  return h("div", { class: "home" }, cover,
    h("div", { class: "below" },
      S.profile.pending && h("button", { type: "button", class: "strip dream", onclick: () => go("dreams") }, icon("moon", 26), h("span", {}, h("b", {}, "Ich habe von deinem Türkisch geträumt"), h("small", {}, "Schau dir die Vorschläge an")), icon("next", 20)),
      !S.profile.about.at && h("button", { type: "button", class: "strip", onclick: aboutSheet }, icon("heart", 26), h("span", {}, h("b", {}, "Erzähl mir von euch"), h("small", {}, "Dann kommen eure Namen in den Übungen vor")), icon("next", 20)),
      slip && slip.n >= 2 && h("button", { type: "button", class: "strip", onclick: () => play(focusRound(slip.step, slip.err), { kind: "focus" }) },
        h("span", { class: "strip-dish" }, dish(slip.step)), h("span", {}, h("b", {}, `Wackelt: ${ERR_DE[slip.err]}`), h("small", {}, `${slip.n}× bei „${stepOf(slip.step)!.title}“`)), icon("next", 20)),
      h("div", { class: "tiles" },
        h("button", { type: "button", class: "tilebtn t-saffron", onclick: sprintMenu }, h("span", { class: "demo", lang: "tr", "aria-hidden": "true" }, h("i", {}, "ler"), h("i", {}, "lar"), h("em", {}, "?")), h("b", {}, "Sprint"), h("small", {}, "60 Sekunden")),
        h("button", { type: "button", class: "tilebtn t-night", onclick: () => xrayView() }, h("span", { class: "demo", lang: "tr", "aria-hidden": "true" }, block("gel", "stem"), block("iyor", "tense"), block("um", "person")), h("b", {}, "Satz-Röntgen"), h("small", {}, "Nachrichten verstehen"))),
    ),
  );
}
room("table", view);
