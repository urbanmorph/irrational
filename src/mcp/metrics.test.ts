import { describe, it, expect, vi } from "vitest";
import { mcpClient, MCP_CLIENTS, isBot, mcpCounters, record } from "./metrics";

// The one list shared by ops, yellide (overlooked), mugilu, irrational and schemes, agreed 23 Nov 2026.
// Cases copied word for word from ops-dashboard/worker/test/mcp-clients.test.js.
describe("mcpClient", () => {
  it("MCP client names land in the shared products", () => {
    const cases: [string | null, string][] = [
      ["claude-code", "claude-code"],
      ["Claude Code", "claude-code"],
      ["claude.ai", "claude-ai"],
      ["Claude Desktop", "claude-ai"],
      ["Cursor-VSCode", "cursor"],
      ["codex-mcp-client", "codex"],
      ["openai-mcp", "chatgpt"],
      ["codeium", "windsurf"],
      ["Visual Studio Code", "vscode"],
      ["cline-vscode", "vscode"],
      ["cline", "cline"],
      ["gemini-cli", "gemini"],
      ["zed", "zed"],
      ["mcp-inspector", "inspector"],
      // uptime checks, probes and directories are monitors, whatever product word they carry
      ["mcpbeat", "monitor"],
      ["glimind-probe", "monitor"],
      ["mcptry-health-check", "monitor"],
      ["hostedmcp-liveness", "monitor"],
      ["posthog-mcp-registry-probe", "monitor"],
      ["glama", "monitor"],
      ["glama-mcp-inspector", "monitor"],
      ["ziwei-seat", "other"],
      ["", "other"],
      [null, "other"],
    ];
    for (const [name, want] of cases)
      expect(mcpClient(name), String(name)).toBe(want);
  });

  it("every product maps to itself, so grouping twice changes nothing", () => {
    expect(MCP_CLIENTS).toEqual([
      "monitor",
      "claude-code",
      "claude-ai",
      "cursor",
      "codex",
      "chatgpt",
      "windsurf",
      "vscode",
      "gemini",
      "cline",
      "zed",
      "inspector",
      "other",
    ]);
    for (const p of MCP_CLIENTS) expect(mcpClient(p)).toBe(p);
  });
});

const init = (name?: string) => ({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { clientInfo: { name } },
});
const callTool = (name: string) => ({
  jsonrpc: "2.0",
  id: 2,
  method: "tools/call",
  params: { name, arguments: {} },
});
const UA = "node";

describe("mcpCounters", () => {
  it("an initialize counts one MCP use and its client product, never the name it sent", () => {
    expect(mcpCounters(init("Claude Code"), UA)).toEqual([
      ["mode", "mcp"],
      ["mcp_client", "claude-code"],
    ]);
    expect(mcpCounters(init("my-secret-agent"), UA)).toEqual([
      ["mode", "mcp"],
      ["mcp_client", "other"],
    ]);
  });

  it("MCP Inspector lands as inspector", () => {
    expect(mcpCounters(init("mcp-inspector"), UA)).toContainEqual([
      "mcp_client",
      "inspector",
    ]);
  });

  it("a monitor counts as mcp_client = monitor but never as mode = mcp", () => {
    expect(mcpCounters(init("glama-mcp-inspector"), UA)).toEqual([
      ["mcp_client", "monitor"],
    ]);
    // in a batch, the monitor's other calls are not use either
    expect(mcpCounters([init("mcpbeat"), callTool("list_biases")], UA)).toEqual(
      [
        ["mcp_client", "monitor"],
        ["mcp_tool", "list_biases"],
      ],
    );
  });

  it("a bot's initialize counts nothing by mode or client", () => {
    expect(mcpCounters(init("claude-code"), "UptimeRobot/2.0")).toEqual([]);
    expect(mcpCounters(init("claude-code"), null)).toEqual([]);
  });

  it("each tools/call counts its tool, only for the server's own tools", () => {
    expect(mcpCounters(callTool("analyze_decision"), UA)).toEqual([
      ["mcp_tool", "analyze_decision"],
    ]);
    expect(mcpCounters(callTool("drop table daily"), UA)).toEqual([]);
  });

  it("other methods and junk count nothing and never throw", () => {
    expect(
      mcpCounters({ jsonrpc: "2.0", id: 1, method: "tools/list" }, UA),
    ).toEqual([]);
    for (const junk of [
      null,
      42,
      "x",
      [null],
      { method: "initialize", params: null },
      { method: "tools/call" },
    ])
      expect(() => mcpCounters(junk, UA)).not.toThrow();
  });
});

describe("isBot", () => {
  it("crawlers, monitors and empty agents are bots; scripts and AI clients are use", () => {
    for (const ua of [
      "",
      null,
      "Googlebot/2.1",
      "UptimeRobot/2.0",
      "HeadlessChrome",
    ])
      expect(isBot(ua), String(ua)).toBe(true);
    for (const ua of ["node", "python-httpx/0.27", "Claude-User", "curl/8.4"])
      expect(isBot(ua), ua).toBe(false);
  });
});

describe("record", () => {
  it("upserts every counter in one batch", async () => {
    const bind = vi.fn((...a: unknown[]) => a);
    const db = {
      prepare: vi.fn(() => ({ bind })),
      batch: vi.fn(async () => []),
    };
    await record(db as never, "2026-11-23", [
      ["mode", "mcp"],
      ["mcp_client", "inspector"],
    ]);
    expect(db.prepare).toHaveBeenCalledTimes(1);
    expect(db.batch).toHaveBeenCalledWith([
      ["2026-11-23", "mode", "mcp"],
      ["2026-11-23", "mcp_client", "inspector"],
    ]);
  });

  it("does nothing without a database or counters, and never throws", async () => {
    await expect(
      record(undefined, "2026-11-23", [["mode", "mcp"]]),
    ).resolves.toBeUndefined();
    const db = { prepare: vi.fn(), batch: vi.fn() };
    await record(db as never, "2026-11-23", []);
    expect(db.batch).not.toHaveBeenCalled();
    const broken = {
      prepare: () => {
        throw new Error("D1 down");
      },
      batch: vi.fn(),
    };
    await expect(
      record(broken as never, "2026-11-23", [["mode", "mcp"]]),
    ).resolves.toBeUndefined();
  });
});
