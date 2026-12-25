import { describe, expect, it } from "vitest";
import { BIASES } from "./biases";
import { EXAMPLES, isMark } from "./examples";

describe("worked examples", () => {
  it("offers three decisions with unique ids", () => {
    expect(EXAMPLES).toHaveLength(3);
    expect(new Set(EXAMPLES.map((e) => e.id)).size).toBe(3);
  });

  it.each(EXAMPLES.map((e) => [e.id, e] as const))(
    "%s highlights at least three lines, each tied to a real bias",
    (_, ex) => {
      const marks = ex.said.filter(isMark);
      expect(marks.length).toBeGreaterThanOrEqual(3);
      // One highlight per bias, so a bias id names one panel on the page.
      expect(new Set(marks.map((m) => m.bias)).size).toBe(marks.length);
      for (const m of marks) {
        expect(BIASES.map((b) => b.id)).toContain(m.bias);
        expect(m.why).not.toBe("");
        expect(m.ask).toMatch(/\?$/);
      }
    },
  );

  it.each(EXAMPLES.map((e) => [e.id, e] as const))(
    "%s reads as one clean passage, with no lost or doubled spaces",
    (_, ex) => {
      const text = ex.said.map((p) => (isMark(p) ? p.text : p)).join("");
      expect(text).not.toMatch(/ {2}|[.?!,][A-Za-z]|^ | $/);
      for (const m of ex.said.filter(isMark))
        expect(m.text).toBe(m.text.trim());
    },
  );
});
