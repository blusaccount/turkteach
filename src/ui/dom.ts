// Tiny DOM helper. Text always goes in as text nodes, never as markup.

export type Child = Node | string | number | null | undefined | false | Child[];

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") el.className = String(v);
    else if (k === "style") el.style.cssText = String(v);
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v as EventListener);
    else if (k in el && typeof v !== "string") (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  add(el, children);
  return el;
}
export function add(el: Node, children: Child[]) {
  for (const c of children) {
    if (Array.isArray(c)) add(el, c);
    else if (c !== null && c !== undefined && c !== false) el.appendChild(typeof c === "object" ? c : document.createTextNode(String(c)));
  }
}

/** Keeps an ending such as -de in one piece: browsers like to break the line after the hyphen. */
export const glue = (s: string) => s.replace(/(^|[\s(/„])-(?=\p{L})/gu, "$1-\u2060");

/** Static drawings from this code base only. Never pass data into it. */
export function svg(markup: string, cls = "", label = ""): SVGSVGElement {
  const wrap = document.createElement("div");
  wrap.innerHTML = markup;
  const el = wrap.firstElementChild as SVGSVGElement;
  if (cls) el.setAttribute("class", cls);
  if (label) {
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", label);
  } else el.setAttribute("aria-hidden", "true");
  return el;
}

const ICONS: Record<string, string> = {
  table: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="7.5" r="1.8"/><circle cx="7.8" cy="14.2" r="1.8"/><circle cx="16.2" cy="14.2" r="1.8"/>',
  cards: '<rect x="3" y="7" width="13" height="13" rx="2.5"/><path d="M8 4h10a3 3 0 0 1 3 3v9"/>',
  chat: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-5 4v-4.5a2.5 2.5 0 0 1-1-2z"/>',
  moon: '<path d="M20 14.5A8.2 8.2 0 1 1 9.5 4a6.6 6.6 0 0 0 10.5 10.5z"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  check: '<path d="M5 12.5 10 17l9-10"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  bulb: '<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  ask: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8v.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  undo: '<path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 0 12"/>',
  bolt: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>',
  lens: '<path d="M4 8.5V6a2 2 0 0 1 2-2h2.500M15.500 4H18a2 2 0 0 1 2 2v2.500M20 15.500V18a2 2 0 0 1-2 2h-2.500M8.500 20H6a2 2 0 0 1-2-2v-2.500M3 12h18"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  hand: '<path d="M8 12V6a1.5 1.5 0 0 1 3 0v5M11 10.5V4.7a1.5 1.5 0 0 1 3 0V11M14 11V6.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7c-3 0-4.5-2-6-5l-1-2.200a1.500 1.500 0 0 1 2.700-1.300L8 15"/>',
  dinner: '<path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 10V8"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><circle cx="17" cy="9.500" r="2.500"/><path d="M3 20a6 6 0 0 1 12 0M15.500 15.200A4.500 4.500 0 0 1 21.500 20"/>',
  gift: '<rect x="4" y="11" width="16" height="9" rx="1.500"/><path d="M3 7.500h18V11H3zM12 7.500V20"/><path d="M12 7.500c-2-4.500-6.500-3.500-4.500 0M12 7.500c2-4.500 6.500-3.500 4.500 0"/>',
  heart: '<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/>',
  tea: '<path d="M8 4h8c0 4-2 5-2 8s2 4 2 6a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2c0-2 2-3 2-6S8 8 8 4z"/><path d="M8.600 8h6.800"/>',
  home: '<path d="M3.500 11 12 4l8.500 7"/><path d="M6 9.500V20h12V9.500"/><path d="M10 20v-6h4v6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500a7.500 7.500 0 0 1 15 0"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  hash: '<path d="M9 4 7 20M17 4l-2 16M4 9h16.500M3.500 15H20"/>',
  run: '<circle cx="14.500" cy="4.800" r="1.800"/><path d="M8 10l4-2.500 3 3 3.500 1M12 8l-1.500 6 4 2.500-1 4.500M10.500 14 8 18H5"/>',
  palette: '<path d="M12 4a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.500-2.200-.6-1.500.3-2.800 2-2.800H18a3 3 0 0 0 3-3C21 7.500 17 4 12 4z"/><circle cx="8" cy="11" r=".8"/><circle cx="12" cy="8.300" r=".8"/><circle cx="16.300" cy="10.500" r=".8"/>',
  question: '<path d="M8 8.500a4 4 0 1 1 5.800 3.600c-1.300.7-1.800 1.500-1.800 2.900M12 19v.300"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>',
  pot: '<path d="M5 10h14v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM3 10h18M9.500 7h5"/>',
  bag: '<path d="M5 9h14l-1 11H6zM9 9V7a3 3 0 0 1 6 0v2"/>',
  spark: '<path d="M12 4l1.900 5.100L19 11l-5.100 1.900L12 18l-1.900-5.100L5 11l5.100-1.900z"/>',
};

export function icon(name: string, size = 22): SVGSVGElement {
  return svg(`<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] ?? ICONS.spark}</svg>`);
}

export const iconBtn = (name: string, label: string, onclick: (e: Event) => void, cls = "") =>
  h("button", { class: `icon-btn ${cls}`, type: "button", "aria-label": label, title: label, onclick }, icon(name));
