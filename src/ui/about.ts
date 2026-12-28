// "Erzähl mir von euch": the few things worth telling the app, mostly by tapping.

import { app, go, meetPeople, save, sheet, toast } from "../app";
import { h } from "./dom";

const FAMILY: [string, string][] = [
  ["Mutter", "anne"], ["Vater", "baba"], ["Schwester", "kız kardeş"], ["Bruder", "erkek kardeş"],
  ["Oma", "anneanne, babaanne"], ["Opa", "dede"], ["Tante", "teyze, hala"], ["Onkel", "amca, dayı"],
];
const LIKES = ["Kochen", "Fußball", "Musik", "Reisen", "Filme", "Sport", "Spiele", "Tiere", "Technik", "Natur"];

export function aboutSheet() {
  const f = app.S.profile;
  const text = (id: string, label: string, value: string) => {
    const i = h("input", { id, class: "field", type: "text", autocomplete: "off", maxlength: "40" });
    i.value = value;
    return { i, el: h("label", { class: "lab", for: id }, label, i) };
  };
  const toggle = (label: string, on: boolean, flip: (on: boolean) => void, sub?: string) => {
    const b: HTMLButtonElement = h("button", { class: "chip pickable", type: "button", "aria-pressed": String(on), onclick: () => {
      const now = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(now));
      flip(now);
    } }, label, sub && h("small", { lang: "tr" }, sub));
    return b;
  };

  const me = text("me", "Dein Name", f.learnerName);
  const her = text("her", "Name deiner Freundin", f.partnerName);

  // One name field per chosen person; the name is optional.
  const people = new Map(f.about.family.map((x) => [x.role, x.name]));
  const names = h("div", { class: "col" });
  const drawNames = () => names.replaceChildren(...FAMILY.filter(([role]) => people.has(role)).map(([role]) => {
    const i = h("input", { class: "field", type: "text", autocomplete: "off", maxlength: "40", placeholder: `Name (${role}), wenn du magst`, "aria-label": `Name, ${role}` });
    i.value = people.get(role)!;
    i.addEventListener("input", () => people.set(role, i.value));
    return i;
  }));
  drawNames();

  const likes = new Set(f.about.likes);
  const visit = h("input", { id: "visit", class: "field", type: "date" });
  visit.value = f.about.visit;

  // Closing saves, whichever way: nothing typed here gets lost.
  const state = () => JSON.stringify([me.i.value.trim(), her.i.value.trim(), [...people].map(([r, n]) => [r, n.trim()]), [...likes], visit.value]);
  const before = state();
  const commit = (finished: boolean) => {
    const first = !app.S.profile.about.at;
    if (state() === before && !(finished && first)) return;
    const p = app.S.profile;
    p.learnerName = me.i.value.trim();
    p.partnerName = her.i.value.trim();
    p.about = { at: Date.now(), family: [...people].map(([role, name]) => ({ role, name: name.trim() })), likes: [...likes], visit: visit.value };
    meetPeople();
    save("profile");
    toast(first ? "Schön, euch kennenzulernen!" : "Gespeichert", first ? "accept" : "note");
  };
  let finished = false;

  const d: HTMLDialogElement = sheet("Über euch",
    h("div", { class: "col about-form" },
      me.el, her.el,
      h("h3", {}, "Wen triffst du aus ihrer Familie?"),
      h("div", { class: "chips" }, FAMILY.map(([role, tr]) => toggle(role, people.has(role), (on) => {
        if (on) people.set(role, "");
        else people.delete(role);
        drawNames();
      }, tr))),
      names,
      h("h3", {}, "Was magst du?"),
      h("div", { class: "chips" }, LIKES.map((x) => toggle(x, likes.has(x), (on) => (on ? likes.add(x) : likes.delete(x))))),
      h("label", { class: "lab", for: "visit" }, "Nächster Besuch bei ihnen", visit),
      h("button", { class: "btn wide", type: "button", onclick: () => {
        finished = true;
        d.close();
      } }, "Fertig")));
  d.addEventListener("close", () => {
    commit(finished);
    if (document.querySelector(".room")) go();
  });
}
