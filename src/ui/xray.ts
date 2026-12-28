// Sentence X-ray: paste a message, see what every piece does.

import { addCard, app, go, stage, toast } from "../app";
import { xray, type Xray, type XrayWord } from "../ai";
import { errorText } from "../platform";
import { block, ROLE_DE } from "./blocks";
import { askSheet } from "./ask";
import { h, iconBtn } from "./dom";
import { errorSound, sound } from "../sound";

const SAMPLES = ["Napıyosun? Akşama bize gelsene", "Annem seni yemeğe bekliyor", "Yarın işten sonra görüşelim mi?"];

export function xrayView() {
  const back = app.tab;
  let ctl: AbortController | null = null;
  const input = h("textarea", { id: "xray-in", class: "field", rows: 3, lang: "tr", placeholder: "Türkische Nachricht einfügen", "aria-label": "Türkischer Text" });
  const out = h("div", { class: "xr-out", "aria-live": "polite" });
  const btn = h("button", { class: "btn wide", type: "button", onclick: () => run() }, "Durchleuchten");
  stage("xray", h("header", { class: "stagebar" }, iconBtn("close", "Schließen", () => { ctl?.abort(); go(back); }), h("h1", {}, "Satz-Röntgen"), h("span", {})),
    h("div", { class: "box" }, input,
      h("div", { class: "chips" }, SAMPLES.map((s) => h("button", { class: "chip", type: "button", lang: "tr", onclick: () => { input.value = s; run(); } }, s))),
      btn, out));

  async function run() {
    if (ctl) return ctl.abort();
    const text = input.value.trim();
    if (!text) return input.focus();
    if (!app.P.sample) return out.replaceChildren(h("p", { class: "notice" }, "Das Röntgen macht Claude. Öffne die App in claude.ai."));
    ctl = new AbortController();
    btn.textContent = "Anhalten";
    sound("scan");
    out.replaceChildren(h("div", { class: "scan", lang: "tr" }, h("p", {}, text), h("i")));
    try {
      out.replaceChildren(show(await xray(app.P.sample, app.S, text, ctl.signal)));
      sound("reveal");
    } catch (e) {
      errorSound(e);
      out.replaceChildren(h("p", { class: "notice" }, errorText(e)));
    }
    ctl = null;
    btn.textContent = "Durchleuchten";
  }
}

function show(x: Xray): HTMLElement {
  const detail = h("div", { class: "xr-detail" });
  const pick = (w: XrayWord, el: HTMLElement) => {
    el.parentElement!.querySelectorAll(".on").forEach((e) => e.classList.remove("on"));
    el.classList.add("on");
    detail.replaceChildren(
      h("div", { class: "xr-parts" }, w.parts.map((p) => h("div", {}, block(p.t, p.role), h("small", {}, p.de || ROLE_DE[p.role])))),
      h("p", {}, h("b", {}, w.de)),
      w.base && w.base !== w.w ? h("p", { class: "muted" }, "Grundform: ", h("span", { lang: "tr" }, w.base)) : "",
      h("div", { class: "row" },
        h("button", { class: "btn small ghost", type: "button", onclick: () => (addCard({ tr: w.base || w.w, de: w.de, note: x.tr.length < 90 ? `Aus: ${x.tr}` : undefined, topic: "Aus Nachrichten" }, "xray") ? toast("Zu den Karten gelegt", "card") : toast("Gibt es schon", "nudge")) }, "Als Karte merken"),
        h("button", { class: "btn small ghost", type: "button", onclick: () => askSheet(`„${w.w}“ im Satz: ${x.tr}`) }, "Fragen")));
  };
  const words = h("div", { class: "xr-words", lang: "tr" }, x.words.map((w) => {
    const b: HTMLButtonElement = h("button", { type: "button", class: "xr-word", onclick: () => pick(w, b) }, h("span", { class: "bw" }, w.parts.map((p) => block(p.t, p.role))), h("small", { lang: "de" }, w.de));
    return b;
  }));
  const el = h("div", { class: "xr" }, h("p", { class: "xr-de" }, x.de), x.tone && h("p", { class: "muted" }, x.tone), words, detail,
    x.replies.length > 0 && h("details", { class: "xr-reply" }, h("summary", {}, "Was könnte ich antworten?"), x.replies.map((r) => h("p", {}, h("b", { lang: "tr" }, r.tr), h("small", {}, r.de)))));
  const first = words.querySelector<HTMLElement>(".xr-word");
  if (first) {
    const i = x.words.findIndex((w) => w.parts.length > 1);
    const w = i < 0 ? 0 : i;
    pick(x.words[w], words.children[w] as HTMLElement);
  }
  return el;
}
