// Persistence. In claude.ai the data lives in the artifact's private per-person store
// (data/users/<you>/…), so it follows you across devices. Elsewhere: localStorage.
//
// The first version of the app kept `deck`, `profile` and `log`. Those documents are read
// once and never written again, so they stay behind as a backup.

import { fromSm2, freshMemo } from "./learn/fsrs";
import { OLD_TOPICS } from "./content/phrases";
import {
  emptyAbout, emptyLog, emptyProfile, emptySkills, starterCards,
  type AppState, type Card, type DreamProposal, type Log, type Profile, type Scenario, type Skills,
} from "./state";
import type { Platform } from "./platform";

export type DocName = "deck2" | "profile2" | "log2" | "skills2";
const NEW: DocName[] = ["deck2", "profile2", "log2", "skills2"];
/** Written from outside by a nightly Claude session, only ever read here. See docs/night.md. */
export const NIGHT = "night";
const OLD = ["deck", "profile", "log"];

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = Record<string, any>;

export interface Store {
  remote: boolean;
  read(names: string[]): Promise<Raw>;
  save(name: DocName, data: object): void;
  /** Write anything still waiting, e.g. before the page goes away. */
  flush(): void;
  /** Hears whether saving works: false when a write fails, true once everything is through again. */
  onSaved?: (ok: boolean) => void;
}

const LS = "turkteach:";

function localStore(): Store {
  return {
    remote: false,
    async read(names) {
      const out: Raw = {};
      for (const n of names) {
        try {
          const raw = localStorage.getItem(LS + n);
          if (raw) out[n] = JSON.parse(raw);
        } catch {
          /* storage unavailable */
        }
      }
      return out;
    },
    save(name, data) {
      try {
        localStorage.setItem(LS + name, JSON.stringify(data));
      } catch {
        /* storage unavailable */
      }
    },
    flush() {},
  };
}

function remoteStore(db: Platform["db"], uid: string): Store {
  const failed = new Set<DocName>();
  const col = db.collection(`data/users/${uid}`);
  // One write in flight per document; later saves replace a waiting one.
  const waiting = new Map<DocName, object>();
  const inflight = new Set<DocName>();
  const timers = new Map<DocName, number>();

  async function push(name: DocName) {
    if (inflight.has(name)) return;
    const data = waiting.get(name);
    if (!data) return;
    waiting.delete(name);
    inflight.add(name);
    try {
      await col.doc(name).set(data);
      if (failed.delete(name) && !failed.size) store.onSaved?.(true);
    } catch (e) {
      console.warn("save failed", name, e);
      failed.add(name);
      store.onSaved?.(false);
      if (!waiting.has(name)) {
        waiting.set(name, data);
        timers.set(name, window.setTimeout(() => push(name), 15_000));
        return;
      }
    } finally {
      inflight.delete(name);
    }
    if (waiting.has(name)) push(name);
  }

  const store: Store = {
    remote: true,
    async read(names) {
      const out: Raw = {};
      const timeout = new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 12_000));
      await Promise.race([
        Promise.all(
          names.map(async (n) => {
            const snap = await col.doc(n).get();
            if (snap.exists) out[n] = snap.data();
          }),
        ),
        timeout,
      ]);
      return out;
    },
    save(name, data) {
      waiting.set(name, JSON.parse(JSON.stringify(data)));
      clearTimeout(timers.get(name));
      timers.set(name, window.setTimeout(() => push(name), 700));
    },
    flush() {
      for (const n of waiting.keys()) {
        clearTimeout(timers.get(n));
        push(n);
      }
    },
  };
  return store;
}

/** Set once progress has come from claude.ai: from then on an empty start is an error, not a new learner. */
const SEEN = LS + "remote";
const seenRemote = () => {
  try {
    return localStorage.getItem(SEEN) === "1";
  } catch {
    return false;
  }
};

export async function openStore(p: Platform): Promise<Store> {
  if (p.db && p.user) {
    // A failure here must not look like an empty app, so it is passed on after a second try.
    const uid = await p.user.id().catch(() => new Promise((r) => setTimeout(r, 800)).then(() => p.user.id()));
    if (uid) {
      try {
        localStorage.setItem(SEEN, "1");
      } catch {
        /* storage unavailable */
      }
      return remoteStore(p.db, uid);
    }
  }
  if (seenRemote()) throw new Error("no access to the saved progress");
  return localStore();
}

// ------------------------------------------------------------------ loading

const arr = <T>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);

/** Saved cards laid over the current starter deck, so improved texts reach old progress. */
export function mergeDeck(saved: Partial<Card>[]): Card[] {
  const by = new Map(saved.filter((c) => c?.id).map((c) => [c.id!, c]));
  const out = starterCards().map((c) => {
    const s = by.get(c.id);
    by.delete(c.id);
    return s ? { ...c, m: { ...freshMemo(), ...s.m }, also: s.also } : c;
  });
  for (const s of by.values()) if (s.tr) out.push({ topic: "Aus Gesprächen", source: "own", added: 0, de: "", ...s, m: { ...freshMemo(), ...s.m } } as Card);
  return out;
}

/** Starter cards keep only their progress; untouched ones are not stored at all. */
export const packDeck = (cards: Card[]) => ({
  v: 2,
  cards: cards.filter((c) => c.source !== "starter" || c.m.reps).map((c) => (c.source === "starter" ? { id: c.id, m: c.m, also: c.also } : c)),
});

export const trimLog = (l: Log): Log => ({
  mistakes: l.mistakes.slice(-300),
  sessions: l.sessions.slice(-30).map((x) => ({ ...x, turns: x.turns.slice(-40) })),
  reviews: l.reviews,
  chats: (l.chats ?? []).slice(-3).map((x) => ({ ...x, turns: x.turns.slice(-60) })),
});

const scene = (x: Raw): Scenario => ({
  id: String(x.id ?? ""), title: String(x.title ?? ""), character: String(x.character ?? ""), setting: String(x.setting ?? ""),
  goals: x.goals ? arr<string>(x.goals).map(String) : x.goal ? [String(x.goal)] : [], icon: x.icon, source: "dream",
});

function proposal(x: Raw | null | undefined): DreamProposal | null {
  if (!x) return null;
  return {
    english: x.english ?? arr<Raw>(x.cards).some((c) => c.en !== undefined), at: x.at, summary: x.summary ?? "", note: x.note ?? "", level: x.level ?? "", reviewed: x.reviewed ?? { sessions: 0, mistakes: 0, cards: 0 },
    targets: arr(x.targets), dropped: x.dropped ?? 0, changes: arr(x.changes), drills: arr(x.drills),
    cards: arr<Raw>(x.cards).map((c) => ({ tr: c.tr, de: c.de ?? c.en ?? "", note: c.note ?? "", topic: OLD_TOPICS[c.topic] ?? c.topic ?? "Aus dem Traum", why: c.why ?? "" })),
    scenarios: arr<Raw>(x.scenarios).map((s) => ({ ...scene(s), why: s.why ?? "" })),
  };
}

/** Bring the first version's three documents into today's shape. */
export function migrate(old: Raw): AppState {
  const cards = arr<Raw>(old.deck?.cards).map((c) => ({
    id: c.id, tr: c.tr, de: c.de ?? c.en ?? "", note: c.note, topic: OLD_TOPICS[c.topic] ?? c.topic,
    source: (c.source === "roleplay" ? "chat" : c.source === "starter" ? "starter" : "dream") as Card["source"], added: c.added ?? 0,
    m: fromSm2({ due: c.due ?? 0, interval: c.interval ?? 0, ease: c.ease ?? 2.5, reps: c.reps ?? 0, lapses: c.lapses ?? 0 }),
  }));
  const p = old.profile ?? {};
  const profile: Profile = {
    ...emptyProfile(),
    learnerName: p.learnerName ?? "", partnerName: p.partnerName ?? "",
    level: p.level && !/^Early beginner/.test(p.level) ? p.level : emptyProfile().level,
    memories: arr(p.memories), scenarios: arr<Raw>(p.scenarios).map(scene), pending: proposal(p.pending),
    dreams: arr(p.dreams), history: arr(p.history), lastDream: p.lastDream ?? 0, autoDream: p.autoDream ?? true,
  };
  const l = old.log ?? {};
  const kind = { correction: "chat", "review-miss": "card", "drill-miss": "grammar" } as Raw;
  const log: Log = {
    ...emptyLog(),
    mistakes: arr<Raw>(l.mistakes).map((m) => ({ at: m.at, kind: kind[m.kind] ?? "chat", said: m.said, better: m.better ?? m.tr, why: m.why })),
    sessions: arr(l.sessions), reviews: l.reviews ?? 0,
  };
  return { cards: mergeDeck(cards), skills: emptySkills(), profile, log };
}

/** Take over a dream from the night, unless a newer look or an open proposal is in the way. */
export function takeNight(p: Profile, raw: Raw | undefined): boolean {
  const d = raw?.proposal && proposal(raw.proposal);
  if (!d || !(Number(d.at) > p.lastDream) || (p.pending && !p.pending.english)) return false;
  p.pending = d;
  p.lastDream = Number(d.at);
  return true;
}

/** `fresh` is true when old data was converted and should be saved in the new shape. */
export async function loadState(store: Store): Promise<{ state: AppState; fresh: boolean; night?: boolean }> {
  const d = await store.read([...NEW, NIGHT]);
  if (!d.profile2 && !d.deck2 && !d.skills2) return { state: migrate(await store.read(OLD)), fresh: true };
  const profile: Profile = { ...emptyProfile(), ...d.profile2 };
  profile.about = { ...emptyAbout(), ...d.profile2?.about };
  profile.pending = proposal(profile.pending as Raw | null);
  const night = takeNight(profile, d[NIGHT]);
  const skills: Skills = { ...emptySkills(), ...d.skills2 };
  return { state: { cards: mergeDeck(arr(d.deck2?.cards)), profile, skills, log: { ...emptyLog(), ...d.log2 } }, fresh: false, night };
}
