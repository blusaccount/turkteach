// Vocabulary: topics as tiles, cards scheduled by the memory model.

import { addCard, app, room, save, sheet, toast } from "../app";
import { TOPICS } from "../content/phrases";
import { cardItems } from "../learn/session";
import { dueCards, isKnown, newCards, type Card } from "../state";
import { fold } from "../tr/check";
import { h, icon, iconBtn, type Child } from "./dom";
import { play, turkishInput } from "./player";

const practise = (topic?: string) => {
  const mine = topic ? app.S.cards.filter((c) => c.topic === topic) : app.S.cards;
  const due = dueCards(mine).slice(0, 12);
  let items = cardItems(due, newCards(mine).slice(0, due.length > 8 ? 2 : 5));
  // Nothing due and nothing new: refresh the shakiest ones.
  if (!items.length) items = cardItems([...mine].sort((a, b) => a.m.s - b.m.s).slice(0, 8), []);
  play(items, { kind: "words" });
};

const strength = (c: Card) => {
  const n = !c.m.reps ? 0 : c.m.s < 3 ? 1 : c.m.s < 14 ? 2 : 3;
  return h("span", { class: "dots3", role: "img", "aria-label": ["neu", "frisch", "gefestigt", "sitzt"][n] }, [0, 1, 2].map((i) => h("i", { class: i < n ? "on" : "" })));
};

function cardRow(c: Card, refresh: () => void): HTMLElement {
  return h("li", {}, h("details", {},
    h("summary", {}, h("b", { lang: "tr" }, c.tr), h("span", {}, c.de), strength(c)),
    h("div", { class: "more" }, c.note && h("p", {}, c.note),
      c.source !== "starter" && h("button", { class: "btn ghost small", type: "button", onclick: () => {
        app.S.cards = app.S.cards.filter((x) => x !== c);
        save("deck");
        toast("Karte entfernt");
        refresh();
      } }, icon("trash", 18), "Entfernen"),
      !c.note && c.source === "starter" && h("p", { class: "muted" }, c.m.reps ? `Nächstes Mal: ${new Date(c.m.due).toLocaleDateString("de-DE", { day: "numeric", month: "long" })}` : "Noch nicht geübt."))));
}

function topicSheet(topic: string) {
  const list = h("ul", { class: "cardlist" });
  const draw = () => list.replaceChildren(...app.S.cards.filter((c) => c.topic === topic).map((c) => cardRow(c, draw)));
  draw();
  const d = sheet(topic, h("button", { class: "btn wide", type: "button", onclick: () => { d.close(); practise(topic); } }, "Üben"), list);
}

function addSheet() {
  const de = h("input", { id: "new-de", class: "field", type: "text", placeholder: "Auf Deutsch", "aria-label": "Auf Deutsch" });
  const submit = () => {
    if (!tr.input.value.trim()) return tr.input.focus();
    if (!de.value.trim()) return de.focus();
    if (addCard({ tr: tr.input.value, de: de.value, topic: "Eigene" }, "own")) {
      toast("Zu den Karten gelegt");
      d.close();
      refreshRoom();
    } else toast("Diese Karte gibt es schon");
  };
  const tr = turkishInput("new-tr", "Auf Türkisch", () => de.focus(), undefined, false);
  tr.input.placeholder = "Auf Türkisch";
  de.addEventListener("keydown", (e) => e.key === "Enter" && submit());
  const d = sheet("Eigene Karte", h("div", { class: "col" }, tr.el, de, h("button", { class: "btn", type: "button", onclick: submit }, "Hinzufügen")));
}

let holder: HTMLElement | null = null;
const refreshRoom = () => holder?.replaceWith(view());

function view(): HTMLElement {
  const { cards } = app.S;
  const due = dueCards(cards).length;
  const known = cards.filter(isKnown).length;
  const seen = cards.filter((c) => c.m.reps).length;
  const extra = [...new Set(cards.map((c) => c.topic))].filter((t) => !TOPICS.some((x) => x.id === t));

  const tile = (id: string, ic: string): Child => {
    const mine = cards.filter((c) => c.topic === id);
    const k = mine.filter((c) => c.m.reps).length;
    return h("button", { type: "button", class: "topic", onclick: () => topicSheet(id) }, icon(ic, 26), h("b", {}, id), h("span", { class: "mini" }, h("i", { style: `width:${mine.length ? (k / mine.length) * 100 : 0}%` })), h("small", {}, `${k} / ${mine.length}`));
  };

  const results = h("ul", { class: "cardlist" });
  const grid = h("div", { class: "topics" }, TOPICS.map((t) => tile(t.id, t.icon)), extra.map((t) => tile(t, "spark")));
  const search = h("input", { id: "search", class: "field", type: "search", placeholder: "Suchen, Türkisch oder Deutsch", "aria-label": "Karten suchen" });
  search.addEventListener("input", () => {
    const q = fold(search.value.trim().toLocaleLowerCase("tr"));
    grid.hidden = !!q;
    results.replaceChildren(...(q ? cards.filter((c) => fold((c.tr + " " + c.de).toLocaleLowerCase("tr")).includes(q)).slice(0, 40).map((c) => cardRow(c, () => search.dispatchEvent(new Event("input")))) : []));
    if (q && !results.children.length) results.append(h("li", { class: "muted" }, "Nichts gefunden."));
  });

  return (holder = h("div", { class: "words" },
    h("section", { class: "band blue" }, h("header", { class: "top" }, h("h1", {}, "Wörter"), iconBtn("plus", "Eigene Karte", addSheet)),
      h("div", { class: "figures" }, h("div", {}, h("b", {}, String(due)), h("small", {}, "jetzt dran")), h("div", {}, h("b", {}, String(seen)), h("small", {}, "begonnen")), h("div", {}, h("b", {}, String(known)), h("small", {}, "sitzen"))),
      h("button", { class: "btn wide light", type: "button", onclick: () => practise() }, due ? `${Math.min(12, due)} wiederholen` : "Neue Wörter")),
    h("div", { class: "below" }, search, results, grid)));
}
room("words", view);
