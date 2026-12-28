// The family. Flat busts on a 100 × 100 grid, light from the top left, like the dishes.

import type { Scenario } from "../state";
import { svg } from "./dom";

export type Person = "sevgili" | "anne" | "baba" | "babaanne" | "teyze" | "bakkal";

const SKIN = "#eab68f";
const SKIN_SHADE = "#d6976e";

const bust = (shirt: string, shade: string) =>
  `<path d="M8 100c1-20 16-29 42-29s41 9 42 29z" fill="${shirt}"/><path d="M58 71.500c21 2 33 11 34 28.500H70c0-12-4-21-12-28.500z" fill="${shade}"/>`;
const HEAD = `<path d="M41 56h18v16c0 6-18 6-18 0z" fill="${SKIN_SHADE}"/><ellipse cx="50" cy="43" rx="19" ry="22" fill="${SKIN}"/><path d="M57 22.500a19 22 0 0 1-7 42.500c9-9 13-27 7-42.500z" fill="${SKIN_SHADE}" opacity=".55"/>`;
const face = (hair: string, smile = "M43 53c4 5 10 5 14 0") =>
  `<circle cx="42.500" cy="43" r="2.200" fill="#2a1a16"/><circle cx="57.500" cy="43" r="2.200" fill="#2a1a16"/><path d="M38.500 37.500c2-2 5-2 7-.5M54.500 37c2-1.500 5-1.500 7 .5" stroke="${hair}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="${smile}" stroke="#8c3a2b" stroke-width="2.400" fill="none" stroke-linecap="round"/>`;
const CHEEKS = '<circle cx="37" cy="50" r="3.500" fill="#e58a72" opacity=".5"/><circle cx="63" cy="50" r="3.500" fill="#e58a72" opacity=".5"/>';
const glasses = (c: string) => `<g fill="none" stroke="${c}" stroke-width="1.800"><circle cx="42" cy="43.500" r="6.500"/><circle cx="58" cy="43.500" r="6.500"/><path d="M48.500 43h3"/></g>`;
const moustache = (c: string) => `<path d="M50 49.500c-4-2-9 0-12 4 5 1.500 9 1 12-1 3 2 7 2.500 12 1-3-4-8-6-12-4z" fill="${c}"/>`;

const DRAW: Record<Person, string> = {
  sevgili: `<path d="M26 82c-4-22-4-62 24-62s28 40 24 62c-8 5-40 5-48 0z" fill="#3a2019"/>${bust("#f0a21c", "#cf850f")}${HEAD}${CHEEKS}${face("#3a2019", "M42 52c4 6 12 6 16 0")}<path d="M30 44c0-16 6-25 20-25s20 9 20 25c-5-4-9-9-11-15-6 7-17 10-29 15z" fill="#3a2019"/><path d="M34 34c3-7 8-10 14-10" stroke="#6b4032" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  anne: `<path d="M27 58c-5-24 3-40 23-40s28 16 23 40c-6 8-40 8-46 0z" fill="#6e3a20"/>${bust("#0a7f7a", "#086561")}${HEAD}${CHEEKS}${face("#6e3a20")}<path d="M30 45c-1-17 7-26 20-26s21 9 20 26c-3-8-7-13-14-16-8 5-18 7-26 16z" fill="#6e3a20"/><path d="M35 33c3-6 7-8 13-9" stroke="#a5633f" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="#fff"><circle cx="42" cy="75" r="2"/><circle cx="50" cy="77.500" r="2"/><circle cx="58" cy="75" r="2"/></g>`,
  baba: `${bust("#1d54bd", "#153f91")}<path d="M41 71l9 11 9-11-4-2h-10z" fill="#fff"/>${HEAD}<path d="M31 41c-3-14 6-22 19-22s22 8 19 22l-3-9c-10 2-22 2-32 0z" fill="#4a4a52"/><path d="M36 28c4-4 8-5 13-5" stroke="#7d7d88" stroke-width="3" fill="none" stroke-linecap="round"/>${face("#4a4a52", "M45 56.500c3 2 7 2 10 0")}${moustache("#4a4a52")}`,
  babaanne: `<path d="M24 80c-4-30 0-63 26-63s30 33 26 63c-10 8-42 8-52 0z" fill="#d8342b"/><path d="M58 18c18 5 21 34 18 62-4 3-10 5-16 5 8-20 8-48-2-67z" fill="#a8241d"/>${bust("#6d2350", "#561c40")}${HEAD}${CHEEKS}${face("#a9a4a4")}${glasses("#5b4a4a")}<path d="M29 47c-2-19 7-28 21-28s23 9 21 28c-3-10-10-17-21-17s-18 7-21 17z" fill="#d8342b"/><path d="M34 77c8-5 24-5 32 0l-16 14z" fill="#d8342b"/><g fill="#ffd27a"><circle cx="38" cy="26.500" r="1.800"/><circle cx="50" cy="23.500" r="1.800"/><circle cx="62" cy="26.500" r="1.800"/><circle cx="50" cy="81" r="1.800"/></g>`,
  teyze: `<circle cx="50" cy="15" r="10" fill="#1f1a24"/><path d="M29 52c-5-22 3-35 21-35s26 13 21 35z" fill="#1f1a24"/>${bust("#c02d76", "#96205a")}${HEAD}${CHEEKS}${face("#1f1a24", "M42 51.500c4 7 12 7 16 0z")}<path d="M31 41c0-15 7-22 19-22s19 7 19 22c-4-8-10-12-19-12s-15 4-19 12z" fill="#1f1a24"/><circle cx="30.500" cy="55" r="3" fill="#ffd27a"/><circle cx="69.500" cy="55" r="3" fill="#ffd27a"/>`,
  bakkal: `${bust("#f4efe4", "#d9d0be")}<path d="M30 74l5-2 3 13h24l3-13 5 2v26H30z" fill="#4c7d3a"/>${HEAD}<path d="M31 45c-2-3-2-9 0-12l4 1v10zM69 45c2-3 2-9 0-12l-4 1v10z" fill="#8a8a90"/><path d="M29 33c0-11 8-17 21-17s21 6 21 17c-13-4-29-4-42 0z" fill="#8a4f24"/><path d="M28 34c14-5 30-5 44 0l-2 3c-13-4-27-4-40 0z" fill="#6b3a18"/>${face("#8a8a90", "M45 56.500c3 2 7 2 10 0")}${moustache("#8a8a90")}`,
};

export const portrait = (p: Person) => svg(`<svg viewBox="0 0 100 100">${DRAW[p]}</svg>`, "person");

export const NAME: Record<Person, string> = { sevgili: "Deine Freundin", anne: "Mutter", baba: "Vater", babaanne: "Oma", teyze: "Tante", bakkal: "Ladenbesitzer" };

/** Who you are writing with. Dreamt scenes only describe the person, so the words decide. */
export function personOf(s: Scenario): Person {
  const t = s.character.toLocaleLowerCase("de");
  if (/^die freundin|sevgili/.test(t)) return "sevgili";
  const words: [RegExp, Person][] = [
    [/groß(mutter|vater)|\bomas?\b|babaanne|anneanne/, "babaanne"], [/bakkal|laden|verkäufer|kellner|händler|nachbar\b/, "bakkal"],
    [/mutter|\bmama\b|\banne\b/, "anne"], [/vater|\bpapa\b|\bbaba\b|onkel|amca|dayı|bruder/, "baba"], [/tante|teyze|\bhala\b|schwester|cousine/, "teyze"],
  ];
  // The first person mentioned is the one who speaks.
  const hit = words.map(([r, p]) => [t.search(r), p] as const).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0])[0];
  return hit?.[1] ?? "sevgili";
}
/** Their field of colour; follows the four course colours. */
export const PERSON_COURSE: Record<Person, number> = { sevgili: 0, anne: 2, baba: 1, babaanne: 1, teyze: 0, bakkal: 3 };
