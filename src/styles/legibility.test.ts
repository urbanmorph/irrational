import { describe, it, expect } from "vitest";
import { readdirSync } from "node:fs";
import { FAMILIES } from "../data/biases";
import { rule, src } from "../testing/css";

const globalCss = src("styles/global.css");

const styled = [
  "styles/global.css",
  ...["components", "layouts", "pages"].flatMap((dir) =>
    readdirSync(new URL(`../${dir}`, import.meta.url))
      .filter((f) => f.endsWith(".astro"))
      .map((f) => `${dir}/${f}`),
  ),
];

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

describe("text contrast meets WCAG AA (4.5:1)", () => {
  it.each(["paper", "paper-2"])("ink and muted text read on %s", (bg) => {
    for (const text of ["ink", "muted"])
      expect(contrast(token(text), token(bg)), text).toBeGreaterThanOrEqual(
        4.5,
      );
  });
  it("soft text reads on ink", () => {
    expect(contrast(token("on-ink"), token("ink"))).toBeGreaterThanOrEqual(4.5);
  });
  it.each(Object.entries(FAMILIES))(
    "%s: ink reads on the highlighter, and the highlighter reads on ink",
    (_, family) => {
      expect(contrast(token("ink"), family.color)).toBeGreaterThanOrEqual(4.5);
    },
  );
  it.each(styled)("%s never sets highlighter text on a light page", (file) => {
    // The one place a highlighter colours text is the picked line, on ink.
    const css = src(file).replace(/\.mark\[aria-current[^}]*\}/g, "");
    expect(css).not.toMatch(/(?<![-\w])color:\s*var\(--hl\)/);
  });
});

describe("text size and wrapping", () => {
  it.each(styled)("%s has no text under 13px", (file) => {
    const sizes = [...src(file).matchAll(/font-size:\s*([\d.]+)rem/g)];
    for (const [, size] of sizes)
      expect(Number(size)).toBeGreaterThanOrEqual(0.8125);
  });
  it("headings balance and prose avoids one-word last lines", () => {
    expect(rule(globalCss, "h3")).toMatch(/text-wrap:\s*balance/);
    expect(rule(globalCss, "figcaption")).toMatch(/text-wrap:\s*pretty/);
  });
});

describe("the design's plain voice", () => {
  it.each(styled)("%s uses no small-capital labels", (file) => {
    expect(src(file)).not.toMatch(/text-transform:\s*uppercase/);
  });
});
