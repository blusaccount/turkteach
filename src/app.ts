// Shared app context: state, saving, navigation between the four rooms, and small overlays.

import { loadPlatform, type Platform } from "./platform";
import { loadState, openStore, packDeck, trimLog, type Store } from "./store";
import type { AppState, Card } from "./state";
import { cardId } from "./content/phrases";
import { dayKey, dueCards } from "./state";
import { freshMemo } from "./learn/fsrs";
import { setPeople } from "./tr/lexicon";
import { sound, type SoundName } from "./sound";
import { h, icon, iconBtn, type Child } from "./ui/dom";

export type Tab = "table" | "words" | "family" | "dreams";

export const app = {} as { P: Platform; store: Store; S: AppState; tab: Tab };
export const root = document.getElementById("app")!;

type Part = "deck" | "profile" | "log" | "skills";
export function save(...parts: Part[]) {
  const { S, store } = app;
  for (const p of parts) {
    if (p === "deck") store.save("deck2", packDeck(S.cards));
    if (p === "log") store.save("log2", (S.log = trimLog(S.log)));
    if (p === "skills") {
      const keep = Object.keys(S.skills.days).sort().slice(-60);
      S.skills.days = Object.fromEntries(keep.map((k) => [k, S.skills.days[k]]));
      store.save("skills2", S.skills);
    }
    if (p === "profile") {
      const f = S.profile;
      f.dreams = f.dreams.slice(-20);
      f.history = f.history.slice(-8);
      f.scenarios = f.scenarios.slice(-10);
      f.drills = f.drills.slice(-40);
      store.save("profile2", f);
    }
  }
}

export async function boot(): Promise<void> {
  app.P = await loadPlatform();
  app.store = await openStore(app.P);
  app.store.onSaved = (ok) => {
    if (ok === saved) return;
    saved = ok;
    document.querySelectorAll<HTMLElement>(".unsaved").forEach((x) => (x.hidden = ok));
    toast(ok ? "Jetzt ist alles gespeichert" : "Speichern klappt gerade nicht. Ich versuche es weiter.", ok ? "note" : "error");
  };
  await load();
}
export async function load() {
  const { state, fresh, night } = await loadState(app.store);
  app.S = state;
  meetPeople();
  if (night) save("profile");
  if (fresh) save("deck", "profile", "log", "skills");
}

let saved = true;

/** The learner's own people appear in the exercises. */
export const meetPeople = () => setPeople([app.S.profile.partnerName, ...app.S.profile.about.family.map((x) => x.name)]);

/** One more answer today: fills the tea glass and the counters. */
export function countAnswer() {
  const d = app.S.skills.days;
  d[dayKey()] = (d[dayKey()] ?? 0) + 1;
  app.S.log.reviews++;
}

export function addCard(c: { tr: string; de: string; note?: string; topic?: string }, source: Card["source"]): boolean {
  const id = cardId(c.tr);
  if (!id || app.S.cards.some((x) => x.id === id)) return false;
  app.S.cards.push({ id, tr: c.tr.trim(), de: c.de.trim(), note: c.note, topic: c.topic ?? "Aus Gesprächen", source, added: Date.now(), m: freshMemo() });
  save("deck");
  return true;
}

// ------------------------------------------------------------------ navigation

const rooms = {} as Record<Tab, () => HTMLElement>;
export const room = (t: Tab, f: () => HTMLElement) => (rooms[t] = f);

const TABS: [Tab, string, string][] = [
  ["table", "Lernen", "table"],
  ["words", "Wörter", "cards"],
  ["family", "Familie", "chat"],
  ["dreams", "Träume", "moon"],
];

function tabbar(): HTMLElement {
  const t = app.tab;
  const dreamt = t !== "dreams" && !!app.S.profile.pending;
  const due = t !== "words" ? dueCards(app.S.cards).length : 0;
  return h("nav", { class: "tabbar", "aria-label": "Bereiche" },
    TABS.map(([id, label, ic]) =>
      h("button", { type: "button", "aria-current": id === t ? "page" : null, onclick: () => go(id) }, h("span", { class: "tab-ic" }, icon(ic, 24), id === "dreams" && dreamt && h("i", { class: "badge" }), id === "words" && due > 0 && h("i", { class: "badge n", "aria-label": `${due} zu wiederholen` }, String(Math.min(due, 99)))), h("span", {}, label)),
    ),
    h("p", { class: "unsaved", role: "status", hidden: saved }, "Noch nicht gespeichert"),
  );
}
/** Only the marks on the tabs, so that whatever is open above them stays as it is. */
export const refreshTabs = () => document.querySelector(".tabbar")?.replaceWith(tabbar());

/** `keep` redraws the room without jumping to its top. */
export function go(t: Tab = app.tab ?? "table", keep = false) {
  const y = keep ? window.scrollY : 0;
  app.tab = t;
  root.replaceChildren(h("main", { class: `room room-${t}` }, rooms[t]()), tabbar());
  window.scrollTo(0, y);
  guard();
}

/** A full-screen activity without the tab bar. */
export function stage(cls: string, ...children: Child[]): HTMLElement {
  const el = h("main", { class: `stage ${cls}` }, ...children);
  root.replaceChildren(el);
  window.scrollTo(0, 0);
  guard();
  return el;
}

// ------------------------------------------------------------------ the browser's back button

const deep = () => app.tab !== "table" || !!document.querySelector("dialog[open], .stage");
let guarded = !!(history.state as { deep?: boolean } | null)?.deep;

/** One history entry stands between any inner screen and leaving the app. */
function guard() {
  if (guarded || !deep()) return;
  try {
    history.pushState({ deep: true }, "");
    guarded = true;
  } catch {
    /* no history in this frame: back leaves the page, as before */
  }
}
window.addEventListener("popstate", () => {
  if (!app.S) return;
  guarded = false;
  const top = [...document.querySelectorAll<HTMLDialogElement>("dialog[open]")].at(-1);
  const close = document.querySelector<HTMLElement>(".stage .stagebar .icon-btn");
  if (top) top.close();
  else if (close) close.click();
  else if (document.querySelector(".stage")) go();
  else if (app.tab !== "table") go("table");
  guard();
});

// ------------------------------------------------------------------ overlays

export function sheet(title: string, ...children: Child[]): HTMLDialogElement {
  const d = h("dialog", { class: "sheet", "aria-label": title });
  const close = () => {
    sound("close");
    d.close();
  };
  d.append(h("div", { class: "sheet-in" }, h("header", {}, h("h2", {}, title), iconBtn("close", "Schließen", close)), h("div", { class: "sheet-body" }, ...children)));
  d.addEventListener("click", (e) => e.target === d && close());
  d.addEventListener("cancel", () => sound("close")); // Escape
  d.addEventListener("close", () => {
    const note = d.querySelector(".toast");
    if (note) document.body.append(note);
    d.remove();
  });
  document.body.append(d);
  d.showModal();
  guard();
  sound("open");
  return d;
}

let toastTimer = 0;
/** A short note. An open window lies above the page, so there the note goes inside it. */
export function toast(text: string, snd: SoundName = "note", undo?: () => void) {
  sound(snd);
  document.querySelector(".toast")?.remove();
  const t = h("div", { class: "toast", role: "status" }, text, undo && h("button", { type: "button", onclick: () => {
    t.remove();
    undo();
  } }, "Rückgängig"));
  ([...document.querySelectorAll("dialog[open]")].at(-1) ?? document.body).append(t);
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => t.remove(), undo ? 7000 : 2600);
}
