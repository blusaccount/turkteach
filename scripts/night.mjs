// Command line for the nightly dream. The steps are in docs/night.md.
//   node scripts/night.mjs brief <dir>   reads the saved documents, writes brief.txt
//   node scripts/night.mjs check <dir>   reads raw.json, writes proposal.json and proofread.txt
//   node scripts/night.mjs seal  <dir>   reads proof.json, writes night.json
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createServer } from "vite";

const [step, dir] = process.argv.slice(2);
if (!["brief", "check", "seal"].includes(step) || !dir) throw new Error("usage: night.mjs brief|check|seal <dir>");
const read = (f) => JSON.parse(readFileSync(join(dir, f), "utf8"));
const write = (f, x) => writeFileSync(join(dir, f), typeof x === "string" ? x : JSON.stringify(x, null, 1));

const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom", logLevel: "error" });
try {
  const N = await vite.ssrLoadModule("/src/night.ts");
  const docs = {};
  for (const n of ["deck2", "profile2", "log2", "skills2", "deck", "profile", "log", "night"]) if (existsSync(join(dir, n + ".json"))) docs[n] = read(n + ".json");
  const { S, skip } = await N.openNight(docs);
  if (skip) console.log("SKIP: " + skip);
  else if (step === "brief") {
    // The moment the documents were read: anything practised later belongs to the next dream.
    write("at.json", { at: Date.now() });
    write("brief.txt", N.brief(S));
    console.log("READY: brief.txt");
  } else if (step === "check") {
    const { proposal, proofread } = N.check(S, read("raw.json"), read("at.json").at);
    write("proposal.json", proposal);
    write("proofread.txt", proofread);
    console.log(`${proposal.drills.length} drills and ${proposal.cards.length} cards left, ${proposal.dropped} dropped by the rules`);
  } else {
    const night = N.seal(read("proposal.json"), read("proof.json").items);
    write("night.json", night);
    console.log(`night.json: ${night.proposal.drills.length} drills, ${night.proposal.cards.length} cards, ${night.proposal.dropped} dropped in total`);
  }
} finally {
  await vite.close();
}
