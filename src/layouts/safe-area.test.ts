import { describe, it, expect } from "vitest";
import { readdirSync } from "node:fs";
import { rule, src } from "../testing/css";

const layout = src("layouts/Layout.astro");
const globalCss = src("styles/global.css");
const nav = src("components/Nav.astro");
const footer = src("components/Footer.astro");
const checklist = src("pages/checklist.astro");
const home = src("pages/index.astro");

describe("safe-area insets for notched screens", () => {
  it("the shared layout's viewport meta opts into viewport-fit=cover", () => {
    const meta = layout.match(/<meta name="viewport" content="([^"]*)"/);
    expect(meta?.[1]).toContain("viewport-fit=cover");
  });

  it("the page gutter (.wrap) clears the left and right insets", () => {
    const wrap = rule(globalCss, ".wrap");
    expect(wrap).toMatch(/max\([^;]*env\(safe-area-inset-left\)/);
    expect(wrap).toMatch(/max\([^;]*env\(safe-area-inset-right\)/);
  });

  it("the header clears the top inset", () => {
    expect(rule(nav, ".site-nav")).toContain("env(safe-area-inset-top)");
  });

  it("the footer's last row clears the bottom inset", () => {
    expect(rule(footer, ".foot-legal")).toMatch(
      /max\([^;]*env\(safe-area-inset-bottom\)/,
    );
  });

  it("the footer keeps the page gutter as side padding", () => {
    // A `padding:` shorthand on this .wrap row would zero the gutter.
    expect(footer).toMatch(/class="wrap foot-legal"/);
    expect(rule(footer, ".foot-legal")).not.toMatch(/(^|[\s;])padding\s*:/);
  });

  it("the checklist's sheet sits inside the page gutter, so in landscape the card clears the notch", () => {
    // The card's own padding used to replace the gutter's safe-area padding (it was `class="sheet wrap"`).
    expect(checklist).toMatch(
      /<div class="wrap sheet-frame">\s*(<!--[^>]*-->\s*)?<article class="sheet">/,
    );
    expect(checklist).not.toMatch(/class="sheet wrap"/);
    // In print the paper's margin is the gutter: no extra frame padding.
    const print = checklist.slice(checklist.indexOf("@media print"));
    expect(rule(print, ".sheet-frame")).toMatch(/padding-inline:\s*0/);
  });

  it("the home page's full-width bands line up with the page gutter", () => {
    const band = rule(home, ".said");
    expect(band).toMatch(/padding-left:\s*max\(\s*var\(--edge\)/);
    expect(band).toContain("env(safe-area-inset-left)");
  });

  // .wrap's side padding grows on wide screens, so a max-width on the same element squeezes its
  // content to nothing. Put the max-width on what is inside it.
  const pages = readdirSync(new URL("../pages", import.meta.url)).filter((f) =>
    f.endsWith(".astro"),
  );
  it.each(pages)("%s sets no max-width on a .wrap element", (file) => {
    const page = src(`pages/${file}`);
    const beside = [...page.matchAll(/class="([^"]*\bwrap\b[^"]*)"/g)]
      .flatMap(([, names]) => names.split(/\s+/))
      .filter((name) => name !== "wrap");
    for (const name of beside) {
      const rules = page.matchAll(
        new RegExp(`(?:^|\\n)\\s*\\.${name}\\s*\\{([^}]*)\\}`, "g"),
      );
      for (const [, body] of rules)
        expect(body, name).not.toContain("max-width");
    }
  });
});
