import { app, go, save, sheet } from "../app";
import { aboutSheet } from "./about";
import { h, icon } from "./dom";
import { sound } from "../sound";

export function settings() {
  const f = app.S.profile;
  const auto = h("input", { id: "auto", type: "checkbox", role: "switch", checked: f.autoDream });
  auto.addEventListener("change", () => { f.autoDream = auto.checked; save("profile"); });
  const sounds = h("input", { id: "sounds", type: "checkbox", role: "switch", checked: f.sounds });
  sounds.addEventListener("change", () => {
    f.sounds = sounds.checked;
    save("profile");
    if (f.sounds) sound("on");
  });
  const d: HTMLDialogElement = sheet("Einstellungen",
    h("div", { class: "col" },
      h("button", { class: "strip", type: "button", onclick: () => { d.close(); aboutSheet(); } }, icon("heart", 24), h("span", {}, h("b", {}, "Über euch"), h("small", {}, "Namen, Familie, Interessen, nächster Besuch")), icon("next", 20)),
      h("label", { class: "switch", for: "sounds" }, h("span", {}, h("b", {}, "Töne")), sounds),
      h("label", { class: "switch", for: "auto" }, h("span", {}, h("b", {}, "Von selbst träumen"), h("small", {}, "Höchstens einmal am Tag, wenn genug Neues da ist. Zählt auf dein Claude-Limit.")), auto),
      h("p", { class: "muted small" }, app.store.remote ? "Dein Lernstand liegt privat bei dieser Seite und ist auf allen Geräten gleich." : "Dein Lernstand liegt nur in diesem Browser.")));
  d.addEventListener("close", () => document.querySelector(".room") && go());
}
