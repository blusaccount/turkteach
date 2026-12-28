import { describe, expect, it } from "vitest";
import { check } from "../src/tr/check";
import { mergeDeck, openStore, packDeck, trimLog } from "../src/store";
import { emptyLog, starterCards } from "../src/state";

describe("right answers the card doesn't spell out", () => {
  it("lets the pronoun come and go", () => {
    expect(check("Ben iyiyim", "İyiyim.")).toBe("right");
    expect(check("Almanım", "Ben Almanım.")).toBe("right");
    expect(check("Siz nasılsınız?", "Nasılsınız?")).toBe("right");
  });
  it("but not the wrong pronoun", () => {
    expect(check("Sen iyiyim", "İyiyim.")).toBe("wrong");
    expect(check("Ben nasılsın", "Nasılsın?")).toBe("wrong");
  });
  it("forgives a missing space in cards, not in grammar", () => {
    expect(check("sağol", "Sağ ol.")).toBe("almost");
    expect(check("geliyormusun", "geliyor musun", { strict: true })).toBe("wrong");
  });
});

describe("nothing gets lost", () => {
  it("keeps wordings the learner insisted on", () => {
    const cards = starterCards();
    cards[0].also = ["selam"];
    cards[0].m.reps = 1;
    expect(mergeDeck(JSON.parse(JSON.stringify(packDeck(cards))).cards)[0].also).toEqual(["selam"]);
  });
  it("keeps up to three open chats", () => {
    const chat = (title: string) => ({ at: 1, title, turns: [], done: [], hint: null });
    expect(trimLog({ ...emptyLog(), chats: ["a", "b", "c", "d"].map(chat) }).chats!.map((c) => c.title)).toEqual(["b", "c", "d"]);
  });
  it("does not pass off an unknown account as an empty start", async () => {
    const user = { id: async () => { throw new Error("offline"); } };
    await expect(openStore({ sample: null, db: {}, user })).rejects.toThrow("offline");
  });
});
