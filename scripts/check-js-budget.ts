/**
 * `pnpm budget:js`, after `pnpm build`: fails when a prerendered page references more gzipped
 * JavaScript than its route class allows, when a page has no budget at all, or when a chunk
 * loaded on demand outgrows the lazy-chunk ceiling. Needs Node 22.18+ (type stripping).
 */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { checkJsBudgets, LAZY_CHUNK_BUDGET_BYTES } from "./jsBudget.ts";

const NEXT_DIR = fileURLToPath(new URL("../.next", import.meta.url));

if (!existsSync(NEXT_DIR)) {
  console.error("No .next directory; run `pnpm build` first.");
  process.exit(1);
}

const report = checkJsBudgets(NEXT_DIR);
const kb = (bytes: number) => (bytes / 1024).toFixed(1).padStart(5);

for (const { route, files, gzipBytes, budget } of report.routes) {
  const limit =
    budget === null
      ? "no budget"
      : budget.maxGzipBytes === null
        ? "reported only"
        : `≤ ${kb(budget.maxGzipBytes).trim()} KB`;
  console.log(`${kb(gzipBytes)} KB  ${String(files).padStart(2)} files  ${route}  (${limit})`);
}
const [largest] = report.lazy;
console.log(
  `\n${report.lazy.length} chunks load on demand; the largest is ${largest ? kb(largest.gzipBytes).trim() : "0.0"} KB (ceiling ${kb(LAZY_CHUNK_BUDGET_BYTES).trim()} KB).`
);

const problems = [
  ...report.overBudget.map(
    ({ route, gzipBytes, budget }) =>
      `${route}: ${kb(gzipBytes).trim()} KB, over the ${kb(budget?.maxGzipBytes ?? 0).trim()} KB ${budget?.label ?? ""} budget`
  ),
  ...report.unbudgeted.map(({ route }) => `${route}: no budget; add its route class to JS_BUDGETS`),
  ...report.lazyOverBudget.map(
    ({ href, gzipBytes }) => `${href}: ${kb(gzipBytes).trim()} KB loaded on demand`
  ),
];
if (problems.length > 0) {
  console.error(`\n${problems.length} JavaScript budget problem(s):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`${report.routes.length} routes measured; all within their JavaScript budgets.`);
