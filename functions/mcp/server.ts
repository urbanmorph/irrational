// Cloudflare Pages Function, the stateless MCP JSON-RPC endpoint at /mcp/server.
// All logic is the tested handleMcp(); this is just the HTTP layer. Living here (instead of
// an Astro SSR route) keeps the rest of the site pure-static.
import { handleMcp, type JsonRpcRequest } from "../../src/mcp/handler";
import { mcpCounters, record } from "../../src/mcp/metrics";

// DB: the D1 database irrational-metrics (migrations/0001_metrics.sql). Without it, nothing is counted.
interface Env {
  DB?: D1Database;
}

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Mcp-Session-Id, Mcp-Protocol-Version",
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });

export const onRequestOptions = () =>
  new Response(null, { status: 204, headers: CORS });

export const onRequestGet = () =>
  json({
    name: "irrational",
    version: "0.1.0",
    transport: "http",
    methods: "POST JSON-RPC 2.0 (initialize · tools/list · tools/call)",
    docs: "https://irrational.pages.dev/mcp",
  });

export const onRequestPost: PagesFunction<Env> = async ({
  request,
  env,
  waitUntil,
}) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error" },
      },
      400,
    );
  }

  // Counted after the response, never in its way: the mode, the client product and each tool
  // (src/mcp/metrics.ts). A metrics error never changes or delays the answer.
  if (env.DB) {
    try {
      const pairs = mcpCounters(body, request.headers.get("user-agent"));
      if (pairs.length)
        waitUntil(record(env.DB, new Date().toISOString().slice(0, 10), pairs));
    } catch {
      // metrics must never change a response
    }
  }

  if (Array.isArray(body)) {
    const out = body.map((r) => handleMcp(r as JsonRpcRequest)).filter(Boolean);
    return json(out);
  }

  const res = handleMcp(body as JsonRpcRequest);
  if (res === null) return new Response(null, { status: 202, headers: CORS }); // notification
  return json(res);
};
