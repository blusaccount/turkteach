import { describe, expect, it } from "vitest";
import { PHRASES } from "../src/content/phrases";
import { cleanDrill, cleanWord, saneCorrection } from "../src/ai";
import { dailyRound, drillExercise } from "../src/learn/session";
import { applyChanges, closeBlock, dreamEffect, emptyLog, emptyProfile, emptySkills, fill, nextStep, recordAnswer, skill, starterCards, tally, tallyFresh, topSlips, week } from "../src/state";
import { mergeDeck, migrate, packDeck } from "../src/store";

const MIN = 60_000;

describe("moving over from the first version", () => {
  const old = {
    deck: { cards: [
      { id: "merhaba", tr: "Merhaba!", en: "Hello!", topic: "Greetings & politeness", source: "starter", due: 9e8, interval: 3, ease: 2.6, reps: 2, lapses: 0, added: 0 },
      { id: "ne-pişiriyorsun", tr: "Ne pişiriyorsun?", en: "What are you cooking?", topic: "From conversations", source: "roleplay", due: 0, interval: 0, ease: 2.5, reps: 0, lapses: 0, added: 5 },
    ] },
    profile: { learnerName: "A", level: "Early beginner (A1), has used Duolingo", memories: [], scenarios: [], dreams: [], history: [], lastDream: 5, autoDream: true,
      pending: { at: 5, summary: "s", note: "n", level: "A1", reviewed: { sessions: 1, mistakes: 1, cards: 0 }, changes: [], cards: [{ tr: "Yorgun değilim.", en: "I'm not tired.", topic: "Grammar patterns" }], scenarios: [{ title: "Tea", setting: "x", goal: "refuse" }] } },
    log: { mistakes: [{ at: 1, kind: "correction", said: "a", better: "b" }], sessions: [{ at: 1, scenario: "x", turns: [] }], reviews: 4, drill: {} },
  };
  const s = migrate(old);
  it("keeps progress, own cards, names, sessions and the waiting dream", () => {
    expect(s.cards.find((c) => c.id === "merhaba")).toMatchObject({ de: "Hallo!", m: { reps: 2, s: 3 } });
    expect(s.cards.find((c) => c.id === "ne-pişiriyorsun")).toMatchObject({ de: "What are you cooking?", source: "chat", topic: "Aus Gesprächen" });
    expect(s.cards).toHaveLength(PHRASES.length + 1);
    expect(s.profile).toMatchObject({ learnerName: "A", lastDream: 5 });
    expect(s.profile.pending).toMatchObject({ english: true, drills: [], cards: [{ de: "I'm not tired." }], scenarios: [{ goals: ["refuse"] }] });
    expect(s.log.sessions).toHaveLength(1);
    expect(s.log.mistakes[0].kind).toBe("chat");
  });
  it("starts from nothing without complaint", () => expect(migrate({}).cards).toHaveLength(PHRASES.length));
  it("stores little and restores everything", () => {
    const packed = JSON.parse(JSON.stringify(packDeck(s.cards)));
    expect(packed.cards).toHaveLength(2);
    expect(mergeDeck(packed.cards)).toEqual(s.cards.map((c) => ({ ...c })));
  });
});

describe("skills", () => {
  it("fills the plate and picks the next step", () => {
    const s = emptySkills();
    expect(nextStep(s)).toBe("plural");
    for (let i = 0; i < 9; i++) recordAnswer(s, "plural", i > 1, i * MIN);
    skill(s, "plural").learned = 1;
    closeBlock(s, new Map([["plural", { right: 7, n: 9 }]]), 10 * MIN);
    expect(tally(s.steps.plural)).toEqual({ right: 7, n: 9 });
    expect(fill(s.steps.plural)).toBeCloseTo(0.55);
    expect(s.steps.plural!.m.reps).toBe(1);
    expect(nextStep(s)).toBe("be");
  });
  it("shows Monday to Sunday", () => {
    const w = week({ ...emptySkills(), days: { "2026-12-24": 5 } }, new Date(2026, 11, 24, 12));
    expect(w[0].key).toBe("2026-12-21");
    expect(w[3]).toMatchObject({ n: 5, today: true });
    expect(w[4].future).toBe(true);
  });
  it("a round mixes words and grammar", () => {
    const S = { cards: starterCards(), skills: emptySkills(), profile: emptyProfile(), log: emptyLog() };
    skill(S.skills, "plural").learned = 1;
    skill(S.skills, "where").learned = 1;
    const items = dailyRound(S);
    expect(items.filter((x) => x.t === "ex")).toHaveLength(7);
    expect(items.some((x) => x.t === "card" && x.mode === "intro")).toBe(true);
  });
});

describe("dreaming", () => {
  it("adds, updates and removes, keeping one focus", () => {
    const mem = [
      { id: "a", kind: "weak" as const, text: "Dativ", evidence: [], seen: 2, updated: 0 },
      { id: "b", kind: "focus" as const, text: "alt", evidence: [], seen: 1, updated: 0 },
    ];
    const out = applyChanges(mem, [
      { op: "update", id: "a", kind: "weak", text: "Dativ nach Vokal", why: "", evidence: ["anneye"], count: 3 },
      { op: "add", kind: "focus", text: "siz", why: "", evidence: [], count: 2 },
    ], 10);
    expect(out.find((m) => m.id === "a")!.seen).toBe(5);
    expect(out.filter((m) => m.kind === "focus").map((m) => m.text)).toEqual(["siz"]);
    expect(mem[0].text).toBe("Dativ");
  });
  it("measures whether a dream helped", () => {
    const s = emptySkills();
    for (let i = 0; i < 10; i++) recordAnswer(s, "object", i < 4, i * MIN, true);
    const rec = { at: 100 * MIN, summary: "", note: "", accepted: 3, rejected: 0, base: [{ step: "object" as const, ...tallyFresh(s.steps.object) }] };
    expect(dreamEffect(rec, s)[0]).toMatchObject({ before: 0.4, after: null, n: 0 });
    // Sentences from the dream itself don't count, however often they are right.
    for (let i = 0; i < 9; i++) recordAnswer(s, "object", true, (101 + i) * MIN);
    expect(dreamEffect(rec, s)[0]).toMatchObject({ after: null, n: 0 });
    for (let i = 0; i < 8; i++) recordAnswer(s, "object", i > 1, (120 + i) * MIN, true);
    expect(dreamEffect(rec, s)[0].after).toBeCloseTo(6 / 8);
  });
  it("counts slips by rule", () => {
    const m = (err: "harmony" | "hard") => ({ at: Date.now(), kind: "grammar" as const, step: "now" as const, err });
    expect(topSlips({ ...emptyLog(), mistakes: [m("hard"), m("harmony"), m("harmony")] }).map((x) => [x.err, x.n])).toEqual([["harmony", 2], ["hard", 1]]);
  });
  it("only keeps gap sentences that work", () => {
    const d = { step: "now" as const, tr: "Annem çay yapıyor.", gap: "yapıyor", wrong: ["yapiyor", "yapıyor"], de: "Mutter macht Tee.", why: "" };
    expect(cleanDrill(d, 0, 1)).toMatchObject({ gap: "yapıyor", wrong: ["yapiyor"] });
    expect(cleanDrill({ ...d, gap: "yap" }, 0, 1)).toBeNull();
    expect(cleanDrill({ ...d, step: "x" as never }, 0, 1)).toBeNull();
    const e = drillExercise({ ...cleanDrill(d, 0, 1)!, tries: 1 }, () => 0.9);
    expect(e.k === "type" && [e.target.before, e.target.after]).toEqual(["Annem çay ", "."]);
  });
});

describe("keeping Claude honest", () => {
  it("drops corrections that are cosmetic or break a rule", () => {
    expect(saneCorrection({ said: "tesekkur ederim", better: "Teşekkür ederim.", why: "" })).toBeNull();
    expect(saneCorrection({ said: "Aç değilim", better: "Açım değil", why: "" })).toBeNull();
    expect(saneCorrection({ said: "Teşekkür", better: "Teşekkürler ederim", why: "" })).toBeNull();
    expect(saneCorrection({ said: "Açım değil", better: "Aç değilim", why: "x" })).toMatchObject({ better: "Aç değilim" });
    expect(saneCorrection(null)).toBeNull();
  });
  it("refuses a word split that does not spell the word", () => {
    expect(cleanWord({ w: "evdeyim,", de: "ich bin zu Hause", parts: [{ t: "ev", role: "stem", de: "Haus" }, { t: "de", role: "case", de: "in" }, { t: "yim", role: "person", de: "ich" }] }).parts).toHaveLength(3);
    expect(cleanWord({ w: "evdeyim", de: "zu Hause", parts: [{ t: "ev", role: "stem", de: "" }, { t: "da", role: "case", de: "" }] }).parts).toEqual([{ t: "evdeyim", role: "stem", de: "zu Hause" }]);
  });
});
