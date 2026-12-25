// The table. Sixteen dishes, one per grammar step; the button in the middle starts today's mix.

import { app, go, room } from "../app";
import { COURSES, COURSES_DE, stepOf, STEPS, type StepId } from "../content/steps";
import { dailyRound, grammarMix } from "../learn/session";
import { dueCards, fill, isCold, learnedSteps, nextStep, topSlips, week } from "../state";
import { ERR_DE } from "../tr/check";
import { cloth, dish, steam, teaGlass } from "./art";
import { h, icon, iconBtn } from "./dom";
import { startLesson, stepSheet } from "./lesson";
import { play } from "./player";
import { settings } from "./settings";
import { sprintMenu } from "./sprint";
import { xrayView } from "./xray";

const greeting = () => {
  const t = new Date().getHours();
  return t < 5 ? "İyi geceler" : t < 11 ? "Günaydın" : t < 18 ? "İyi günler" : "İyi akşamlar";
};

const DAY_DE = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

function plate(id: StepId, i: number, next: StepId | null): HTMLElement {
  const s = stepOf(id)!;
  const k = app.S.skills.steps[id];
  const outer = i < 11;
  const a = (outer ? (i / 11) * 360 : ((i - 11) / 5) * 360 + 18) - 90;
  const r = outer ? 40.8 : 22;
  const x = 50 + Math.cos((a * Math.PI) / 180) * r;
  const y = 50 + Math.sin((a * Math.PI) / 180) * r;
  const learned = !!k?.learned;
  const cold = isCold(k);
  const f = fill(k);
  return h("button", {
    type: "button", class: `plate ${learned ? "served" : "raw"} ${id === next ? "next" : ""} ${cold ? "cold" : ""}`,
    style: `left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--f:${f}`,
    "aria-label": `${s.dish}: ${s.title}. ${learned ? (cold ? "Wird kalt, aufwärmen" : `Zu ${Math.round(f * 100)} Prozent gefestigt`) : id === next ? "Als Nächstes dran" : "Noch nicht gelernt"}`,
    onclick: () => stepSheet(id),
  }, learned && !cold && steam(), h("span", { class: "ringed" }, dish(id)), h("span", { class: "tag", lang: "tr" }, s.tag));
}

export function startDaily() {
  if (!learnedSteps(app.S.skills).length) return startLesson(STEPS[0].id);
  play(dailyRound(app.S), { kind: "daily" });
}

function menu(): HTMLElement {
  return h("section", { class: "menu" }, h("h2", {}, "Speisekarte"),
    COURSES.map((c, ci) => h("div", { class: "course" }, h("h3", { lang: "tr" }, c, h("small", { lang: "de" }, COURSES_DE[ci])),
      h("ul", {}, STEPS.filter((s) => s.course === ci).map((s) => {
        const k = app.S.skills.steps[s.id];
        return h("li", {}, h("button", { type: "button", onclick: () => stepSheet(s.id) }, dish(s.id), h("span", { class: "mt" }, h("b", {}, s.title), h("small", { lang: "tr" }, s.tag)), h("span", { class: "mini", "aria-hidden": "true" }, h("i", { style: `width:${Math.round(fill(k) * 100)}%` }))));
      })))),
  );
}

function view(): HTMLElement {
  const { S } = app;
  const next = nextStep(S.skills);
  const name = S.profile.learnerName;
  const none = !learnedSteps(S.skills).length;
  const slip = topSlips(S.log)[0];
  const cold = STEPS.filter((s) => isCold(S.skills.steps[s.id])).length;
  const due = dueCards(S.cards).length;

  const tile = (ic: string, title: string, sub: string, f: () => void, cls = "") =>
    h("button", { type: "button", class: `tilebtn ${cls}`, onclick: f }, icon(ic, 26), h("b", {}, title), h("small", {}, sub));

  return h("div", { class: "home" },
    h("section", { class: "cloth" }, cloth(),
      h("header", { class: "top" }, h("h1", { lang: "tr" }, greeting() + (name ? `, ${name}` : "")), iconBtn("gear", "Einstellungen", settings)),
      h("div", { class: "week", role: "img", "aria-label": `Diese Woche an ${week(S.skills).filter((d) => d.n).length} Tagen geübt` },
        week(S.skills).map((d, i) => h("div", { class: `day ${d.today ? "today" : ""} ${d.future ? "future" : ""}` }, teaGlass(Math.min(1, d.n / 12)), h("small", {}, DAY_DE[i])))),
      h("div", { class: "table" },
        STEPS.map((s, i) => plate(s.id, i, next)),
        h("button", { type: "button", class: "center", "aria-label": none ? "Mit der ersten Lektion anfangen" : "Tagesrunde starten, etwa zehn Minuten", onclick: startDaily }, h("b", { lang: "tr" }, "Hadi!"), h("small", {}, none ? "Los geht’s" : "10 Min."))),
    ),
    h("div", { class: "below" },
      S.profile.pending && h("button", { type: "button", class: "strip dream", onclick: () => go("dreams") }, icon("moon", 26), h("span", {}, h("b", {}, "Ich habe von deinem Türkisch geträumt"), h("small", {}, "Schau dir die Vorschläge an")), icon("next", 20)),
      slip && slip.n >= 2 && h("button", { type: "button", class: "strip", onclick: () => play(grammarMix({ ...S, skills: { ...S.skills, steps: { [slip.step]: { ...S.skills.steps[slip.step]!, learned: 1 } } } }, 7), { kind: "focus" }) },
        icon("bolt", 26), h("span", {}, h("b", {}, `Wackelt: ${ERR_DE[slip.err]}`), h("small", {}, `${slip.n}× bei „${stepOf(slip.step)!.title}“, jetzt gezielt üben`)), icon("next", 20)),
      h("div", { class: "tiles" },
        tile("bolt", "Sprint", "60 Sekunden Harmonie", sprintMenu, "t-saffron"),
        tile("lens", "Satz-Röntgen", "Ihre Nachricht verstehen", () => xrayView(), "t-teal"),
        tile("cards", "Wörter", due ? `${due} warten auf dich` : "Neue Karten", () => go("words"), "t-blue"),
        tile("chat", "Familie", "Schreib mit ihnen", () => go("family"), "t-red")),
      cold > 0 && h("p", { class: "muted center" }, cold === 1 ? "Ein Gericht wird kalt. „Hadi!“ wärmt es auf." : `${cold} Gerichte werden kalt. „Hadi!“ wärmt sie auf.`),
      menu(),
    ),
  );
}
room("table", view);
