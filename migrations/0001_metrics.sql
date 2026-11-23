-- irrational usage metrics: first-party, server-side, aggregate (src/mcp/metrics.ts).
-- One counter per day per dimension per key. No IP, no user agent string, no client name as
-- sent, no tool arguments, no per-user rows. Page views come from Cloudflare Web Analytics.
--
-- dim         key
-- mode        mcp                                  (MCP initialize, bots and monitors aside)
-- mcp_client  claude-code | claude-ai | ... | monitor | other  (the shared list, 23 Nov 2026)
-- mcp_tool    analyze_decision | list_biases | get_bias       (each tools/call)

CREATE TABLE IF NOT EXISTS daily (
  day  TEXT NOT NULL,              -- UTC date, YYYY-MM-DD
  dim  TEXT NOT NULL,
  key  TEXT NOT NULL,
  n    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, dim, key)
);
CREATE INDEX IF NOT EXISTS idx_daily_dim ON daily (dim, key);
