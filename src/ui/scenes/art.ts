// The moving pictures. All on a 320 × 170 grid, flat shapes, light from the top left.
// Every state has a readable last frame, so they also work without animation.

import type { SceneArt, Thing } from "../../content/visuals";

const P = "#1d54bd";
const skinA = "#e8b48c";

interface Look { coat: string; hair: string; skin?: string; long?: boolean; bun?: boolean }
const LOOK = {
  ben: { coat: P, hair: "#4a2f1c" },
  friend: { coat: "#5f8fe0", hair: "#1f1a24", long: true },
  sen: { coat: "#d8342b", hair: "#2a1a14", long: true },
  elder: { coat: "#a3423c", hair: "#b9c0cc", bun: true },
  o: { coat: "#6b7a99", hair: "#3b2a1c" },
  ayse: { coat: "#c02d76", hair: "#2a1a14", long: true },
} satisfies Record<string, Look>;

/** A person standing on (x, y). */
const person = (x: number, y: number, l: Look, cls = "", s = 1) =>
  `<g class="${cls}"><g transform="translate(${x} ${y}) scale(${s})">${l.long ? `<path d="M-15-58a15 15 0 0 1 30 0v20h-30z" fill="${l.hair}"/>` : ""}${l.bun ? `<circle cx="0" cy="-75" r="6.500" fill="${l.hair}"/>` : ""}<path d="M-18 0v-26a18 18 0 0 1 36 0V0z" fill="${l.coat}"/><path d="M6 0v-42a18 18 0 0 1 12 16V0z" fill="#000" opacity=".160"/><circle cy="-56" r="13" fill="${l.skin ?? skinA}"/><path d="M-14-56a14 14 0 0 1 28 0c-5-7-10-8-15-7-5 0-9 2-13 7z" fill="${l.hair}"/><circle cx="-4.500" cy="-54" r="1.600" fill="#2a1a14"/><circle cx="4.500" cy="-54" r="1.600" fill="#2a1a14"/><path d="M-4-48.500q4 3 8 0" fill="none" stroke="#2a1a14" stroke-width="1.500" stroke-linecap="round"/></g></g>`;

/** The cat looks to the right, standing on (0, 0). */
const CAT = `<path d="M-17-13c-10-1-13-10-9-18" fill="none" stroke="#e0851b" stroke-width="5" stroke-linecap="round"/><path d="M-20 0v-13a11 11 0 0 1 11-11H9a9 9 0 0 1 9 9V0h-7v-8h-23V0z" fill="#f0a21c"/><path d="M8-32l1-10 7 5zM25-32l-1-10-7 5z" fill="#e0851b"/><circle cx="16.500" cy="-27" r="10.500" fill="#f0a21c"/><circle cx="14" cy="-28" r="1.500" fill="#33200a"/><circle cx="21" cy="-28" r="1.500" fill="#33200a"/><path d="M-9-24v6M-3-24v6M3-24v6" stroke="#c96f10" stroke-width="2.500" stroke-linecap="round"/>`;

/** A small house, bottom centre at (0, 0). */
const HOUSE = `<path d="M-20 0v-24h40V0z" fill="#fff1d0"/><path d="M8 0v-24h12V0z" fill="#000" opacity=".100"/><path d="M-27-22 0-46l27 24z" fill="#d8342b"/><path d="M-6 0v-15H6V0z" fill="#8a4f24"/>`;
const THINGS: Record<Thing, string> = {
  ev: HOUSE,
  araba: `<path d="M-26-6v-11h10l7-11H9l9 11h8v11z" fill="#0a7f7a"/><path d="M-10-18l4-7h12l5 7z" fill="#dff3f1"/><circle cx="-14" cy="-6" r="6" fill="#22304f"/><circle cx="14" cy="-6" r="6" fill="#22304f"/>`,
  kedi: `<g transform="translate(-1 0)">${CAT}</g>`,
  telefon: `<rect x="-11" y="-42" width="22" height="42" rx="4.500" fill="#22304f"/><rect x="-8" y="-37" width="16" height="30" rx="1.500" fill="#9fd0ff"/>`,
};

/** An arrow whose line draws itself. */
const arrow = (cls: string, x1: number, x2: number, y: number) =>
  `<g class="mv-arrow ${cls}"><path pathLength="1" class="mv-shaft" d="M${x1} ${y}H${x2 - 4}"/><path class="mv-tip" d="M${x2 - 13} ${y - 10}l12 10-12 10"/></g>`;

const GLASS = "M-10-34C-10-22-6-21-6-16-6-11-10-9-9-1Q-9 0-8 0H8Q9 0 9-1C10-9 6-11 6-16 6-21 10-22 10-34z";
/** A tea glass standing on (x, y). `tea` is a class that decides how full it is. */
const glass = (x: number, y: number, cls = "", s = 1) =>
  `<g class="${cls}"><g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="1" rx="15" ry="3.500" fill="#d8342b"/><path d="${GLASS}" class="mv-glass"/><path class="mv-liq" d="${GLASS}" transform="translate(0 -1) scale(.820 .860)"/></g></g>`;

const cross = (x: number, y: number, r: number, cls = "") => `<path class="mv-x ${cls}" d="M${x - r} ${y - r}l${2 * r} ${2 * r}M${x + r} ${y - r}l${-2 * r} ${2 * r}"/>`;
const GROUND = (y: number) => `<rect class="mv-ground" x="0" y="${y}" width="320" height="${170 - y}"/>`;
const label = (x: number, y: number, t: string, cls = "") => `<text class="mv-t ${cls}" x="${x}" y="${y}" text-anchor="middle">${t}</text>`;

const EYE = (x: number, y: number) => `<g transform="translate(${x} ${y})"><path d="M-22 0Q0-22 22 0 0 22-22 0z" fill="#fff"/><circle r="9" fill="#1d54bd"/><circle r="4" fill="#0f2350"/></g>`;
const SHOES = `<g fill="#c02d76"><path d="M-22 0v-8c5 2 9 1 12-1 2 4 7 4 8 7v2z"/><path d="M2 0v-8c5 2 9 1 12-1 2 4 7 4 8 7v2z"/></g><path d="M-22-1.500h20M2-1.500h20" stroke="#7d1a4b" stroke-width="3"/>`;

/** A brick of the word train; people pieces carry a head. */
const wagon = (x: number, w: number, t: string, cls: string, head = false) =>
  `<g class="${cls}">${head ? `<circle cx="${x + w / 2}" cy="62" r="13" fill="${skinA}"/><path d="M${x + w / 2 - 14} 62a14 14 0 0 1 28 0c-5-7-10-8-15-7-5 0-9 2-13 7z" fill="#2a1a14"/><circle cx="${x + w / 2 - 4}" cy="64" r="1.600" fill="#2a1a14"/><circle cx="${x + w / 2 + 5}" cy="64" r="1.600" fill="#2a1a14"/>` : ""}<rect class="mv-w" x="${x}" y="74" width="${w}" height="46" rx="8"/><circle cx="${x + 16}" cy="122" r="8" class="mv-wheel"/><circle cx="${x + w - 16}" cy="122" r="8" class="mv-wheel"/><text class="mv-wt" x="${x + w / 2}" y="105" text-anchor="middle">${t}</text></g>`;

type Opts = { sign?: string; thing?: Thing };

export const SCENE: Record<SceneArt, (o: Opts) => string> = {
  place: ({ sign }) =>
    `${GROUND(140)}<path class="mv-in" d="M104 66h112v74H104z"/><path d="M104 66h8v26h-8zM208 66h8v26h-8z" fill="#c9a36a"/><path class="mv-floor" d="M104 136h112v6H104z"/><path d="M90 68 160 16l70 52z" fill="#d8342b"/><path d="M160 16l70 52h-34z" fill="#000" opacity=".160"/>${sign ? `<rect x="118" y="42" width="84" height="21" rx="6" fill="#fff"/><text x="160" y="58" text-anchor="middle" class="mv-sign">${sign}</text>` : ""}<g class="mv-sill l"><path d="M108 94v42"/></g><g class="mv-sill r"><path d="M212 94v42"/></g>${arrow("a-in", 22, 128, 116)}${arrow("a-out", 158, 254, 116)}<g class="mv-cat"><g transform="translate(0 139)">${CAT}</g></g>`,

  people: ({ thing }) =>
    `${GROUND(140)}${person(160, 122, LOOK.o, "pe o", 0.74)}${person(48, 142, LOOK.friend, "pe biz", 0.95)}${person(96, 148, LOOK.ben, "pe ben biz", 1.08)}${person(272, 142, LOOK.elder, "pe siz", 0.95)}${person(224, 148, LOOK.sen, "pe sen siz", 1.08)}${label(96, 165, "ben", "tl ben")}${label(224, 165, "sen", "tl sen")}${label(160, 138, "o", "tl o")}${label(72, 165, "biz", "tl biz")}${label(248, 165, "siz", "tl siz")}${thing ? `<g class="mv-thing"><rect x="-34" y="-50" width="68" height="56" rx="14" class="mv-bub"/><path d="M-7 5 0 14 7 5z" class="mv-bub"/><g transform="translate(0 0)">${THINGS[thing]}</g></g>` : ""}`,

  tea: () =>
    `<path class="mv-zone di" d="M8 14h92v124H8z"/><path class="mv-zone now" d="M108 14h104v124H108z"/><path class="mv-zone ecek" d="M220 14h92v124h-92z"/><path class="mv-line" d="M10 138h292"/><path class="mv-line" d="M294 130l10 8-10 8" fill="none"/>${label(54, 160, "gestern", "di")}${label(160, 160, "jetzt", "now")}${label(266, 160, "morgen", "ecek")}${person(142, 137, LOOK.ben, "mv-me", 1.12)}${glass(54, 136, "g di empty", 1.5)}${glass(188, 136, "g iyor", 1.5)}${glass(188, 136, "g miyor", 1.5)}${cross(188, 111, 17, "miyor")}${glass(266, 136, "g ecek", 1.5)}${[30, 66, 102, 194, 230, 266].map((x, i) => glass(x + 8, 136, `g ir i${i}`, 0.95)).join("")}`,

  tray: () =>
    `<rect x="34" y="134" width="252" height="14" rx="7" fill="#c9a36a"/><rect x="34" y="142" width="252" height="6" rx="3" fill="#000" opacity=".160"/>${glass(94, 132, "g t1", 1.75)}${glass(160, 132, "g t2", 1.75)}${glass(226, 132, "g t3", 1.75)}<rect class="mv-ring all" x="54" y="62" width="212" height="84" rx="42"/><rect class="mv-ring one" x="130" y="64" width="60" height="82" rx="30"/><g class="mv-hand"><path d="M146 0h28v14h-28z" fill="${P}"/><path d="M147 12h26v18a8 8 0 0 1-8 8h-10a8 8 0 0 1-8-8z" fill="${skinA}"/><rect x="148" y="26" width="9" height="32" rx="4.500" fill="${skinA}"/><path d="M160 24v10M167 24v9" stroke="#c98f66" stroke-width="2" stroke-linecap="round"/></g>`,

  ropes: ({ sign }) =>
    `${GROUND(140)}<path class="mv-rope l dangle" d="M78 104q10 24 36 30"/><path class="mv-rope l tight" d="M78 104q42 14 84 6"/><path class="mv-rope r tight" d="M162 110q30-6 62-10"/>${person(62, 146, LOOK.ayse, "", 1.12)}<circle cx="79" cy="105" r="5.500" fill="${skinA}"/><g class="mv-home"><g transform="translate(252 144) scale(1.550)">${HOUSE}</g><circle class="mv-ringlet" cx="223" cy="100" r="5.500"/></g><circle class="mv-knot" cx="162" cy="110" r="8"/>${sign === "" ? "" : label(62, 164, "Ayşe") + label(252, 164, "ev")}`,

  gate: () =>
    `${GROUND(140)}<g class="mv-boom"><rect x="164" y="88" width="104" height="11" rx="4" fill="#fff"/><path d="M178 88h16v11h-16zM210 88h16v11h-16zM242 88h16v11h-16z" fill="#d8342b"/></g><rect x="158" y="80" width="14" height="62" rx="4" fill="#5a6785"/><circle class="mv-lamp" cx="165" cy="74" r="8"/><g class="mv-dream"><circle cx="86" cy="62" r="4" class="mv-bub"/><circle cx="98" cy="52" r="6" class="mv-bub"/><rect x="104" y="6" width="96" height="50" rx="22" class="mv-bub"/><g transform="translate(176 48) scale(.800)">${HOUSE}</g>${person(128, 50, LOOK.ben, "", 0.48)}</g><g transform="translate(284 142)">${HOUSE}</g><g class="mv-walker">${person(0, 146, LOOK.ben, "", 1.08)}</g>`,

  shoes: () =>
    `${GROUND(140)}<rect x="176" y="24" width="96" height="116" rx="6" fill="#c9a36a"/><rect x="184" y="32" width="80" height="108" class="mv-in"/><g class="mv-ayse">${person(224, 138, LOOK.ayse, "", 1.2)}</g><g class="mv-door"><rect x="184" y="32" width="80" height="108" fill="#8a4f24"/><path d="M194 42h60v36h-60zM194 88h60v42h-60z" fill="#000" opacity=".140"/><circle cx="254" cy="90" r="4" fill="#f4b13c"/></g><rect x="176" y="146" width="96" height="9" rx="3" fill="#5a6785"/><g class="mv-pair"><g transform="translate(224 150) scale(1.500)">${SHOES}</g></g><g class="mv-eye">${EYE(58, 74)}<path class="mv-gaze" d="M88 78 196 96"/></g><g class="mv-eye low">${EYE(58, 74)}<path class="mv-gaze" d="M86 86 182 136"/></g><g class="mv-told">${person(44, 146, LOOK.elder, "", 1.1)}<rect x="70" y="16" width="92" height="66" rx="18" class="mv-bub"/><path d="M78 74 66 92l24-12z" class="mv-bub"/>${person(116, 76, LOOK.ayse, "", 0.74)}</g>`,

  train: () =>
    `<path class="mv-line" d="M4 131h312"/><path class="mv-line" d="M20 97h250"/>${wagon(8, 104, "hazır", "w stem")}${wagon(118, 92, "değil", "w neg")}${wagon(118, 64, "mı", "w ask")}${wagon(0, 68, "sın", "w per sin1", true)}${wagon(0, 68, "sin", "w per sin2", true)}`,
};
