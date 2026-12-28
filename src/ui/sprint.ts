// Sixty seconds of pure reflex: which vowel fits? The ear for harmony comes from volume.

import { app, countAnswer, go, save, sheet, stage } from "../app";
import { NOUNS, PLACES } from "../tr/lexicon";
import { noun, type NounForm } from "../tr/morph";
import { vowelTrace } from "../tr/check";
import { shuffle } from "../learn/exercises";
import { block } from "./blocks";
import { h, iconBtn } from "./dom";
import { cheat } from "./rules";
import { sound } from "../sound";

interface Mode {
  id: string;
  name: string;
  sub: string;
  options: string[];
  form: NounForm;
}
const MODES: Mode[] = [
  { id: "two", name: "-ler oder -lar", sub: "Mehrzahl", options: ["ler", "lar"], form: { plural: true } },
  { id: "dt", name: "-de, -da, -te, -ta", sub: "Wo? Vokal, dazu d oder t", options: ["de", "da", "te", "ta"], form: { case: "loc" } },
  { id: "four", name: "-im, -ım, -um, -üm", sub: "mein …, vier Vokale", options: ["im", "ım", "um", "üm"], form: { poss: 0 } },
];
const SECONDS = 60;

export function sprintMenu() {
  const d = sheet("Vokal-Sprint",
    h("p", { class: "muted" }, "60 Sekunden. Welche Endung passt?"),
    h("div", { class: "col" }, MODES.map((m) =>
      h("button", { class: "strip", type: "button", onclick: () => { d.close(); run(m); } }, h("span", {}, h("b", { lang: "tr" }, m.name), h("small", {}, m.sub)), h("em", {}, app.S.skills.best[m.id] ? `Rekord ${app.S.skills.best[m.id]}` : "Neu")))),
  );
}

function pool(m: Mode) {
  const words = [...NOUNS, ...(m.id === "dt" ? PLACES.filter((p) => !p.proper) : [])];
  return words
    .filter((w) => !w.front && !w.ystem && (m.id !== "four" || !"aeıioöuü".includes(w.text.at(-1)!)))
    .map((w) => ({ w, form: noun(w, m.form) }));
}

function run(m: Mode) {
  const words = pool(m);
  let deck = shuffle(words);
  let score = 0;
  let combo = 0;
  let best = 0;
  let hits = 0;
  let n = 0;
  let locked = true;
  let left = SECONDS * 1000;
  let last = performance.now();
  let timer = 0;
  let second = SECONDS;

  const clock = h("div", { class: "bar time" }, h("i"));
  const points = h("output", { class: "points" }, "0");
  const comboEl = h("p", { class: "combo-big", "aria-live": "off" }, "");
  const word = h("p", { class: "sprintword", lang: "tr" });
  const btns = m.options.map((o, i) => h("button", { class: `opt big o${i}`, type: "button", lang: "tr", onclick: () => answer(o) }, "-" + o));
  stage("sprint", h("header", { class: "stagebar" }, iconBtn("close", "Sprint beenden", () => finish(true)), clock, points), h("div", { class: "box full" }, h("section", { class: "ask" }, comboEl, word)), h("footer", { class: `foot sprintkeys n${m.options.length}` }, btns));

  /** Three, two, one: before the start, and again when you come back to the app. */
  let counting = 0;
  const countdown = (from = 3) => {
    locked = true;
    clearTimeout(counting);
    btns.forEach((b) => (b.disabled = from > 0));
    if (!from) {
      last = performance.now();
      locked = false;
      sound("start");
      return draw();
    }
    sound("tick", from);
    word.className = "sprintword count";
    word.replaceChildren(String(from));
    counting = window.setTimeout(() => countdown(from - 1), 700);
  };

  const draw = () => {
    if (!deck.length) deck = shuffle(words);
    word.className = "sprintword";
    word.replaceChildren(...vowelTrace(deck[0].w.text).map((c) => h("span", { class: c.last ? "lastv" : "" }, c.ch)), h("span", { class: "gap" }, " "));
  };

  let resting = 0;
  function answer(o: string) {
    if (locked || left <= 0) return;
    const { form } = deck[0];
    const segs = form.segs;
    const right = segs.at(-1)!.t;
    n++;
    const ok = o === right;
    if (ok) {
      hits++;
      combo++;
      best = Math.max(best, combo);
      score += 10 + Math.min(combo, 10) * 2;
      points.textContent = String(score);
    } else combo = 0;
    sound(ok ? "right" : "wrong", ok ? Math.min(combo - 1, 6) : 0);
    if (ok && combo % 10 === 0) sound("streak", 0, 0.2);
    comboEl.textContent = combo >= 3 ? `${combo}× in Folge` : "";
    locked = true;
    word.className = `sprintword ${ok ? "yes" : "nope"}`;
    word.replaceChildren(h("span", { class: "blocks" }, h("span", { class: "bw" }, segs.map((s) => block(s.t, s.role)))));
    resting = window.setTimeout(() => {
      locked = false;
      deck.shift();
      if (left > 0) draw();
    }, ok ? 260 : 1300);
  }

  const onKey = (e: KeyboardEvent) => {
    const i = m.options.length === 2 ? ({ ArrowLeft: 0, ArrowRight: 1, "1": 0, "2": 1 } as Record<string, number>)[e.key] : Number(e.key) - 1;
    if (i >= 0 && i < m.options.length) answer(m.options[i]);
  };
  document.addEventListener("keydown", onKey);
  // Leaving the app stops the clock.
  const onLeave = () => {
    if (left <= 0) return;
    if (document.hidden) {
      clearTimeout(counting);
      clearTimeout(resting);
      if (locked && !word.classList.contains("count")) deck.shift();
      if (!deck.length) deck = shuffle(words);
      locked = true;
      word.className = "sprintword count";
    } else countdown();
  };
  document.addEventListener("visibilitychange", onLeave);

  const tick = () => {
    const now = performance.now();
    // Time stands still while a wrong answer is explained.
    if (!locked || word.classList.contains("yes")) left -= now - last;
    last = now;
    (clock.firstChild as HTMLElement).style.width = `${Math.max(0, (left / (SECONDS * 1000)) * 100)}%`;
    // The last five seconds are counted down aloud.
    const s = Math.ceil(left / 1000);
    if (s < second) {
      second = s;
      if (s > 0 && s <= 5) sound("tick", s);
    }
    if (left <= 0) finish(false);
  };
  timer = window.setInterval(tick, 100);

  function finish(quit: boolean) {
    clearInterval(timer);
    clearTimeout(counting);
    clearTimeout(resting);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", onLeave);
    const old = app.S.skills.best[m.id] ?? 0;
    if (score > old) app.S.skills.best[m.id] = score;
    for (let i = 0; i < Math.floor(n / 5); i++) countAnswer();
    save("skills", "log");
    if (quit) return go();
    sound("timeup");
    sound(score > old ? "record" : "done", 0, 0.55);
    stage("end",
      h("div", { class: "end-art score" }, h("b", {}, String(score))),
      h("h1", {}, score > old ? "Neuer Rekord!" : !n ? "Zeit um!" : hits / n >= 0.7 ? "Super!" : hits / n >= 0.4 ? "Gut gemacht!" : "Das wird noch!"),
      n > 0 && h("p", { class: "muted" }, `${hits} von ${n} richtig, längste Serie ${best}${old && score <= old ? `, Rekord ${old}` : ""}`),
      h("div", { class: "col" }, h("button", { class: "btn", type: "button", onclick: () => run(m) }, "Noch mal"), h("button", { class: "btn ghost", type: "button", onclick: cheat }, "Spickzettel"), h("button", { class: "btn ghost", type: "button", onclick: () => go() }, "Fertig")),
    );
  }
  countdown();
}
