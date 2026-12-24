// Turns the Vite build into one self-contained page, dist/artifact.html, for publishing as a
// claude.ai artifact: a complete HTML document with its CSS and JS inlined.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dist = "dist";
let html = readFileSync(join(dist, "index.html"), "utf8");
const read = (p) => readFileSync(join(dist, p), "utf8");

html = html.replace(/<link rel="stylesheet"[^>]*href="\.?\/?(assets\/[^"]+\.css)"[^>]*>/g, (_, p) => `<style>\n${read(p)}\n</style>`);
let script = "";
html = html.replace(/<script type="module" crossorigin src="\.?\/?(assets\/[^"]+\.js)"><\/script>/g, (_, p) => {
  script = read(p).replace(/<\/script/gi, "<\\/script");
  return "";
});
if (!script) throw new Error("No bundled script found in dist/index.html");
html = html.replace("</body>", () => `<script type="module">\n${script}\n</script>\n  </body>`);

if (!/^<!doctype html>/i.test(html)) throw new Error("dist/index.html has no doctype");
if (/(src|href)="\.?\/?assets\//.test(html)) throw new Error("An asset was not inlined");
writeFileSync(join(dist, "artifact.html"), html);
console.log(`dist/artifact.html: ${(html.length / 1024).toFixed(1)} KB`);
