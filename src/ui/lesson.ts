// A lesson: see the pattern, guess, get the rule, meet the trap. Then straight into practice.

import { app, go, save, sheet, stage } from "../app";
import { stepOf, STEPS, type LessonCard, type StepId } from "../content/steps";
import { ladder, shuffle } from "../learn/exercises";
import { stepRound } from "../learn/session";
import { fill, isCold, skill, tally } from "../state";
import type { Role } from "../tr/morph";
import { dish, steam } from "./art";
import { askSheet } from "./ask";
import { block, markup } from "./blocks";
import { glue, h, icon, iconBtn, type Child } from "./dom";
import { play } from "./player";
import { VISUAL } from "./rules";
import { visualCard } from "./scenes";
import { sound } from "../sound";

const rows = (r?: [string, string][]) => r && h("ul", { class: "rows" }, r.map(([tr, de], i) => h("li", { style: `--i:${i}` }, h("span", { lang: "tr" }, markup(tr)), h("span", { class: "de" }, de))));

const lay = (top: Child[], bottom: Child[]) => [h("section", { class: "ask" }, ...top), h("section", { class: "act" }, ...bottom)];

/** `more` is set by cards with several tasks: it moves to the next one and is false after the last. */
function drawCard(c: LessonCard, role: Role, unlock: () => void, more: (f: () => boolean) => void): HTMLElement[] {
  switch (c.t) {
    case "look":
      unlock();
      return lay([h("h2", {}, glue(c.head))], [rows(c.rows)]);
    case "rule":
      unlock();
      return lay([h("h2", {}, glue(c.head)), h("p", { class: "say" }, glue(c.text))], [c.visual !== "none" && c.visual !== "buffer" && c.visual !== "persons" && VISUAL[c.visual](), rows(c.rows)]);
    case "trap":
      unlock();
      return lay([h("h2", {}, glue(c.head)), h("p", { class: "say" }, glue(c.text))], [h("div", { class: "versus" }, h("p", { class: "bad", lang: "tr" }, icon("close", 26), h("s", {}, c.wrong)), h("p", { class: "ok", lang: "tr" }, icon("check", 26), markup(c.right)))]);
    case "see": {
      const v = visualCard(c.vis, unlock);
      more(v.advance);
      const [top, bottom] = lay(v.top, v.bottom);
      top.classList.add("see");
      bottom.classList.add("see");
      return [top, bottom];
    }
    case "tip":
      unlock();
      return lay([h("h2", {}, glue(c.text))], [h("div", { class: "tip" }, h("p", { class: "bubble", lang: "tr" }, c.tr), h("p", { class: "de" }, c.de))]);
    case "quiz": {
      const slot = h("span", { class: "gap" }, " ");
      const why = h("p", { class: "say", role: "status" });
      const opts = shuffle(c.options.map((o, i) => ({ o, i })));
      const btns = opts.map(({ o, i }) => h("button", { class: "opt", type: "button", lang: "tr", onclick: () => {
        if (btns.some((b) => b.disabled)) return;
        btns.forEach((b, j) => {
          b.disabled = true;
          if (opts[j].i === c.answer) b.classList.add("ok");
          else if (opts[j].i === i) b.classList.add("no");
        });
        sound(i === c.answer ? "right" : "wrong");
        slot.replaceChildren(block(c.options[c.answer], c.role ?? role));
        why.textContent = glue(c.why);
        unlock();
      } }, o));
      const spaced = ["mı", "mi", "mu", "mü"].includes(c.options[c.answer]);
      return lay([h("h2", {}, glue(c.head)), h("p", { class: "line", lang: "tr" }, c.word, spaced ? " " : "", slot)], [h("div", { class: "opts two" }, btns), why]);
    }
  }
}

/** Where an unfinished lesson goes on. Learned ones always start at the beginning. */
const resumeAt = (id: StepId) => {
  const k = app.S.skills.steps[id];
  return k?.learned ? 0 : (k?.at ?? 0);
};
const mark = (id: StepId, at: number) => {
  const k = skill(app.S.skills, id);
  if (k.learned || (k.at ?? 0) >= at) return;
  k.at = at;
  save("skills");
};

export function startLesson(id: StepId, over = false) {
  const s = stepOf(id)!;
  if (over) delete app.S.skills.steps[id]?.at;
  let i = resumeAt(id);
  if (i >= s.cards.length) return practise(id);
  let far = i;
  sound("start");
  const dots = h("div", { class: "dots", "aria-hidden": "true" }, s.cards.map(() => h("i")));
  let box = h("div", { class: "box" });
  const foot = h("footer", { class: "foot" });
  const room = stage("lesson", h("header", { class: "stagebar" }, iconBtn("close", "Lektion beenden", () => go()), dots, iconBtn("ask", "Fragen", () => askSheet(`${s.title} (${s.tag})`))), box, foot);

  room.dataset.course = String(s.course);

  function show() {
    far = Math.max(far, i);
    mark(id, i);
    const seen = i < far;
    [...dots.children].forEach((d, j) => d.classList.toggle("on", j <= i));
    const last = i === s.cards.length - 1;
    let more = () => false;
    const btn = h("button", { class: "btn wide", type: "button", disabled: !seen, onclick: () => {
      if (!seen && more()) {
        sound("next");
        btn.disabled = true;
        return;
      }
      i++;
      if (i < s.cards.length) {
        sound("next");
        show();
      } else practise(id);
    } }, last ? "Ausprobieren" : "Weiter");
    const card = h("div", { class: "box enter" }, ...drawCard(s.cards[i], s.role, () => (btn.disabled = false), (f) => (more = f)));
    // Next to a picture that explains something, the plate would only distract.
    if (s.cards[i].t !== "see") card.firstElementChild!.append(h("div", { class: "corner" }, dish(id)));
    box.replaceWith(card);
    box = card;
    foot.replaceChildren(h("div", { class: "row" }, i > 0 && h("button", { class: "btn ghost", type: "button", "aria-label": "Zurück", "data-snd": "back", onclick: () => {
      i--;
      show();
    } }, icon("back")), btn));
    if (!btn.disabled) btn.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  show();
}

function finishStep(id: StepId) {
  const k = skill(app.S.skills, id);
  if (!k.learned) k.learned = Date.now();
  delete k.at;
}

export function practise(id: StepId) {
  const cards = stepOf(id)!.cards.length;
  mark(id, cards);
  let at = Math.max(cards, resumeAt(id));
  const round = stepRound(app.S, id);
  // Left in the middle last time: only what was still open.
  play(round.slice(Math.min(at - cards, round.length - 1)), { kind: "step", step: id, onAnswer: () => mark(id, ++at), onEnd: () => finishStep(id) });
}

/** For things you already know from elsewhere: six questions, five right, done. */
const test = (id: StepId) =>
  play(ladder(id, 6, 1).map((ex) => ({ t: "ex", ex })), { kind: "test", step: id, onEnd: (r) => r.right >= 5 && finishStep(id) });

export function stepSheet(id: StepId) {
  const s = stepOf(id)!;
  const k = app.S.skills.steps[id];
  const t = tally(k, 0, Infinity, 20);
  const learned = !!k?.learned;
  const close = (f: () => void) => () => {
    d.close();
    f();
  };
  sound("plate", STEPS.filter((x) => x.course === s.course).indexOf(s));
  const d = sheet(s.title,
    h("div", { class: "stepsheet", "data-course": String(s.course) },
      h("div", { class: "plate-big" }, learned && !isCold(k) && steam(), dish(id)),
      h("p", { class: "muted" }, `${learned ? "Du kannst" : "Danach kannst du"} ${s.can}.`),
      learned && h("div", { class: "meter" }, h("i", { style: `width:${Math.round(fill(k) * 100)}%` })),
      learned && h("p", { class: "muted small" }, t.n ? `${t.right} der letzten ${t.n} Antworten richtig${isCold(k) ? ". Lange nicht geübt, wird kalt." : ""}` : ""),
      h("div", { class: "col" },
        learned
          ? [h("button", { class: "btn", type: "button", onclick: close(() => practise(id)) }, isCold(k) ? "Aufwärmen" : "Üben"), h("button", { class: "btn ghost", type: "button", onclick: close(() => startLesson(id)) }, "Lektion noch einmal")]
          : [h("button", { class: "btn", type: "button", onclick: close(() => startLesson(id)) }, resumeAt(id) ? "Weitermachen" : "Lernen"), resumeAt(id) > 0 && h("button", { class: "btn ghost", type: "button", onclick: close(() => startLesson(id, true)) }, "Von vorn"), h("button", { class: "btn ghost", type: "button", onclick: close(() => test(id)) }, "Kann ich schon (6 Fragen)")],
      ),
    ),
  );
  save();
}
