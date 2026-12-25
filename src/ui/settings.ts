import { app, go, save, sheet } from "../app";
import { h } from "./dom";

export function settings() {
  const f = app.S.profile;
  const field = (id: string, label: string, value: string, set: (v: string) => void) => {
    const i = h("input", { id, class: "field", type: "text", autocomplete: "off" });
    i.value = value;
    i.addEventListener("change", () => { set(i.value.trim().slice(0, 40)); save("profile"); });
    return h("label", { class: "lab", for: id }, label, i);
  };
  const auto = h("input", { id: "auto", type: "checkbox", role: "switch", checked: f.autoDream });
  auto.addEventListener("change", () => { f.autoDream = auto.checked; save("profile"); });
  const d = sheet("Einstellungen",
    h("div", { class: "col" },
      field("me", "Dein Name", f.learnerName, (v) => (f.learnerName = v)),
      field("her", "Name deiner Freundin", f.partnerName, (v) => (f.partnerName = v)),
      h("label", { class: "switch", for: "auto" }, h("span", {}, h("b", {}, "Von selbst träumen"), h("small", {}, "Höchstens einmal am Tag, wenn genug Neues da ist. Zählt auf dein Claude-Limit.")), auto),
      h("p", { class: "muted small" }, app.store.remote ? "Dein Lernstand liegt privat bei dieser Seite und ist auf allen Geräten gleich." : "Dein Lernstand liegt nur in diesem Browser.")));
  d.addEventListener("close", () => document.querySelector(".room") && go());
}
