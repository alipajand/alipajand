/**
 * `pnpm budget:css`, after `pnpm build`: fails when a prerendered page outside the playground
 * links more than 30 KB of gzipped CSS. Needs Node 22.18+ (type stripping).
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { CSS_BUDGET_BYTES, isLabRoute, measureRouteCss, overBudget } from "./cssBudget.ts";

const NEXT_DIR = fileURLToPath(new URL("../.next", import.meta.url));

if (!existsSync(NEXT_DIR)) {
  console.error("No .next directory; run `pnpm build` first.");
  process.exit(1);
}

const routes = measureRouteCss(NEXT_DIR);
const kb = (bytes: number) => (bytes / 1024).toFixed(1).padStart(5);

for (const { route, files, gzipBytes } of routes) {
  const note = isLabRoute(route) ? "  (lab, not budgeted)" : "";
  console.log(`${kb(gzipBytes)} KB  ${String(files).padStart(2)} files  ${route}${note}`);
}

const failures = overBudget(routes);
if (failures.length > 0) {
  console.error(
    `\n${failures.length} route(s) over the ${kb(CSS_BUDGET_BYTES).trim()} KB gzipped CSS budget:`
  );
  for (const { route, gzipBytes } of failures) console.error(`  ${route}: ${kb(gzipBytes)} KB`);
  process.exit(1);
}
console.log(`\n${routes.length} routes measured; all content routes within budget.`);
