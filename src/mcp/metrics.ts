// First-party MCP usage counts, server-side and aggregate (the yellide pattern,
// overlooked/functions/lib/metrics.js and lib/mcp.js). Daily counters in D1: no IP, no user
// agent string, no client name as sent, no arguments, no per-user rows ("never who", 18 Nov 2026).
// Writes are best-effort: counting must never change or delay a response.
import { TOOLS } from "./handler";

// MCP client products, from the client's own name at initialize; anything else is "other", so a
// name someone gave their own client is never kept. The first match wins: a probe is a monitor
// whatever product it names, and cursor-vscode is cursor. One list for ops, yellide (overlooked),
// mugilu, irrational and schemes, agreed 23 Nov 2026: the reference copy is
// ops-dashboard/worker/src/mcp-clients.js; keep the copies identical. A product name maps to itself.
const CLIENTS: [string, RegExp][] = [
  [
    "monitor",
    /probe|health|check|liveness|monitor|uptime|beat|registry|directory|census|catalog|glama/,
  ],
  ["claude-code", /claude[ -]?code/],
  ["claude-ai", /claude/],
  ["cursor", /cursor/],
  ["codex", /codex/],
  ["chatgpt", /chatgpt|openai/],
  ["windsurf", /windsurf|codeium/],
  ["vscode", /visual studio code|vscode|copilot/],
  ["gemini", /gemini/],
  ["cline", /\bcline\b/],
  ["zed", /^zed\b/],
  ["inspector", /inspector/],
];
export const MCP_CLIENTS = [...CLIENTS.map(([k]) => k), "other"];

/** The MCP client product for a clientInfo.name: one of MCP_CLIENTS. */
export function mcpClient(name: unknown): string {
  const s = typeof name === "string" ? name.toLowerCase().slice(0, 100) : "";
  return CLIENTS.find(([, re]) => re.test(s))?.[0] ?? "other";
}

/** Crawlers, monitors, link previews and empty agents: not use. Scripts and AI clients acting for a
 *  person are use. The same list as yellide's isBot(). */
export function isBot(ua: string | null | undefined): boolean {
  return (
    !ua ||
    /bot|crawl|spider|slurp|headless|lightpanda|scan|monitor|uptime|preview|facebookexternalhit|whatsapp|telegram|embedly|bytespider|google-extended|meta-external|cohere-ai/i.test(
      ua,
    )
  );
}

export type Counter = [dim: string, key: string];

const TOOL_NAMES = new Set<string>(TOOLS.map((t) => t.name));
const field = (o: unknown, k: string): unknown =>
  o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined;

/** The [dim, key] counters one MCP request body adds. Pure, never throws.
 *  initialize: mode = mcp and mcp_client = product (bots aside); a monitor counts as
 *  mcp_client = monitor but never as mode = mcp. tools/call: mcp_tool = the server's own tool name. */
export function mcpCounters(
  body: unknown,
  ua: string | null | undefined,
): Counter[] {
  const bot = isBot(ua);
  let out: Counter[] = [];
  let monitor = false;
  for (const m of Array.isArray(body) ? body : [body]) {
    const method = field(m, "method");
    const params = field(m, "params");
    if (method === "initialize" && !bot) {
      const product = mcpClient(field(field(params, "clientInfo"), "name"));
      monitor ||= product === "monitor";
      out.push(["mode", "mcp"], ["mcp_client", product]);
    } else if (method === "tools/call") {
      const name = field(params, "name");
      if (typeof name === "string" && TOOL_NAMES.has(name))
        out.push(["mcp_tool", name]);
    }
  }
  if (monitor) out = out.filter(([dim]) => dim !== "mode");
  return out;
}

const UPSERT =
  "INSERT INTO daily (day, dim, key, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, dim, key) DO UPDATE SET n = n + 1";

/** Add the counters to D1 in one batch. Does nothing without a binding; never throws. */
export async function record(
  db: D1Database | undefined,
  day: string,
  pairs: Counter[],
): Promise<void> {
  if (!db || !pairs.length) return;
  try {
    const upsert = db.prepare(UPSERT);
    await db.batch(pairs.map(([dim, key]) => upsert.bind(day, dim, key)));
  } catch {
    // best-effort: metrics must never surface to a client
  }
}
