import { type ChunkSize, lazyChunks, measureRouteAssets } from "./routeAssets.ts";

const KB = 1024;

/** Content routes may grow 10 KB over their gzipped size when the redesign started. */
const grown = (baselineKB: number): number => Math.round((baselineKB + 10) * KB);

export interface JsBudget {
  id: string;
  label: string;
  matches: (route: string) => boolean;
  /** null: measured and reported, never failed (framework pages). */
  maxGzipBytes: number | null;
}

const exactly =
  (path: string) =>
  (route: string): boolean =>
    route === path;

const pattern =
  (expression: RegExp) =>
  (route: string): boolean =>
    expression.test(route);

/** First match wins, so specific routes come before the patterns that would also match them. */
export const JS_BUDGETS: readonly JsBudget[] = [
  { id: "home", label: "Home", matches: exactly("/"), maxGzipBytes: 208 * KB },
  {
    id: "portfolio",
    label: "Portfolio index",
    matches: exactly("/portfolio"),
    maxGzipBytes: grown(185.1),
  },
  {
    id: "ci-kit",
    label: "ci-kit case study",
    matches: exactly("/portfolio/ci-kit"),
    maxGzipBytes: 205 * KB,
  },
  {
    id: "case-study",
    label: "Case studies",
    matches: pattern(/^\/portfolio\/[^/]+$/),
    maxGzipBytes: grown(191.2),
  },
  {
    id: "presentation",
    label: "Case-study presentations",
    matches: pattern(/^\/portfolio\/[^/]+\/presentation$/),
    maxGzipBytes: grown(191.2),
  },
  {
    id: "open-source",
    label: "Open source",
    matches: exactly("/open-source"),
    maxGzipBytes: grown(185.5),
  },
  {
    id: "writing",
    label: "Writing index",
    matches: exactly("/writing"),
    maxGzipBytes: grown(183.9),
  },
  {
    id: "article",
    label: "Articles",
    matches: pattern(/^\/writing\/[^/]+$/),
    maxGzipBytes: grown(184.2),
  },
  { id: "now", label: "Now", matches: exactly("/now"), maxGzipBytes: grown(182.4) },
  {
    id: "engineering-principles",
    label: "Engineering principles",
    matches: exactly("/engineering-principles"),
    maxGzipBytes: grown(182.6),
  },
  { id: "resume", label: "Resume", matches: exactly("/resume"), maxGzipBytes: 190 * KB },
  {
    id: "resume-fr",
    label: "Resume in French",
    matches: exactly("/resume/fr"),
    maxGzipBytes: 190 * KB,
  },
  {
    id: "engineering-quality",
    label: "Engineering quality",
    matches: exactly("/engineering/quality"),
    maxGzipBytes: 190 * KB,
  },
  {
    id: "playground",
    label: "Playground and labs",
    matches: pattern(/^\/playground(?:\/[^/]+)?$/),
    maxGzipBytes: 230 * KB,
  },
  { id: "not-found", label: "Not found", matches: exactly("/_not-found"), maxGzipBytes: null },
  {
    id: "global-error",
    label: "Error boundary",
    matches: exactly("/_global-error"),
    maxGzipBytes: null,
  },
];

/** Code loaded on demand (lab experiments, the ci-kit simulator, workers) stays under this per chunk. */
export const LAZY_CHUNK_BUDGET_BYTES = 80 * KB;

export const budgetFor = (route: string): JsBudget | undefined =>
  JS_BUDGETS.find((budget) => budget.matches(route));

export interface RouteJs {
  route: string;
  files: number;
  gzipBytes: number;
  budget: JsBudget | null;
}

export const measureRouteJs = (nextDir: string): RouteJs[] =>
  measureRouteAssets(nextDir).map(({ route, js }) => ({
    route,
    files: js.files,
    gzipBytes: js.gzipBytes,
    budget: budgetFor(route) ?? null,
  }));

export interface JsBudgetReport {
  routes: RouteJs[];
  lazy: ChunkSize[];
  overBudget: RouteJs[];
  unbudgeted: RouteJs[];
  lazyOverBudget: ChunkSize[];
}

export const checkJsBudgets = (nextDir: string): JsBudgetReport => {
  const routes = measureRouteJs(nextDir);
  const lazy = lazyChunks(nextDir);
  return {
    routes,
    lazy,
    overBudget: routes.filter(
      ({ budget, gzipBytes }) => budget?.maxGzipBytes != null && gzipBytes > budget.maxGzipBytes
    ),
    unbudgeted: routes.filter(({ budget }) => budget === null),
    lazyOverBudget: lazy.filter(({ gzipBytes }) => gzipBytes > LAZY_CHUNK_BUDGET_BYTES),
  };
};
