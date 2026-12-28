import "./style.css";
import "./visuals.css";
import { app, boot, go, load, root, type Tab } from "./app";
import { h } from "./ui/dom";
import { teaGlass } from "./ui/art";
import { startSound } from "./sound";
import "./ui/home";
import "./ui/words";
import "./ui/family";
import { maybeDream } from "./ui/dreams";

interface Hot {
  data?: { tab?: Tab };
  ready?: (start: (d?: { tab?: Tab }) => void) => void;
  snapshot?: (f: () => { tab: Tab }) => void;
}
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;

async function start(data?: { tab?: Tab }) {
  app.tab = data?.tab ?? "table";
  root.replaceChildren(h("div", { class: "loading", role: "status", "aria-label": "Wird geladen" }, teaGlass(0.7)));
  try {
    await boot();
  } catch {
    root.replaceChildren(h("div", { class: "loading" }, h("p", {}, "Dein Lernstand lädt gerade nicht."), h("button", { class: "btn", type: "button", onclick: () => start(data) }, "Noch einmal versuchen")));
    return;
  }
  go(app.tab);
  maybeDream();
}

// Leaving: write what is still waiting. Coming back after a while: another device may have been used.
let away = 0;
document.addEventListener("visibilitychange", async () => {
  if (!app.store) return;
  if (document.visibilityState === "hidden") {
    away = Date.now();
    app.store.flush();
  } else if (away && Date.now() - away > 10 * 60_000 && document.querySelector(".room") && !document.querySelector("dialog[open]")) {
    try {
      await load();
      if (document.querySelector(".room")) go(app.tab, true);
    } catch {
      /* keep what we have */
    }
  }
});
window.addEventListener("pagehide", () => app.store?.flush());

startSound(() => app.S?.profile.sounds ?? true);
hot?.snapshot?.(() => ({ tab: app.tab }));
if (hot?.ready) hot.ready(start);
else start(hot?.data);
