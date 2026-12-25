import { describe, it, expect } from "vitest";
import { readdirSync } from "node:fs";
import { FAMILIES } from "../data/biases";
import { rule, src } from "../testing/css";

const globalCss = src("styles/global.css");
const card = src("components/AuditCard.astro");
const biasCard = src("components/BiasCard.astro");
const home = src("pages/index.astro");
const checklist = src("pages/checklist.astro");

const styled = ["components", "layouts", "pages"].flatMap((dir) =>
  readdirSync(new URL(`../${dir}`, import.meta.url))
    .filter((f) => f.endsWith(".astro"))
    .map((f) => `${dir}/${f}`),
);

const token = (name: string) => {
  const m = globalCss.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`));
  if (!m) throw new Error(`no token ${name}`);
  return m[1];
};

// WCAG 2 relative luminance and contrast ratio.
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const rem = (css: string, selector: string) =>
  Number(rule(css, selector).match(/font-size:\s*([\d.]+)rem/)?.[1]);

describe("text contrast meets WCAG AA (4.5:1)", () => {
  const CHIP = "#fcecea"; // the confidence chip's tint over white
  const surfaces = ["#ffffff", token("paper"), token("paper-2"), CHIP];

  it.each(["taupe", "vermilion-deep", "vermilion-deeper"])(
    "--color-%s reads on every light surface",
    (name) => {
      for (const bg of surfaces)
        expect(contrast(token(name), bg), bg).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(Object.entries(FAMILIES))(
    "the %s family name reads on every light surface",
    (_, family) => {
      for (const bg of surfaces)
        expect(contrast(family.textColor, bg), bg).toBeGreaterThanOrEqual(4.5);
    },
  );

  it("family names use the text shade, not the bright edge", () => {
    expect(rule(biasCard, ".fam")).toContain("color: var(--edge-text)");
    expect(rule(checklist, ".fam-name")).toContain("color: var(--edge-text)");
  });

  it.each(["styles/global.css", ...styled])(
    "%s keeps the bright vermilion off text and button fills",
    (file) => {
      expect(src(file)).not.toMatch(
        /(?<![-\w])(color|background):\s*var\(--color-vermilion\)/,
      );
    },
  );
});

describe("text sizes", () => {
  it("the readout's structural labels are at least 12px", () => {
    expect(rem(card, ".k")).toBeGreaterThanOrEqual(0.75);
    expect(rem(card, ".sk")).toBeGreaterThanOrEqual(0.75);
  });
  it.each([".no", ".fam", ".ask-label", ".row b", ".src"])(
    "the bias card's %s label is at least 12px",
    (selector) => {
      expect(rem(biasCard, selector)).toBeGreaterThanOrEqual(0.75);
    },
  );
  it("the checklist's family names are at least 12px", () => {
    expect(rem(checklist, ".fam-name")).toBeGreaterThanOrEqual(0.75);
  });
  it("the checklist's footer is at least 12px", () => {
    expect(rem(checklist, ".sheet-foot")).toBeGreaterThanOrEqual(0.75);
  });
  it("the privacy promise under the forge is at least 13px", () => {
    expect(rem(home, ".forge-note")).toBeGreaterThanOrEqual(0.8125);
  });
});

describe("line length and wrapping", () => {
  it.each([".system", ".bli", ".rbody"])(
    "readout prose %s has a capped measure",
    (selector) => {
      expect(rule(card, selector)).toMatch(/max-width:\s*\d+ch/);
    },
  );
  it("headings balance and prose avoids one-word last lines", () => {
    expect(globalCss).toMatch(/h1,\s*h2,\s*h3\s*\{[^}]*text-wrap:\s*balance/);
    expect(globalCss).toMatch(
      /p,\s*li,\s*figcaption\s*\{[^}]*text-wrap:\s*pretty/,
    );
    // The audit's bullets are divs, so the global rule misses them.
    expect(rule(card, ".bli")).toMatch(/text-wrap:\s*pretty/);
  });
});
