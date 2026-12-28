// Written role-play with her family. You lead, Claude answers in character, corrects gently
// and ticks off three small missions.

import { addCard, app, go, room, save, stage, toast } from "../app";
import { chatTurn, secondOpinion, type Correction, type Turn } from "../ai";
import { STARTER_SCENES } from "../content/scenes";
import { errorText } from "../platform";
import type { Mistake, Scenario } from "../state";
import { countAnswer } from "../app";
import { NAME, PERSON_COURSE, personOf, portrait, type Person } from "./people";
import { askSheet } from "./ask";
import { h, icon, iconBtn } from "./dom";
import { xrayView } from "./xray";
import { errorSound, sound } from "../sound";

const played = (title: string) => app.S.log.sessions.some((s) => s.scenario === title);

const who = (p: Person) => (p === "sevgili" && app.S.profile.partnerName) || NAME[p];

function view(): HTMLElement {
  const dreamt = app.S.profile.scenarios;
  const card = (s: Scenario) => {
    const p = personOf(s);
    return h("button", { type: "button", class: "scene", "data-course": String(PERSON_COURSE[p]), onclick: () => openChat(s) },
      h("span", { class: "sc-pic" }, portrait(p), s.source === "dream" ? h("i", { class: "sc-mark", title: "Aus deinem Traum" }, icon("moon", 18)) : played(s.title) && h("i", { class: "sc-mark ok", title: "Schon gespielt" }, icon("check", 18))),
      h("b", {}, s.title), s.source === "dream" ? h("small", {}, "Aus deinem Traum") : h("small", {}, who(p)));
  };
  return h("div", { class: "family" },
    h("section", { class: "band red" }, h("header", { class: "top" }, h("h1", {}, "Familie")),
      h("button", { type: "button", class: "strip light", onclick: () => xrayView() }, icon("lens", 28), h("span", {}, h("b", {}, "Nachricht bekommen?"), h("small", {}, "Einfügen und Wort für Wort verstehen")), icon("next", 20))),
    h("div", { class: "below" },
      !app.P.sample && h("p", { class: "notice" }, "Die Gespräche schreibt Claude. Öffne die App in claude.ai, dann läuft das über dein normales Abo."),
      h("div", { class: "scenes" }, [...dreamt].reverse().map(card), STARTER_SCENES.map(card))),
  );
}
room("family", view);

function openChat(scene: Scenario) {
  const person = personOf(scene);
  sound("knock");
  const turns: Turn[] = [];
  let done: number[] = [];
  let hint: { tr: string; de: string } | null = null;
  let ctl: AbortController | null = null;
  const fixes: { c: Correction; m: Mistake }[] = [];

  const goals = h("ul", { class: "goals", "aria-label": "Missionen" }, scene.goals.map((g) => h("li", {}, icon("check", 16), g)));
  const log = h("div", { class: "log", role: "log" });
  const input = h("textarea", { id: "chat-in", rows: 1, lang: "tr", placeholder: "Schreib auf Türkisch …", "aria-label": "Deine Nachricht", autocapitalize: "sentences", autocorrect: "off", spellcheck: "false" });
  const send = h("button", { class: "icon-btn solid", type: "button", "aria-label": "Senden", onclick: () => submit() }, icon("send"));
  const letters = h("div", { class: "letters" }, ["ç", "ğ", "ı", "ö", "ş", "ü"].map((l) => h("button", { type: "button", "aria-label": `Buchstabe ${l}`, onpointerdown: (e: Event) => e.preventDefault(), onclick: () => {
    const a = input.selectionStart;
    input.setRangeText(l, a, input.selectionEnd, "end");
    input.focus();
  } }, l)));
  const hintBox = h("div", { class: "hintbox" });
  const grow = () => {
    input.style.height = "auto";
    input.style.height = Math.min(120, input.scrollHeight) + "px";
  };
  input.addEventListener("input", grow);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  });

  stage("chat",
    h("header", { class: "stagebar" }, iconBtn("close", "Gespräch beenden", end), h("span", { class: "face", "data-course": String(PERSON_COURSE[person]) }, portrait(person)), scene.source === "dream" ? h("h1", {}, scene.title) : h("h1", {}, h("span", {}, who(person)), h("small", {}, scene.title)), h("button", { class: "btn small", type: "button", onclick: end }, "Fertig")),
    goals,
    h("div", { class: "box" }, h("p", { class: "setting" }, scene.setting), log),
    h("footer", { class: "foot" }, hintBox, letters, h("div", { class: "composer" }, iconBtn("bulb", "Was könnte ich schreiben?", showHint), input, send)));

  function showHint() {
    if (hintBox.firstChild) return hintBox.replaceChildren();
    if (!hint) return toast("Einen Moment noch", "nudge");
    const x = hint;
    hintBox.replaceChildren(h("button", { type: "button", class: "hintcard", onclick: () => { input.value = x.tr; hintBox.replaceChildren(); input.focus(); grow(); } }, h("small", {}, "Zum Beispiel"), h("b", {}, x.de), h("em", {}, "Türkisch zeigen und übernehmen")));
  }

  const scroll = () => requestAnimationFrame(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }));

  function bubble(t: Turn): HTMLElement {
    if (t.who === "you") return h("div", { class: "msg you" }, h("p", { lang: "tr" }, t.tr));
    const de = h("small", { hidden: true }, t.de ?? "");
    return h("div", { class: "msg them" }, h("p", { lang: "tr" }, t.tr), de,
      h("div", { class: "msgbar" }, t.de && h("button", { type: "button", class: "link", onclick: (e: Event) => { de.hidden = !de.hidden; (e.currentTarget as HTMLElement).textContent = de.hidden ? "Übersetzen" : "Ausblenden"; } }, "Übersetzen"),
        h("button", { type: "button", class: "link", onclick: () => askSheet(`${t.tr} (${t.de ?? ""})`) }, "Fragen")));
  }

  function fixCard(c: Correction, m: Mistake): HTMLElement {
    const note = h("p", { class: "muted", role: "status" });
    const el = h("details", { class: "fix" }, h("summary", {}, icon("bulb", 18), h("span", { lang: "tr" }, c.better)),
      h("p", {}, c.why), note,
      h("div", { class: "msgbar" },
        h("button", { type: "button", class: "link", onclick: () => (addCard({ tr: c.better, de: c.de ?? c.why, note: c.de && c.why, topic: "Aus Gesprächen" }, "chat") ? toast("Zu den Karten gelegt", "card") : toast("Gibt es schon", "nudge")) }, "Merken"),
        h("button", { type: "button", class: "link", onclick: async (e: Event) => {
          const b = e.currentTarget as HTMLButtonElement;
          b.disabled = true;
          note.textContent = "Wird unabhängig geprüft …";
          try {
            const r = await secondOpinion(app.P.sample!, c);
            note.textContent = r.note;
            if (!r.holds) {
              app.S.log.mistakes = app.S.log.mistakes.filter((x) => x !== m);
              fixes.splice(fixes.findIndex((f) => f.m === m), 1);
              el.classList.add("revoked");
              save("log");
            }
          } catch (err) {
            note.textContent = errorText(err);
            b.disabled = false;
          }
        } }, "Stimmt das?")));
    return el;
  }

  async function turn() {
    const wait = h("div", { class: "msg them wait" }, h("p", { "aria-label": "schreibt" }, h("i"), h("i"), h("i")));
    log.append(wait);
    scroll();
    ctl = new AbortController();
    send.replaceChildren(icon("stop"));
    send.setAttribute("aria-label", "Anhalten");
    try {
      const r = await chatTurn(app.P.sample!, app.S, scene, turns, done, ctl.signal);
      wait.remove();
      sound("message");
      const mine = turns.at(-1);
      if (mine?.who === "you") {
        if (r.correction) {
          const m: Mistake = { at: Date.now(), kind: "chat", said: r.correction.said, better: r.correction.better, why: r.correction.why };
          app.S.log.mistakes.push(m);
          fixes.push({ c: r.correction, m });
          log.append(fixCard(r.correction, m));
          sound("fix", 0, 0.35);
        } else log.append(h("p", { class: "fine" }, icon("check", 16), "Passt so"));
      }
      const fresh = r.done.filter((d) => !done.includes(d));
      done = r.done;
      fresh.forEach((d) => goals.children[d]?.classList.add("done"));
      if (fresh.length) toast(done.length === scene.goals.length ? "Alle Missionen geschafft!" : "Mission geschafft!", "mission");
      const t: Turn = { who: "them", tr: r.reply_tr, de: r.reply_de };
      turns.push(t);
      const b = bubble(t);
      for (const p of r.phrases)
        b.append(h("button", { type: "button", class: "phrase", onclick: (e: Event) => { addCard({ ...p, topic: "Aus Gesprächen" }, "chat"); (e.currentTarget as HTMLElement).classList.add("got"); toast("Zu den Karten gelegt", "card"); } }, icon("plus", 16), h("span", { lang: "tr" }, p.tr)));
      log.append(b);
      hint = r.hint_tr ? { tr: r.hint_tr, de: r.hint_de } : null;
    } catch (e) {
      errorSound(e);
      wait.remove();
      log.append(h("div", { class: "notice" }, h("p", {}, errorText(e)), h("button", { class: "btn small", type: "button", onclick: (ev: Event) => { (ev.currentTarget as HTMLElement).parentElement!.remove(); turn(); } }, "Noch einmal")));
    }
    ctl = null;
    send.replaceChildren(icon("send"));
    send.setAttribute("aria-label", "Senden");
    scroll();
  }

  function submit() {
    if (ctl) return ctl.abort();
    const text = input.value.trim();
    if (!text) return input.focus();
    if (turns.at(-1)?.who === "you") turns.pop(); // the last try failed; this replaces it
    input.value = "";
    grow();
    hintBox.replaceChildren();
    sound("send");
    const t: Turn = { who: "you", tr: text };
    turns.push(t);
    log.append(bubble(t));
    countAnswer();
    save("skills");
    turn();
  }

  function end() {
    ctl?.abort();
    if (!turns.some((t) => t.who === "you")) return go("family");
    app.S.log.sessions.push({ at: Date.now(), scenario: scene.title, turns: turns.map(({ who, tr }) => ({ who, tr })) });
    save("log", "skills");
    sound(done.length === scene.goals.length ? "learned" : "done");
    const mine = turns.filter((t) => t.who === "you").length;
    stage("end",
      h("div", { class: "end-art score" }, h("b", {}, `${done.length}/${scene.goals.length}`)),
      h("h1", {}, done.length === scene.goals.length ? "Alles geschafft!" : "Bis bald!"),
      h("p", { class: "muted" }, `${mine} ${mine === 1 ? "Nachricht" : "Nachrichten"} auf Türkisch geschrieben`),
      fixes.length ? h("ul", { class: "gains" }, fixes.slice(-4).map(({ c }) => h("li", { class: "wobble", lang: "tr" }, h("s", {}, c.said), h("b", {}, c.better)))) : h("ul", { class: "gains" }, h("li", { class: "good" }, "Keine einzige Korrektur.")),
      h("div", { class: "col" }, h("button", { class: "btn", type: "button", onclick: () => go("family") }, "Fertig")));
  }

  if (app.P.sample) turn();
  else log.append(h("p", { class: "notice" }, "Dieses Gespräch schreibt Claude. Öffne die App in claude.ai."));
}
