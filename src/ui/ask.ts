// "Frag Öğretmen": a question about exactly what is on screen.

import { app, sheet } from "../app";
import { askTeacher } from "../ai";
import { errorText } from "../platform";
import { h, icon } from "./dom";
import { errorSound, sound } from "../sound";

export function askSheet(about: string, first = "") {
  const out = h("div", { class: "answer", "aria-live": "polite" });
  const input = h("textarea", { id: "ask-q", rows: 2, placeholder: "Zum Beispiel: Warum -yi und nicht -i?", "aria-label": "Deine Frage" });
  const send = h("button", { class: "btn", type: "button", onclick: () => ask(input.value) }, "Fragen");
  let ctl: AbortController | null = null;

  async function ask(q: string) {
    if (ctl) return ctl.abort();
    if (!q.trim()) return input.focus();
    ctl = new AbortController();
    send.textContent = "Anhalten";
    sound("send");
    out.replaceChildren(h("p", { class: "thinking" }, "Öğretmen denkt nach"));
    try {
      const text = await askTeacher(app.P.sample!, app.S, about, q.trim(), (t) => out.replaceChildren(h("p", {}, t)), ctl.signal);
      out.replaceChildren(h("p", {}, text));
      sound("message");
    } catch (e) {
      errorSound(e);
      out.replaceChildren(h("p", { class: "err" }, errorText(e)));
    }
    ctl = null;
    send.textContent = "Fragen";
  }

  if (!app.P.sample) {
    sheet("Frag Öğretmen", h("p", {}, "Fragen beantwortet Claude. Das geht nur, wenn du die App in claude.ai öffnest."));
    return;
  }
  const quick = ["Warum ist das so?", "Gib mir zwei Beispiele", "Wie sagt man das im Alltag?"];
  const d = sheet("Frag Öğretmen",
    about && h("p", { class: "about" }, about),
    h("div", { class: "chips" }, quick.map((q) => h("button", { class: "chip", type: "button", onclick: () => ask(q) }, q))),
    h("div", { class: "askbar" }, input, send),
    out,
  );
  d.addEventListener("close", () => ctl?.abort());
  if (first) ask(first);
}

export const askBtn = (about: () => string) =>
  h("button", { class: "btn ghost small", type: "button", onclick: () => askSheet(about()) }, icon("ask", 18), "Fragen");
