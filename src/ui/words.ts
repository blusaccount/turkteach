// Vocabulary: topics as tiles, cards scheduled by the memory model.

import { addCard, app, room, save, sheet, toast } from "../app";
import { TOPICS } from "../content/phrases";
import { cardItems } from "../learn/session";
import { dueCards, isKnown, newCards, type Card } from "../state";
import { fold } from "../tr/check";
import { h, icon, iconBtn, type Child } from "./dom";
import { play, turkishInput } from "./player";

export const practiseWords = (topic?: string) => {
  const mine = topic ? app.S.cards.filter((c) => c.topic === topic) : app.S.cards;
  const due = dueCards(mine).slice(0, 12);
  let items = cardItems(due, newCards(mine).slice(0, due.length > 8 ? 2 : 5));
  // Nothing due and nothing new: refresh the shakiest ones.
  if (!items.length) items = cardItems([...mine].sort((a, b) => a.m.s - b.m.s).slice(0, 8), []);
  play(items, { kind: "words", topic });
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
        const at = app.S.cards.indexOf(c);
        const redraw = () => {
          save("deck");
          refresh();
          refreshRoom();
        };
        app.S.cards.splice(at, 1);
        redraw();
        toast("Karte entfernt", "drop", () => {
          app.S.cards.splice(at, 0, c);
          redraw();
        });
      } }, icon("trash", 18), "Entfernen"),
      !c.note && c.source === "starter" && h("p", { class: "muted" }, c.m.reps ? `Nächstes Mal: ${new Date(c.m.due).toLocaleDateString("de-DE", { day: "numeric", month: "long" })}` : "Noch nicht geübt."))));
}

function topicSheet(topic: string) {
  const list = h("ul", { class: "cardlist" });
  const practise = h("button", { class: "btn wide", type: "button", onclick: () => { d.close(); practiseWords(topic); } }, "Üben");
  const draw = () => {
    const cards = app.S.cards.filter((c) => c.topic === topic);
    practise.hidden = !cards.length;
    list.replaceChildren(...cards.map((c) => cardRow(c, draw)));
  };
  draw();
  const d = sheet(topic, practise, list);
}

function addSheet() {
  const de = h("input", { id: "new-de", class: "field", type: "text", placeholder: "Auf Deutsch", "aria-label": "Auf Deutsch" });
  const submit = () => {
    if (!tr.input.value.trim()) return tr.input.focus();
    if (!de.value.trim()) return de.focus();
    if (addCard({ tr: tr.input.value, de: de.value, topic: "Eigene" }, "own")) {
      toast("Zu den Karten gelegt", "card");
      d.close();
      refreshRoom();
    } else toast("Diese Karte gibt es schon", "nudge");
  };
  const tr = turkishInput("new-tr", "Auf Türkisch", () => de.focus(), undefined, false);
  tr.input.placeholder = "Auf Türkisch";
  de.addEventListener("keydown", (e) => e.key === "Enter" && submit());
  const d = sheet("Eigene Karte", h("div", { class: "col" }, tr.el, de, h("button", { class: "btn", type: "button", onclick: submit }, "Hinzufügen")));
}

let holder: HTMLElement | null = null;
const refreshRoom = () => {
  if (holder?.isConnected) holder.replaceWith(view());
};
/** Stays when the room is drawn again, for example because a dream has finished. */
let query = "";

function view(): HTMLElement {
  const { cards } = app.S;
  const due = dueCards(cards).length;
  const known = cards.filter(isKnown).length;
  const seen = cards.filter((c) => c.m.reps).length;
  const extra = [...new Set(cards.map((c) => c.topic))].filter((t) => !TOPICS.some((x) => x.id === t));

  const tile = (id: string, ic: string, i: number): Child => {
    const mine = cards.filter((c) => c.topic === id);
    const k = mine.filter((c) => c.m.reps).length;
    return h("button", { type: "button", class: "topic", "data-course": String(i % 4), onclick: () => topicSheet(id) },
      h("span", { class: "ring", style: `--f:${mine.length ? k / mine.length : 0}` }, h("span", {}, icon(ic, 24))), h("small", {}, `${k}/${mine.length}`), h("b", {}, id));
  };
  const top = dueCards(cards)[0] ?? newCards(cards)[0];
  const part = (n: number) => `width:${(n / cards.length) * 100}%`;

  const results = h("ul", { class: "cardlist" });
  const grid = h("div", { class: "topics" }, TOPICS.map((t, i) => tile(t.id, t.icon, i)), extra.map((t, i) => tile(t, "spark", TOPICS.length + i)));
  const search = h("input", { id: "search", class: "field", type: "search", placeholder: "Türkisch oder Deutsch suchen", "aria-label": "Karten suchen" });
  search.value = query;
  const find = () => {
    query = search.value;
    const q = fold(search.value.trim().toLocaleLowerCase("tr"));
    grid.hidden = !!q;
    results.replaceChildren(...(q ? cards.filter((c) => fold((c.tr + " " + c.de).toLocaleLowerCase("tr")).includes(q)).slice(0, 40).map((c) => cardRow(c, () => {})) : []));
    if (q && !results.children.length) results.append(h("li", { class: "muted" }, "Nichts gefunden."));
  };
  search.addEventListener("input", find);
  if (query) find();

  return (holder = h("div", { class: "words" },
    h("section", { class: "band blue" }, h("header", { class: "top" }, h("h1", {}, "Wörter"), iconBtn("plus", "Eigene Karte", addSheet)),
      h("button", { class: "deck", type: "button", onclick: () => practiseWords() },
        h("span", { class: "deck-card" }, top ? h("b", { lang: "tr" }, top.tr.split(" / ")[0]) : h("b", {}, "Alles geschafft!"), h("span", { class: "btn" }, due ? `${Math.min(12, due)} wiederholen` : top ? "Neue Wörter" : "Auffrischen"))),
      h("div", { class: "stock" }, h("div", { class: "stockbar", "aria-hidden": "true" }, h("i", { class: "known", style: part(known) }), h("i", { style: part(Math.max(0, seen - known)) })),
        h("p", {}, h("span", {}, `${known} ${known === 1 ? "sitzt" : "sitzen"}`), h("span", {}, `${Math.max(0, seen - known)} in Arbeit`), h("span", {}, `${cards.length - Math.max(seen, known)} neu`)))),
    h("div", { class: "below" }, search, results, grid)));
}
room("words", view);
