// The nightly dream, run by a Claude session outside the page. The session does the thinking;
// everything it writes goes through the same clean-up and rule checks as a dream in the app.

import { applyProof, dreamMaterial, dreamPrompt, DREAM_READY, finishDream, proofPrompt, toProofread } from "./ai";
import { setPeople } from "./tr/lexicon";
import { loadState, type Store } from "./store";
import type { AppState, DreamProposal } from "./state";

export async function openNight(docs: Record<string, unknown>): Promise<{ S: AppState; skip: string | null }> {
  const store: Store = { remote: true, read: async (names) => Object.fromEntries(names.filter((n) => docs[n]).map((n) => [n, structuredClone(docs[n])])), save() {}, flush() {} };
  const { state: S, fresh, night } = await loadState(store);
  setPeople([S.profile.partnerName, ...S.profile.about.family.map((x) => x.name)]);
  const skip = fresh ? "the learner has not opened this version of the app yet"
    : night ? "last night's dream has not been picked up yet"
      : S.profile.pending && !S.profile.pending.english ? "a proposal is still waiting for the learner"
        : dreamMaterial(S) < DREAM_READY ? `too little new material (${dreamMaterial(S)} of ${DREAM_READY})`
          : null;
  return { S, skip };
}

export const brief = (S: AppState) => dreamPrompt(S);

export function check(S: AppState, raw: object, at: number): { proposal: DreamProposal; proofread: string } {
  const proposal = finishDream(raw, S, at);
  return { proposal, proofread: proofPrompt(toProofread(proposal)) };
}

export const seal = (proposal: DreamProposal, items: unknown) => ({ at: proposal.at, proposal: applyProof(proposal, items) });
