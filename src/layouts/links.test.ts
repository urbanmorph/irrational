import { describe, expect, it } from "vitest";
import { BIASES } from "../data/biases";
import { src } from "../testing/css";

const home = src("pages/index.astro");
const guide = src("pages/biases.astro");

describe("links that must keep working", () => {
  it("/#engine, linked from other sites, still lands on the prompt box", () => {
    expect(home).toMatch(/id="engine"[\s\S]*id="forge-input"/);
  });
  it("/biases#<id>, named in the page's structured data, has a target", () => {
    expect(guide).toContain("biases#${b.id}");
    expect(guide).toMatch(/<details[^>]*id=\{b\.id\}/);
    expect(new Set(BIASES.map((b) => b.id)).size).toBe(BIASES.length);
  });
  it("the home page copies the engine's real prompt", () => {
    expect(home).toContain("forgePrefix('forward')");
  });
});
