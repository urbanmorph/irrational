// No API keys. The docs ask for a User-Agent and say it is not stored. Since 23 Nov 2026 MCP use is
// counted as daily totals (src/mcp/metrics.ts), so the docs say exactly what is kept, and no longer
// claim that nothing is.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (f: string) =>
  readFileSync(new URL(`../../${f}`, import.meta.url), "utf8").replace(
    /\s+/g,
    " ",
  );
const ASK =
  "Please send a `User-Agent` that names your app (for example `my-app/1.0`). We don't store it, and we don't track who you are.";
const MCP =
  "We keep only daily totals of MCP use: how many sessions, which kind of client (for example `claude-code`) and which tool. Never your input, your client's name, your IP or your User-Agent.";

describe("the User-Agent request in the docs", () => {
  it.each(["README.md", "public/llms.txt"])(
    "%s asks for one and says what is counted",
    (f) => {
      expect(read(f)).toContain(ASK);
      expect(read(f)).toContain(MCP);
      expect(read(f)).not.toContain(
        "We don't keep anything about MCP callers.",
      );
    },
  );
});
