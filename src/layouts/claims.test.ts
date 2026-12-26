import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { src } from "../testing/css";

const llms = readFileSync(
  new URL("../../public/llms.txt", import.meta.url),
  "utf8",
);
// One line, so a phrase is found even where the source wraps.
const flat = (s: string) => s.replace(/\s+/g, " ");

describe("what the site says about storing decisions", () => {
  // We keep daily MCP totals, and the online MCP server receives the decision to write its reply.
  // So "we store nothing" and "it never reaches us" are not true; "never store your decision" is.
  it.each([
    ["privacy", src("pages/privacy.astro")],
    ["about", src("pages/about.astro")],
    ["mcp", src("pages/mcp.astro")],
    ["home", src("pages/index.astro")],
    ["layout", src("layouts/Layout.astro")],
    ["printed sheet", src("data/checklist.ts")],
    ["llms.txt", llms],
  ])("%s claims no more than is true", (_, text) => {
    expect(flat(text)).not.toMatch(
      /stores? nothing|nothing (about you )?stored|never (reaches|touches) us|nothing leaves you|receive, see/i,
    );
  });
  it("the privacy page says the online MCP server receives the decision", () => {
    const page = flat(src("pages/privacy.astro"));
    expect(page).toContain("We never store your decision.");
    expect(page).toMatch(/MCP server[^.]*receives your decision/);
  });
});

it("the about page links the study it relies on", () => {
  expect(src("pages/about.astro")).toContain(
    "https://arxiv.org/abs/2310.13548",
  );
});
