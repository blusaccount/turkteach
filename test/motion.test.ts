import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

// With animations held at their first frame, a lesson once showed only its header and the button.
test("nothing that comes in starts invisible", () => {
  const css = ["style", "visuals"].map((f) => readFileSync(new URL(`../src/${f}.css`, import.meta.url), "utf8")).join("\n");
  for (const name of ["enter", "rise", "snap", "mv-pop"]) {
    const from = css.match(new RegExp(`@keyframes ${name} \\{ from \\{([^}]*)\\}`))?.[1];
    expect(from, name).toBeDefined();
    expect(from, name).not.toContain("opacity");
  }
});
