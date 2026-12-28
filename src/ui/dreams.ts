// Dreaming: Claude looks back over many rounds, proposes changes with evidence, a second
// pass proofreads them, and you decide. Later the app measures whether it helped.

import { addCard, app, go, refreshTabs, room, save, sheet, toast } from "../app";
import { dream, dreamInGerman, dreamMaterial, DREAM_READY } from "../ai";
import { stepOf } from "../content/steps";
import { errorText } from "../platform";
import { applyChanges, dreamEffect, MEASURED, tallyFresh, wobbles, type DreamProposal, type DreamRecord, type Memory } from "../state";
import { ERR_DE } from "../tr/check";
import { cardId } from "../content/phrases";
import { h, icon, type Child } from "./dom";
import { errorSound, sound } from "../sound";

const KIND: Record<Memory["kind"], [string, string]> = {
  weak: ["bolt", "Wackelt"], strength: ["check", "Kannst du"], focus: ["spark", "Schwerpunkt"], fact: ["user", "Über dich"],
};

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

let running: AbortController | null = null;
let phase: "" | "read" | "check" = "";
let error = "";

const redraw = () => app.tab === "dreams" && document.querySelector(".room-dreams") && go("dreams", true);

export async function startDream() {
  if (running || !app.P.sample) return;
  running = new AbortController();
  error = "";
  phase = "read";
  redraw();
  try {
    app.S.profile.pending = await dream(app.P.sample, app.S, (p) => { phase = p; redraw(); }, running.signal);
    app.S.profile.lastDream = Date.now();
    save("profile");
    if (app.tab !== "dreams") toast("Ich habe von deinem Türkisch geträumt", "dream");
    else sound("dream");
  } catch (e) {
    error = errorText(e);
    errorSound(e);
  }
  running = null;
  phase = "";
  // Home and dreams show the result themselves. Elsewhere only the mark on the tab changes.
  if (document.querySelector(".room-dreams, .room-table")) go(app.tab, true);
  else refreshTabs();
}

/** Dream on its own when there is enough new material and the last one was a day ago. */
export function maybeDream() {
  const p = app.S.profile;
  if (app.P.sample && p.autoDream && !p.pending && Date.now() - p.lastDream > 20 * 3600_000 && dreamMaterial(app.S) >= DREAM_READY) startDream();
}

function review(p: DreamProposal): HTMLElement {
  const on = new Set<unknown>([...p.changes, ...p.cards, ...p.scenarios, ...p.drills]);
  const item = (x: unknown, ic: string, title: Child, sub: Child, more: Child[]) => {
    const box = h("input", { type: "checkbox", checked: true, "aria-label": "Übernehmen" });
    box.addEventListener("change", () => (box.checked ? on.add(x) : on.delete(x)));
    return h("li", {}, h("label", { class: "tick" }, box, h("i", {}, icon("check", 16))), h("details", {}, h("summary", {}, icon(ic, 20), h("span", {}, h("b", {}, title), sub && h("small", {}, sub))), h("div", { class: "more" }, ...more)));
  };
  const group = (title: string, items: HTMLElement[]) => items.length > 0 && h("section", {}, h("h3", {}, title), h("ul", { class: "picks" }, items));
  const op = { add: "Neu", update: "Geändert", remove: "Vergessen" };

  const accept = () => {
    const { S } = app;
    const f = S.profile;
    const now = Date.now();
    f.history.push({ at: now, reason: "Vor dem Traum", level: f.level, memories: f.memories });
    const changes = p.changes.filter((c) => on.has(c));
    f.memories = applyChanges(f.memories, changes, now);
    f.level = p.level || f.level;
    let n = changes.length;
    for (const c of p.cards.filter((x) => on.has(x))) if (addCard(c, "dream")) n++;
    for (const s of p.scenarios.filter((x) => on.has(x))) {
      f.scenarios.push({ id: `${cardId(s.title)}-${now.toString(36)}`, title: s.title, character: s.character, setting: s.setting, goals: s.goals, icon: "moon", source: "dream" });
      n++;
    }
    const drills = p.drills.filter((x) => on.has(x));
    f.drills.push(...drills);
    n += drills.length;
    const targets = [...new Set([...p.targets, ...drills.map((d) => d.step)])].slice(0, 3);
    f.dreams.push({
      at: now, summary: p.summary, note: p.note, accepted: n, rejected: p.changes.length + p.cards.length + p.scenarios.length + p.drills.length - n,
      base: targets.map((step) => ({ step, ...tallyFresh(S.skills.steps[step], 0, now, 20) })),
    });
    f.pending = null;
    save("profile", "deck");
    toast("Übernommen. Die nächste Runde weiß Bescheid.", "accept");
    go("dreams");
  };
  const drop = () => {
    const f = app.S.profile;
    const at = Date.now();
    f.dreams.push({ at, summary: p.summary, note: p.note, accepted: 0, rejected: on.size });
    f.pending = null;
    save("profile");
    go("dreams");
    toast("Vorschläge verworfen", "drop", () => {
      const now = app.S.profile;
      now.dreams = now.dreams.filter((x) => x.at !== at);
      now.pending ??= p;
      save("profile");
      if (document.querySelector(".room")) go("dreams");
    });
  };

  const german = h("button", { class: "btn ghost", type: "button", onclick: async () => {
    german.disabled = true;
    german.textContent = "Wird übersetzt …";
    try {
      app.S.profile.pending = await dreamInGerman(app.P.sample!, p);
      save("profile");
      redraw();
    } catch (e) {
      german.disabled = false;
      german.textContent = "Auf Deutsch übersetzen";
      toast(errorText(e), "error");
    }
  } }, "Auf Deutsch übersetzen");

  return h("div", { class: "review" },
    p.english && app.P.sample && german,
    p.note && h("p", { class: "note big-note" }, p.note),
    p.dropped > 0 && h("p", { class: "muted" }, `${p.dropped} ${p.dropped === 1 ? "Vorschlag ist" : "Vorschläge sind"} beim Gegenlesen durchgefallen und nicht dabei.`),
    group("Gedächtnis", p.changes.map((c) => item(c, KIND[c.kind][0], c.op === "remove" ? app.S.profile.memories.find((m) => m.id === c.id)?.text ?? c.text : c.text, `${op[c.op]}, ${KIND[c.kind][1]}`, [h("p", {}, c.why), c.evidence.map((e) => h("p", { class: "quote", lang: "tr" }, e))]))),
    group("Übungen für dich", p.drills.map((d) => item(d, "bolt", h("span", { lang: "tr" }, d.tr), d.de, [h("p", {}, d.why)]))),
    group("Karten", p.cards.map((c) => item(c, "cards", h("span", { lang: "tr" }, c.tr), c.de, [c.note && h("p", {}, c.note), h("p", { class: "muted" }, c.why)]))),
    group("Szenen", p.scenarios.map((s) => item(s, "chat", s.title, s.goals.join(", "), [h("p", {}, s.setting), h("p", { class: "muted" }, s.why)]))),
    h("div", { class: "row sticky" }, h("button", { class: "btn ghost", type: "button", "data-snd": "drop", onclick: drop }, "Verwerfen"), h("button", { class: "btn wide", type: "button", onclick: accept }, "Übernehmen")));
}

const pct = (x: number | null) => (x === null ? "" : `${Math.round(x * 100)} %`);

function effect(r: DreamRecord): Child {
  const rows = dreamEffect(r, app.S.skills);
  if (!rows.length) return null;
  return h("div", { class: "effects" }, rows.map((e) => {
    const s = stepOf(e.step)!;
    return h("div", { class: "effect" }, h("span", {}, s.title),
      e.after === null
        ? h("small", { class: "muted" }, `Die App prüft es an neuen Sätzen: ${e.n} von ${MEASURED}`)
        : h("div", { class: "ba" }, e.before !== null && h("i", { class: "b", style: `width:${e.before * 100}%` }), h("i", { class: "a", style: `width:${e.after * 100}%` }), h("small", {}, e.before === null ? `jetzt ${pct(e.after)}` : `${pct(e.before)} → ${pct(e.after)}`)));
  }));
}

function memorySheet() {
  const f = app.S.profile;
  sheet("Frühere Stände", f.history.length ? h("ul", { class: "picks plain" }, [...f.history].reverse().map((v) =>
    h("li", {}, h("span", {}, h("b", {}, new Date(v.at).toLocaleDateString("de-DE", { day: "numeric", month: "long" })), h("small", {}, `${v.memories.length} Notizen, ${v.reason}`)),
      h("button", { class: "btn small ghost", type: "button", onclick: () => {
        f.history.push({ at: Date.now(), reason: "Vor dem Zurücksetzen", level: f.level, memories: f.memories });
        f.memories = v.memories;
        f.level = v.level;
        save("profile");
        document.querySelector("dialog")?.close();
        go("dreams");
      } }, "Zurückholen")))) : h("p", { class: "muted" }, "Noch keine."));
}

function view(): HTMLElement {
  const { S, P } = app;
  const f = S.profile;
  const m = dreamMaterial(S);
  const full = Math.min(1, m / DREAM_READY);
  const slips = wobbles(S).slice(0, 4);
  const max = slips[0]?.n ?? 1;
  const moon = h("div", { class: `moon ${running ? "busy" : ""}`, style: `--p:${running ? 1 : f.pending ? 1 : full}` }, h("i"));

  const status = running
    ? [h("b", {}, phase === "check" ? "Liest noch einmal kritisch gegen" : "Geht deine Runden durch"), h("small", {}, "Das dauert ein bis zwei Minuten. Du kannst weiterüben.")]
    : f.pending
      ? [h("b", {}, f.pending.summary || "Ich habe geträumt."), h("small", {}, `Aus ${many(f.pending.reviewed.sessions, "Gespräch", "Gesprächen")} und ${many(f.pending.reviewed.mistakes, "Fehler", "Fehlern")}`)]
      : m
        ? [h("b", {}, full >= 1 ? "Genug erlebt zum Träumen" : "Der Mond füllt sich"), h("small", {}, "Beim Träumen sucht Claude in deinen Runden und Gesprächen, was noch wackelt.")]
        : [h("b", {}, "Erst üben, dann träumen"), h("small", {}, "Nach ein paar Runden sucht Claude, was dir schwerfällt, und schlägt passende Übungen vor.")];

  return h("div", { class: "dreams" },
    h("section", { class: "band night" }, h("header", { class: "top" }, h("h1", {}, "Träume")), moon, h("div", { class: "moontext" }, ...status),
      error && h("p", { class: "err" }, error),
      running ? h("button", { class: "btn light", type: "button", onclick: () => running?.abort() }, "Anhalten")
        : !f.pending && P.sample && m > 0 && h("button", { class: "btn light", type: "button", "data-snd": "scan", onclick: startDream }, "Jetzt träumen")),
    h("div", { class: "below" },
      f.pending && !running && review(f.pending),
      !P.sample && h("p", { class: "notice" }, "Geträumt wird mit Claude. Öffne die App in claude.ai."),
      slips.length > 0 && !f.pending && h("section", {}, h("h2", {}, "Was gerade wackelt"), h("ul", { class: "slips" }, slips.map((s) =>
        h("li", {}, h("span", {}, h("b", {}, ERR_DE[s.err]), h("small", {}, stepOf(s.step)!.title)), h("div", { class: "mini" }, h("i", { style: `width:${(s.n / max) * 100}%` })), h("em", {}, `${s.n}×`))))),
      f.memories.length > 0 && h("section", {}, h("h2", {}, "Was ich über dich weiß"), h("ul", { class: "mem" }, f.memories.map((x) =>
        h("li", {}, h("details", {}, h("summary", {}, icon(KIND[x.kind][0], 20), h("span", {}, x.text)),
          h("div", { class: "more" }, x.evidence.map((e) => h("p", { class: "quote", lang: "tr" }, e)),
            h("button", { class: "btn small ghost", type: "button", "data-snd": "drop", onclick: () => { f.history.push({ at: Date.now(), reason: "Vor dem Löschen", level: f.level, memories: f.memories }); f.memories = f.memories.filter((y) => y !== x); save("profile"); go("dreams", true); toast("Vergessen", "drop", () => { const now = app.S.profile; if (!now.memories.some((y) => y.id === x.id)) now.memories = [...now.memories, x]; save("profile"); redraw(); }); } }, icon("trash", 18), "Stimmt nicht, vergessen")))))),
        f.history.length > 0 && h("button", { class: "link", type: "button", onclick: memorySheet }, "Frühere Stände")),
      f.dreams.some((d) => d.accepted) && h("section", {}, h("h2", {}, "Hat es geholfen?"), [...f.dreams].reverse().filter((d) => d.accepted).slice(0, 5).map((d) =>
        h("article", { class: "past" }, h("header", {}, h("b", {}, new Date(d.at).toLocaleDateString("de-DE", { day: "numeric", month: "long" })), h("small", {}, `${d.accepted} übernommen`)), h("p", {}, d.summary), effect(d)))),
    ));
}
room("dreams", view);
