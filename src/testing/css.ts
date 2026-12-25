import { readFileSync } from "node:fs";

/** Read a file by its path under src/. */
export const src = (p: string) =>
  readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

/** Body of the first CSS rule whose selector list is exactly `selector`. */
export function rule(css: string, selector: string) {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = css.match(new RegExp(`(?:^|[}\\s])${esc}\\s*\\{([^}]*)\\}`));
  if (!m) throw new Error(`no rule for ${selector}`);
  return m[1];
}
