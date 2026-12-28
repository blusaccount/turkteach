// Plays a round of exercises, one at a time, and shows what it achieved.

import { app, countAnswer, go, save, stage, toast } from "../app";
import { stepOf, type StepId } from "../content/steps";
import { answerText, shuffle, strip, traps, type Exercise } from "../learn/exercises";
import { whyWrong } from "../learn/why";
import { review, type Grade } from "../learn/fsrs";
import { wordsOf, type CardMode, type Item } from "../learn/session";
import { closeBlock, recordAnswer, recordRules, type Card, type Mistake } from "../state";
import { check, diagnose, ERR_HEAD, normalize, type ErrId, type Verdict } from "../tr/check";
import { textOf } from "../tr/morph";
import { dish, steam } from "./art";
import { askBtn } from "./ask";
import { block, segBlocks } from "./blocks";
import { h, icon, iconBtn, type Child } from "./dom";
import { endScreen } from "./end";
import { cheat } from "./rules";
import { picture } from "./scenes";
import { whyPicture } from "./scenes/why";
import { sound } from "../sound";

export interface RoundResult {
  right: number;
  total: number;
  steps: Map<StepId, { right: number; n: number }>;
  cards: { card: Card; ok: boolean }[];
  slips: Mistake[];
  bestStreak: number;
}
export interface RoundOpts {
  kind: "daily" | "step" | "words" | "test" | "focus";
  step?: StepId;
  topic?: string;
  /** Runs after every first answer, so that a half-finished lesson can go on later. */
  onAnswer?: () => void;
  /** Runs before the end screen; may change what counts as learned. */
  onEnd?: (r: RoundResult) => void;
}

interface Outcome {
  verdict: Verdict;
  given: string;
  err?: ErrId;
  why?: string;
  /** Headline, if the slip's own name would mislead. */
  head?: string;
  answer?: Child;
  about: string;
  /** Typed from memory: there may be more right answers than the card knows. */
  open?: boolean;
}

const PRAISE = ["Super!", "Genau!", "Richtig!", "Sehr gut!", "Bravo!", "Stark!", "Sitzt!", "Perfekt!"];
const LETTERS = ["ç", "ğ", "ı", "ö", "ş", "ü"];
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** Text field with the letters a German keyboard lacks. */
export function turkishInput(id: string, label: string, onEnter: () => void, onInput?: (v: string) => void, withGo = true) {
  const input = h("input", { id, class: "field", type: "text", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false", lang: "tr", "aria-label": label, enterkeyhint: "done" });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      onEnter();
    }
  });
  input.addEventListener("input", () => onInput?.(input.value));
  const keys = h("div", { class: "letters" }, LETTERS.map((l) =>
    h("button", {
      type: "button", "aria-label": `Buchstabe ${l}`,
      onpointerdown: (e: Event) => e.preventDefault(),
      onclick: () => {
        const a = input.selectionStart ?? input.value.length;
        input.setRangeText(l, a, input.selectionEnd ?? a, "end");
        input.focus();
        onInput?.(input.value);
      },
    }, l)));
  const go = h("button", { class: "icon-btn solid", type: "button", "aria-label": "Prüfen", onpointerdown: (e: Event) => e.preventDefault(), onclick: onEnter }, icon("check", 26));
  return { input, el: h("div", { class: "typing" }, h("div", { class: "fieldrow" }, input, withGo && go), keys) };
}

const gapLine = (before: string, slot: Child, after: string) => h("p", { class: "line", lang: "tr" }, before, slot, after);

/** Question on the coloured cloth above, controls below. */
const lay = (box: HTMLElement, top: Child[], bottom: Child[]) => box.append(h("section", { class: "ask" }, ...top), h("section", { class: "act" }, ...bottom));

/** Checks what is there. With `skip`, the learner doesn't know and wants to see the answer. */
type Checker = (skip: boolean) => Outcome | null;
/** Draws one item into `box`. Calls `ready` with a check function, or `done` right away for one-tap items. */
type Draw = (box: HTMLElement, ready: (check: Checker) => void, done: (o: Outcome) => void) => void;
const SKIPPED = { verdict: "wrong", given: "", head: "Kein Problem, so geht es" } as const;

const TASK: Record<Exercise["k"], string> = {
  type: "Schreib die richtige Form", build: "Bau das Wort aus den Bausteinen", pick: "Was passt in die Lücke?", mean: "Was heißt das?", see: "Was passt zum Bild?", order: "Ordne die Wörter", spot: "Tipp auf das falsche Wort",
};

function optionList(options: string[], answer: number, tr: boolean, onPick: (i: number) => void) {
  const btns = options.map((o, i) =>
    h("button", { class: "opt", type: "button", lang: tr ? "tr" : null, "data-key": i + 1, onclick: () => {
      if (btns.some((b) => b.disabled)) return;
      btns.forEach((b, j) => {
        b.disabled = true;
        if (j === answer) b.classList.add("ok");
        else if (j === i) b.classList.add("no");
      });
      onPick(i);
    } }, o),
  );
  return h("div", { class: "opts" }, btns);
}

function tileLine(tiles: string[], cls: string, sep: string, start = ""): { line: HTMLElement; tray: HTMLElement; value: () => string; used: () => number; lock: () => void } {
  const line = h("span", { class: `slot ${cls}` });
  const chosen: HTMLButtonElement[] = [];
  const back = new Map<HTMLButtonElement, HTMLButtonElement>();
  const tray = h("div", { class: `tray ${cls}` }, tiles.map((t) => {
    const b: HTMLButtonElement = h("button", { class: "tile", type: "button", lang: "tr", onclick: () => {
      b.disabled = true;
      sound("place", chosen.length);
      const c: HTMLButtonElement = h("button", { class: "tile in", type: "button", lang: "tr", "aria-label": `${t} entfernen`, onclick: () => {
        sound("lift");
        chosen.splice(chosen.indexOf(c), 1);
        c.remove();
        back.get(c)!.disabled = false;
      } }, t.trim());
      c.dataset.t = t;
      back.set(c, b);
      chosen.push(c);
      line.append(c);
    } }, t.trim());
    return b;
  }));
  return {
    line, tray,
    value: () => start + chosen.map((c) => c.dataset.t).join(sep),
    used: () => chosen.length,
    lock: () => [...chosen, ...tray.querySelectorAll("button")].forEach((b) => ((b as HTMLButtonElement).disabled = true)),
  };
}

/** Gap sentences from dreams have no dictionary form, everyday slang asks for its spelling. */
const taskOf = (e: Exercise): string =>
  "target" in e && e.target?.step === "talk" && e.target.base ? "Wie schreibt man das richtig?" : e.k === "type" && !e.target.base ? "Was fehlt in der Lücke?" : TASK[e.k];

/** Why the answer was wrong; after a right one, the rule behind the form. */
const whyOf = (e: Exercise, given = "", err?: ErrId): string => {
  const t = "target" in e ? e.target : undefined;
  const wrong = t && whyWrong(t, given, err);
  if (wrong) return wrong;
  if (e.k === "type" || e.k === "build") return e.target.rules.map((r) => r.text).slice(-2).join(" ");
  return "why" in e ? e.why : "";
};

function drawExercise(e: Exercise): Draw {
  const task = h("p", { class: "task" }, taskOf(e));
  return (box, ready, done) => {
    switch (e.k) {
      case "type": {
        const t = e.target;
        const live = h("span", { class: "gap" }, t.base ? "" : "…");
        const { input, el } = turkishInput("answer", "Deine Antwort", () => box.dispatchEvent(new CustomEvent("enter")), (v) => (live.textContent = v || " "));
        lay(box, [task, h("p", { class: "cue" }, t.cue), gapLine(t.before, live, t.after), t.base && h("p", { class: "from" }, h("span", { class: "chip static", lang: "tr" }, t.base))], [el]);
        setTimeout(() => input.focus({ preventScroll: true }), 60);
        ready((skip) => {
          const given = input.value;
          if (skip) {
            input.disabled = true;
            live.textContent = textOf(t.segs);
            return { ...SKIPPED, why: whyOf(e), answer: segBlocks(t.segs), about: `${t.cue} = ${t.before}${textOf(t.segs)}${t.after}` };
          }
          if (!given.trim()) {
            input.focus();
            return null;
          }
          const right = textOf(t.segs);
          let verdict = check(given, right, { strict: true });
          // People often retype the rest of the sentence. That is fine.
          if (verdict === "wrong" && check(given, `${t.before}${right}${t.after}`, { strict: true }) !== "wrong") verdict = "right";
          const err = verdict === "wrong" ? diagnose(given, t.segs) : undefined;
          if (err === "letters") verdict = "almost";
          input.disabled = true;
          live.textContent = given;
          const spelled = verdict === "almost" && !err ? t.rules.find((r) => r.id === "apostrophe")?.text : undefined;
          return { verdict, given, err, why: spelled ?? whyOf(e, given, err), answer: segBlocks(t.segs), about: `${t.cue} = ${t.before}${right}${t.after}` };
        });
        return;
      }
      case "build": {
        const t = e.target;
        const first = e.blocks[0].t;
        const fixed = !e.tiles.includes(first);
        const tl = tileLine(e.tiles, "lego", "", fixed ? first : "");
        lay(box, [task, h("p", { class: "cue" }, t.cue), gapLine(t.before, h("span", { class: "buildrow" }, fixed && block(first, "stem"), tl.line), t.after), t.base !== first && h("p", { class: "from" }, h("span", { class: "chip static", lang: "tr" }, t.base))], [tl.tray]);
        ready((skip) => {
          if (!tl.used() && !skip) return null;
          tl.lock();
          const right = textOf(t.segs);
          if (skip) return { ...SKIPPED, why: whyOf(e), answer: segBlocks(t.segs), about: `${t.cue} = ${t.before}${right}${t.after}` };
          const given = tl.value();
          const ok = given === right;
          const err = ok ? undefined : diagnose(given, t.segs);
          return { verdict: ok ? "right" : "wrong", given, err, why: whyOf(e, given, err), answer: segBlocks(t.segs), about: `${t.cue} = ${t.before}${right}${t.after}` };
        });
        return;
      }
      case "pick": {
        const gap = h("span", { class: "gap" }, " ");
        lay(box, [task, h("p", { class: "cue" }, e.cue), gapLine(e.before, gap, e.after)], [optionList(e.options, e.answer, true, (i) => {
          gap.textContent = e.options[i];
          const ok = i === e.answer;
          const segs = e.target?.segs;
          const err = ok ? undefined : segs ? diagnose(e.options[i], segs) : "suffix";
          done({ verdict: ok ? "right" : "wrong", given: e.options[i], err, why: whyOf(e, e.options[i], err), answer: segs ? segBlocks(segs) : e.options[e.answer], about: `${e.cue} = ${e.before}${e.options[e.answer]}${e.after}` });
        })]);
        return;
      }
      case "mean": {
        lay(box, [task, h("p", { class: "big", lang: "tr" }, e.tr)], [optionList(e.options, e.answer, false, (i) =>
          done({ verdict: i === e.answer ? "right" : "wrong", given: e.options[i], err: i === e.answer ? undefined : "meaning", why: e.why, answer: e.options[e.answer], about: `${e.tr} = ${e.options[e.answer]}` }))]);
        return;
      }
      case "see": {
        lay(box, [task, picture(e.pic)], [optionList(e.options, e.answer, true, (i) =>
          done({ verdict: i === e.answer ? "right" : "wrong", given: e.options[i], err: i === e.answer ? undefined : "meaning", why: e.why, answer: h("span", { lang: "tr" }, e.options[e.answer], h("small", { lang: "de" }, e.de)), about: `${e.options[e.answer]} = ${e.de}` }))]);
        box.firstElementChild!.classList.add("pic");
        return;
      }
      case "order": {
        const tl = tileLine(e.words, "words", " ");
        lay(box, [task, h("p", { class: "cue" }, e.cue), h("p", { class: "line order", lang: "tr" }, tl.line)], [tl.tray]);
        ready((skip) => {
          if (tl.used() < e.words.length && !skip) return null;
          tl.lock();
          if (skip) return { ...SKIPPED, answer: h("span", { lang: "tr" }, e.answer), about: `${e.cue} = ${e.answer}` };
          const given = tl.value();
          const ok = normalize(given) === normalize(e.answer);
          const last = strip(e.answer.split(" ").at(-1)!);
          // Turkish order is flexible as long as the verb stays last.
          const verbLast = normalize(given).split(" ").at(-1) === normalize(e.answer).split(" ").at(-1);
          return { verdict: ok ? "right" : verbLast ? "almost" : "wrong", given, err: ok || verbLast ? undefined : "order", why: ok ? "" : verbLast ? `„${last}“ steht richtig am Ende. Üblich ist diese Reihenfolge.` : `Ans Ende gehört hier „${last}“.`, answer: h("span", { lang: "tr" }, e.answer), about: `${e.cue} = ${e.answer}` };
        });
        return;
      }
      case "spot": {
        const words = e.words.map((w, i) => h("button", { class: "word", type: "button", lang: "tr", onclick: () => {
          if (words.some((b) => b.disabled)) return;
          words.forEach((b, j) => {
            b.disabled = true;
            if (j === e.bad) b.classList.add("ok");
            else if (j === i) b.classList.add("no");
          });
          done({ verdict: i === e.bad ? "right" : "wrong", given: i === e.bad ? strip(e.words[i]) : "", err: i === e.bad ? undefined : "suffix", head: `„${strip(e.words[i])}“ ist richtig`, why: e.why, answer: h("span", { lang: "tr" }, h("s", {}, strip(e.words[e.bad])), " ", e.fix), about: `${e.cue}: ${strip(e.words[e.bad])} ist falsch, richtig ist ${e.fix}. ${e.why}` });
        } }, w));
        lay(box, [task, h("p", { class: "cue" }, e.cue)], [h("p", { class: "line words" }, words)]);
      }
    }
  };
}

function drawCard(c: Card, mode: CardMode): Draw {
  return (box, ready, done) => {
    const about = `${c.tr} = ${c.de}`;
    const result = (verdict: Verdict, given: string): Outcome => ({ verdict, given, err: verdict === "wrong" ? "word" : undefined, why: [verdict === "almost" && "Zählt trotzdem. Vergleich die Schreibweise.", c.note].filter(Boolean).join(" "), answer: h("span", { lang: "tr" }, c.tr, h("small", {}, c.de)), about });
    if (mode === "choose") {
      const pool = app.S.cards.filter((x) => x.id !== c.id && x.de !== c.de);
      const near = shuffle(pool.filter((x) => x.topic === c.topic && Math.abs(x.tr.length - c.tr.length) < 14));
      const others = [...near, ...shuffle(pool)].slice(0, 3);
      const flip = c.m.reps > 0;
      const options = shuffle([c, ...others]);
      const at = options.indexOf(c);
      lay(box, [h("p", { class: "task" }, flip ? "Wie sagt man das?" : "Was heißt das?"), h("p", { class: flip ? "cue" : "big", lang: flip ? null : "tr" }, flip ? c.de : c.tr)],
        [optionList(options.map((o) => (flip ? o.tr : o.de)), at, flip, (i) => done(result(i === at ? "right" : "wrong", flip ? options[i].tr : options[i].de)))]);
      return;
    }
    if (mode === "tiles") {
      const words = wordsOf(c.tr);
      const extra = shuffle(app.S.cards.filter((x) => x.id !== c.id && x.topic === c.topic).flatMap((x) => wordsOf(x.tr))).filter((w) => !words.some((q) => normalize(q) === normalize(w))).slice(0, 2);
      const tl = tileLine(shuffle([...words, ...extra]).map((w) => (/^(Türk|Alman|Allah)/.test(w) ? w : w.toLocaleLowerCase("tr"))), "words", " ");
      lay(box, [h("p", { class: "task" }, "Setz den Satz zusammen"), h("p", { class: "cue" }, c.de), h("p", { class: "line order", lang: "tr" }, tl.line)], [tl.tray]);
      ready((skip) => {
        if (!tl.used() && !skip) return null;
        tl.lock();
        if (skip) return { ...result("wrong", ""), ...SKIPPED };
        return result(normalize(tl.value()) === normalize(words.join(" ")) ? "right" : "wrong", tl.value());
      });
      return;
    }
    const { input, el } = turkishInput("answer", "Auf Türkisch", () => box.dispatchEvent(new CustomEvent("enter")));
    lay(box, [h("p", { class: "task" }, c.tr.includes(" / ") ? "Schreib es auf Türkisch, eins davon reicht" : "Schreib es auf Türkisch"), h("p", { class: "cue" }, c.de)], [el]);
    setTimeout(() => input.focus({ preventScroll: true }), 60);
    ready((skip) => {
      if (!input.value.trim() && !skip) {
        input.focus();
        return null;
      }
      input.disabled = true;
      if (skip) return { ...result("wrong", ""), ...SKIPPED };
      const known = c.also?.some((x) => normalize(x) === normalize(input.value));
      return { ...result(known ? "right" : check(input.value, c.tr), input.value), open: true };
    });
  };
}

export function play(queue: Item[], opts: RoundOpts) {
  const items = [...queue];
  if (!items.length) return go();
  const res: RoundResult = { right: 0, total: 0, steps: new Map(), cards: [], slips: [], bestStreak: 0 };
  const retried = new Set<Item>();
  let i = 0;
  let streak = 0;
  let onKey: ((e: KeyboardEvent) => void) | null = null;
  sound("start");

  const bar = h("div", { class: "bar", role: "progressbar", "aria-label": "Fortschritt" }, h("i"));
  const combo = h("span", { class: "combo", "aria-live": "polite" });
  let box = h("div", { class: "box" });
  const foot = h("footer", { class: "foot" });
  const quit = () => {
    if (onKey) document.removeEventListener("keydown", onKey);
    if (res.total) {
      closeBlock(app.S.skills, res.steps);
      save("skills", "deck", "log");
    }
    go();
  };
  const room = stage("player", h("header", { class: "stagebar" }, iconBtn("close", "Runde beenden", quit), bar, combo, iconBtn("bulb", "Spickzettel", cheat)), box, foot);

  const setKey = (f: (e: KeyboardEvent) => void) => {
    if (onKey) document.removeEventListener("keydown", onKey);
    onKey = f;
    document.addEventListener("keydown", f);
  };

  const enterFor = (f: () => void) => (e: KeyboardEvent) => {
    if (e.key !== "Enter" || e.repeat || document.querySelector("dialog[open]")) return;
    if (e.target instanceof HTMLButtonElement && !e.target.classList.contains("wide")) return;
    e.preventDefault();
    f();
  };

  function next() {
    i++;
    if (i < items.length) {
      sound("next");
      return show();
    }
    if (onKey) document.removeEventListener("keydown", onKey);
    opts.onEnd?.(res);
    closeBlock(app.S.skills, res.steps);
    save("skills", "deck", "log", "profile");
    endScreen(res, opts);
  }

  function settle(item: Item, o: Outcome) {
    const ok = o.verdict !== "wrong";
    const again = retried.has(item);
    const before = item.t === "card" ? item.card.m : null;
    let slip: Mistake | null = null;
    if (!again) {
      res.total++;
      if (ok) res.right++;
      countAnswer();
      if (item.t === "ex") {
        const id = item.ex.step;
        const target = "target" in item.ex && !item.drill ? item.ex.target : undefined;
        recordAnswer(app.S.skills, id, ok, Date.now(), !!target);
        if (target && item.ex.k !== "pick") {
          const inPlay = traps(target);
          if (ok) recordRules(app.S.skills, inPlay);
          else if (o.err && inPlay.has(o.err)) recordRules(app.S.skills, inPlay, o.err);
        }
        const s = res.steps.get(id) ?? { right: 0, n: 0 };
        res.steps.set(id, { right: s.right + (ok ? 1 : 0), n: s.n + 1 });
        const d = item.drill && app.S.profile.drills.find((x) => x.id === item.drill);
        if (d) {
          d.tries++;
          if (ok) d.right++;
        }
      } else {
        const g: Grade = o.verdict === "right" ? 3 : o.verdict === "almost" ? 2 : 1;
        item.card.m = review(item.card.m, g);
        res.cards.push({ card: item.card, ok });
      }
      if (!ok || o.err) {
        const m: Mistake = {
          at: Date.now(), kind: item.t === "ex" ? "grammar" : "card", step: item.t === "ex" ? item.ex.step : undefined, err: o.err,
          said: o.given, better: item.t === "ex" ? answerText(item.ex) : item.card.tr, why: item.t === "ex" ? ("target" in item.ex ? item.ex.target?.cue : undefined) : item.card.de,
        };
        app.S.log.mistakes.push(m);
        res.slips.push(m);
        slip = m;
      }
      save("skills", "log");
      if (item.t === "card") save("deck");
      opts.onAnswer?.();
    }
    streak = ok ? streak + 1 : 0;
    res.bestStreak = Math.max(res.bestStreak, streak);
    // Each right answer in a row climbs one note; every fifth gets a drum roll.
    if (o.verdict === "right") sound("right", Math.min(streak - 1, 6));
    else sound(o.verdict);
    if (ok && streak % 5 === 0) sound("streak", 0, 0.3);
    combo.textContent = streak >= 3 ? `${streak}×` : "";
    combo.classList.toggle("on", streak >= 3);
    if (!ok && !again) {
      retried.add(item);
      items.push(item);
    }
    const head = o.verdict === "right" ? pick(PRAISE) : o.verdict === "almost" ? (o.err === "letters" ? "Fast! Achte auf die Buchstaben" : "Fast!") : o.head ?? (o.err && ERR_HEAD[o.err]) ?? "Noch nicht ganz";
    /** The learner insists: count it, remember this wording, and don't ask again in this round. */
    const insist = () => {
      if (item.t !== "card") return;
      const c = item.card;
      c.also = [...(c.also ?? []), o.given.trim()].slice(-5);
      if (!again && before) {
        c.m = review(before, 3);
        res.right++;
        const x = res.cards.find((y) => y.card === c && !y.ok);
        if (x) x.ok = true;
        app.S.log.mistakes = app.S.log.mistakes.filter((y) => y !== slip);
        res.slips = res.slips.filter((y) => y !== slip);
      }
      const j = items.indexOf(item, i + 1);
      if (j > 0) items.splice(j, 1);
      save("deck", "log");
      toast("Gemerkt, zählt als richtig", "accept");
      next();
    };
    box.classList.add("settled", ok ? "is-ok" : "is-no");
    const go2 = h("button", { class: "btn wide", type: "button", onclick: next }, "Weiter");
    foot.className = `foot fb ${o.verdict}`;
    foot.replaceChildren(
      h("div", { class: "fb-text", role: "status" }, h("strong", {}, head), (o.verdict !== "right" || (item.t === "ex" && item.ex.k !== "order")) && h("div", { class: "fb-answer" }, o.answer), o.why && h("p", {}, o.why), !ok && item.t === "ex" && whyPicture(item.ex, o.given, o.err),
        !ok && o.open && h("button", { class: "link", type: "button", onclick: insist }, "Meine Antwort stimmt auch")),
      h("div", { class: "row" }, askBtn(() => o.about), go2),
    );
    // A focused button that was just disabled swallows key presses, so move the focus on.
    go2.focus({ preventScroll: true });
    setKey(enterFor(next));
  }

  function show() {
    const item = items[i];
    (bar.firstChild as HTMLElement).style.width = `${Math.round((i / items.length) * 100)}%`;
    bar.setAttribute("aria-valuenow", String(Math.round((i / items.length) * 100)));
    const step = item.t === "ex" ? stepOf(item.ex.step)! : null;
    room.dataset.course = String(step?.course ?? 0);
    const fresh = h("div", { class: "box enter" });
    box.replaceWith(fresh);
    box = fresh;
    foot.className = "foot";
    foot.replaceChildren();

    if (item.t === "card" && item.mode === "intro") {
      const c = item.card;
      const drop = () => {
        c.m = review(c.m, 4);
        save("deck");
        // Known already: skip the try-out later in this round.
        for (let j = items.length - 1; j > i; j--) if (items[j].t === "card" && (items[j] as { card: Card }).card.id === c.id) items.splice(j, 1);
        next();
      };
      box.classList.add("full");
      lay(box, [h("p", { class: "task" }, "Neu"), h("p", { class: "big", lang: "tr" }, c.tr), h("p", { class: "cue" }, c.de), c.note && h("p", { class: "note" }, c.note)], []);
      foot.append(h("div", { class: "row" }, h("button", { class: "btn ghost", type: "button", onclick: drop }, "Kenne ich schon"), h("button", { class: "btn wide", type: "button", onclick: next }, "Lernen")));
      setKey(enterFor(next));
      return;
    }

    let checker: Checker | null = null;
    let settled = false;
    const finish = (o: Outcome) => {
      if (settled) return;
      settled = true;
      settle(item, o);
    };
    const run = (skip = false) => {
      if (settled || !checker) return;
      const o = checker(skip);
      if (o) return finish(o);
      sound("nudge");
      box.classList.remove("nudge");
      void box.offsetWidth;
      box.classList.add("nudge");
      hint.textContent = item.t === "ex" && item.ex.k === "build" ? "Tipp erst auf die Bausteine." : item.t === "ex" && item.ex.k === "order" ? "Tipp erst alle Wörter an." : item.t === "card" && item.mode === "tiles" ? "Tipp erst auf die Wörter." : "Schreib erst eine Antwort.";
    };
    const hint = h("p", { class: "hint", role: "status" });
    const draw = item.t === "ex" ? drawExercise(item.ex) : drawCard(item.card, item.mode);
    box.addEventListener("enter", () => run());
    draw(box, (c) => (checker = c), finish);
    if (step && !(item.t === "ex" && item.ex.k === "see")) box.firstElementChild!.append(h("div", { class: "corner" }, streak >= 3 && steam(), dish(step.id)));
    if (retried.has(item)) box.firstElementChild!.prepend(h("p", { class: "again" }, icon("undo", 16), "Noch einmal"));
    if (checker) foot.append(hint, h("div", { class: "row" }, h("button", { class: "btn ghost", type: "button", onclick: () => run(true) }, "Weiß ich nicht"), h("button", { class: "btn wide", type: "button", onclick: () => run() }, "Prüfen")));
    setKey((e) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        run();
      } else if (/^[1-4]$/.test(e.key) && !(e.target instanceof HTMLInputElement)) box.querySelector<HTMLButtonElement>(`[data-key="${e.key}"]`)?.click();
    });
  }
  show();
}
