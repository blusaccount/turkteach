// Written role-play with her family. You lead, Claude answers in character, corrects gently
// and ticks off three small missions.

import { addCard, app, go, room, save, stage, toast } from "../app";
import { chatTurn, secondOpinion, type Correction } from "../ai";
import { STARTER_SCENES } from "../content/scenes";
import { errorText } from "../platform";
import type { Mistake, OpenChat, Scenario, Turn } from "../state";
import { countAnswer } from "../app";
import { NAME, PERSON_COURSE, personOf, portrait, type Person } from "./people";
import { askSheet } from "./ask";
import { h, icon, iconBtn } from "./dom";
import { xrayView } from "./xray";
import { errorSound, sound } from "../sound";

const openChats = () => (app.S.log.chats ??= []);
const goesOn = (title: string) => openChats().some((c) => c.title === title);
const closed = (title: string, turns: Turn[]) => app.S.log.sessions.push({ at: Date.now(), scenario: title, turns: turns.map(({ who, tr }) => ({ who, tr })) });

const played = (title: string) => app.S.log.sessions.some((s) => s.scenario === title);

const who = (p: Person) => (p === "sevgili" && app.S.profile.partnerName) || NAME[p];

function view(): HTMLElement {
  const dreamt = app.S.profile.scenarios;
  const card = (s: Scenario) => {
    const p = personOf(s);
    return h("button", { type: "button", class: "scene", "data-course": String(PERSON_COURSE[p]), onclick: () => openChat(s) },
      h("span", { class: "sc-pic" }, portrait(p), s.source === "dream" ? h("i", { class: "sc-mark", title: "Aus deinem Traum" }, icon("moon", 18)) : played(s.title) && h("i", { class: "sc-mark ok", title: "Schon gespielt" }, icon("check", 18))),
      h("b", {}, s.title), goesOn(s.title) ? h("small", { class: "goes-on" }, "Weiterschreiben") : s.source === "dream" ? h("small", {}, "Aus deinem Traum") : h("small", {}, who(p)));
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
  const left = openChats().find((c) => c.title === scene.title);
  const turns: Turn[] = left ? [...left.turns] : [];
  let done: number[] = left?.done ?? [];
  let hint: { tr: string; de: string } | null = left?.hint ?? null;
  let ctl: AbortController | null = null;
  let gone = false;

  /** After every line, so that closing the app costs nothing. Three chats can stay open. */
  function keep() {
    if (!turns.some((t) => t.who === "you")) return;
    const now: OpenChat = { at: Date.now(), title: scene.title, turns, done, hint };
    const all = [...openChats().filter((c) => c.title !== scene.title), now];
    for (const old of all.splice(0, all.length - 3)) closed(old.title, old.turns);
    app.S.log.chats = all;
    save("log");
  }

  const goals = h("ul", { class: "goals", "aria-label": "Missionen" }, scene.goals.map((g) => h("li", { class: done.includes(scene.goals.indexOf(g)) ? "done" : "" }, icon("check", 16), g)));
  const log = h("div", { class: "log", role: "log" });
  const input = h("textarea", { id: "chat-in", rows: 1, lang: "tr", placeholder: "Schreib auf Türkisch …", "aria-label": "Deine Nachricht", autocapitalize: "sentences", autocorrect: "off", spellcheck: "false" });
  const send = h("button", { class: "icon-btn solid", type: "button", "aria-label": "Senden", onpointerdown: (e: Event) => e.preventDefault(), onclick: () => (ctl ? ctl.abort() : submit()) }, icon("send"));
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
      if (ctl) toast("Warte kurz auf die Antwort", "nudge");
      else submit();
    }
  });

  stage("chat",
    h("header", { class: "stagebar" }, iconBtn("close", "Gespräch verlassen", leave), h("span", { class: "face", "data-course": String(PERSON_COURSE[person]) }, portrait(person)), scene.source === "dream" ? h("h1", {}, scene.title) : h("h1", {}, h("span", {}, who(person)), h("small", {}, scene.title)), h("button", { class: "btn small", type: "button", onclick: end }, "Fertig")),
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

  /** Everything one turn leaves on the screen. */
  function draw(t: Turn): HTMLElement[] {
    if (t.who === "you") return [bubble(t), ...(t.fix ? [fixCard(t.fix, t)] : t.fine ? [h("p", { class: "fine" }, icon("check", 16), "Passt so")] : [])];
    const b = bubble(t);
    for (const p of t.phrases ?? [])
      b.append(h("button", { type: "button", class: "phrase", onclick: (e: Event) => {
        (e.currentTarget as HTMLElement).classList.add("got");
        if (addCard({ ...p, topic: "Aus Gesprächen" }, "chat")) toast("Zu den Karten gelegt", "card");
        else toast("Gibt es schon", "nudge");
      } }, icon("plus", 16), h("span", { lang: "tr" }, p.tr)));
    return [b];
  }

  function bubble(t: Turn): HTMLElement {
    if (t.who === "you") return h("div", { class: "msg you" }, h("p", { lang: "tr" }, t.tr));
    const de = h("small", { hidden: true }, t.de ?? "");
    return h("div", { class: "msg them" }, h("p", { lang: "tr" }, t.tr), de,
      h("div", { class: "msgbar" }, t.de && h("button", { type: "button", class: "link", onclick: (e: Event) => { de.hidden = !de.hidden; (e.currentTarget as HTMLElement).textContent = de.hidden ? "Übersetzen" : "Ausblenden"; } }, "Übersetzen"),
        h("button", { type: "button", class: "link", onclick: () => askSheet(`${t.tr} (${t.de ?? ""})`) }, "Fragen")));
  }

  function fixCard(c: Correction, t: Turn): HTMLElement {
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
              app.S.log.mistakes = app.S.log.mistakes.filter((x) => !(x.kind === "chat" && x.at === t.noted));
              t.fix = null;
              t.fine = true;
              el.classList.add("revoked");
              if (gone) save("log");
              else keep();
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
      if (gone) return;
      wait.remove();
      sound("message");
      const mine = turns.at(-1);
      if (mine?.who === "you") {
        if (r.correction) {
          const m: Mistake = { at: Date.now(), kind: "chat", said: r.correction.said, better: r.correction.better, why: r.correction.why };
          app.S.log.mistakes.push(m);
          mine.fix = r.correction;
          mine.noted = m.at;
          sound("fix", 0, 0.35);
        } else mine.fine = true;
        log.append(...draw(mine).slice(1));
      }
      const fresh = r.done.filter((d) => !done.includes(d));
      done = r.done;
      fresh.forEach((d) => goals.children[d]?.classList.add("done"));
      if (fresh.length) toast(done.length === scene.goals.length ? "Alle Missionen geschafft!" : "Mission geschafft!", "mission");
      const t: Turn = { who: "them", tr: r.reply_tr, de: r.reply_de, phrases: r.phrases };
      turns.push(t);
      log.append(...draw(t));
      hint = r.hint_tr ? { tr: r.hint_tr, de: r.hint_de } : null;
      keep();
    } catch (e) {
      if (gone) return;
      errorSound(e);
      wait.remove();
      log.append(h("div", { class: "notice retry" }, h("p", {}, errorText(e)), h("button", { class: "btn small", type: "button", onclick: (ev: Event) => { (ev.currentTarget as HTMLElement).parentElement!.remove(); turn(); } }, "Noch einmal")));
    }
    ctl = null;
    send.replaceChildren(icon("send"));
    send.setAttribute("aria-label", "Senden");
    scroll();
  }

  function submit() {
    const text = input.value.trim();
    if (!text) return input.focus();
    log.querySelector(".retry")?.remove(); // the next try answers both lines
    input.value = "";
    grow();
    hintBox.replaceChildren();
    sound("send");
    const t: Turn = { who: "you", tr: text };
    turns.push(t);
    log.append(bubble(t));
    countAnswer();
    save("skills");
    keep();
    turn();
  }

  function leave() {
    gone = true;
    ctl?.abort();
    keep();
    go("family");
  }

  function end() {
    gone = true;
    ctl?.abort();
    app.S.log.chats = openChats().filter((c) => c.title !== scene.title);
    const fixes = turns.flatMap((t) => (t.fix ? [t.fix] : []));
    if (!turns.some((t) => t.who === "you")) return go("family");
    closed(scene.title, turns);
    save("log", "skills");
    sound(done.length === scene.goals.length ? "learned" : "done");
    const mine = turns.filter((t) => t.who === "you").length;
    stage("end",
      h("div", { class: "end-art score" }, h("b", {}, `${done.length}/${scene.goals.length}`)),
      h("h1", {}, done.length === scene.goals.length ? "Alles geschafft!" : "Bis bald!"),
      h("p", { class: "muted" }, `${mine} ${mine === 1 ? "Nachricht" : "Nachrichten"} auf Türkisch geschrieben`),
      fixes.length ? h("ul", { class: "gains" }, fixes.slice(-4).map((c) => h("li", { class: "wobble", lang: "tr" }, h("s", {}, c.said), h("b", {}, c.better)))) : h("ul", { class: "gains" }, h("li", { class: "good" }, "Keine einzige Korrektur.")),
      h("div", { class: "col" }, h("button", { class: "btn", type: "button", onclick: () => go("family") }, "Fertig")));
  }

  turns.forEach((t) => log.append(...draw(t)));
  if (app.P.sample) {
    // Left before the answer came: ask for it now.
    if (turns.at(-1)?.who !== "them") turn();
    else scroll();
  }
  else log.append(h("p", { class: "notice" }, "Dieses Gespräch schreibt Claude. Öffne die App in claude.ai."));
}
