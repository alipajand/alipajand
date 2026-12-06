import snapshotJson from "data/qualitySnapshot.json";
import {
  QUALITY_RENDERING,
  QUALITY_SPEC_AREA_BY_FILE,
  QUALITY_SPEC_AREAS,
  QUALITY_STALE_AFTER_DAYS,
  type QualitySpecArea,
} from "data/quality";
import {
  parseQualitySnapshot,
  QUALITY_REPOSITORY_URL,
  type EndToEndInventory,
  type QualitySnapshot,
  type Ratio,
  type RouteMeasurement,
  type SeverityCounts,
  type SpecInventory,
  type WorkflowRun,
} from "utils/qualitySnapshot";

/** Parsed when the module loads, so an invalid snapshot fails the build. */
export const QUALITY_SNAPSHOT: QualitySnapshot = parseQualitySnapshot(snapshotJson);

const DAY_MS = 86_400_000;

export const formatKilobytes = (bytes: number): string => `${(bytes / 1024).toFixed(1)} KB`;

export const formatCount = (value: number): string => value.toLocaleString("en-US");

export const formatShare = ({ covered, total }: Ratio): string =>
  total === 0 ? "n/a" : `${((covered / total) * 100).toFixed(1)}%`;

export const formatMilliseconds = (ms: number): string =>
  ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms} ms`;

export const shortSha = (sha: string): string => sha.slice(0, 7);

export const commitUrl = (sha: string): string => `${QUALITY_REPOSITORY_URL}/commit/${sha}`;

export const snapshotAgeDays = (collectedAt: string, now: Date): number =>
  Math.max(0, Math.floor((now.getTime() - Date.parse(collectedAt)) / DAY_MS));

/** Null while the snapshot is recent; otherwise its age in days, for the notice. */
export const staleDays = (
  collectedAt: string,
  now: Date,
  limit = QUALITY_STALE_AFTER_DAYS
): number | null => {
  const age = snapshotAgeDays(collectedAt, now);
  return age > limit ? age : null;
};

export const renderingLabel = (routes: readonly RouteMeasurement[]): string => {
  const revalidated = routes.filter((route) => route.revalidateSeconds !== null);
  const intervals = new Set(revalidated.map((route) => route.revalidateSeconds));
  if (revalidated.length === 0) return QUALITY_RENDERING.static;
  if (revalidated.length === routes.length && intervals.size === 1) {
    return QUALITY_RENDERING.revalidated(revalidated[0].revalidateSeconds as number);
  }
  return QUALITY_RENDERING.mixed(routes.length - revalidated.length, revalidated.length);
};

export type BudgetStatus = "within" | "over" | "reported" | "none";

export interface RouteClassSummary {
  id: string;
  label: string;
  routes: number;
  rendering: string;
  largestJsBytes: number;
  jsBudgetBytes: number | null;
  largestCssBytes: number;
  cssBudgetBytes: number | null;
  status: BudgetStatus;
}

/** One row per budget class that has pages, in the order the budgets are declared. */
export const routeClassSummaries = (snapshot: QualitySnapshot): RouteClassSummary[] =>
  snapshot.budgets.classes.flatMap((budget) => {
    const routes = snapshot.routes.filter((route) => route.budgetId === budget.id);
    if (routes.length === 0) return [];
    const largestJsBytes = Math.max(...routes.map((route) => route.js.gzipBytes));
    const largestCssBytes = Math.max(...routes.map((route) => route.css.gzipBytes));
    const cssBudgetBytes = routes.every((route) => route.cssBudgeted)
      ? snapshot.budgets.cssGzipBytes
      : null;
    const jsOver = budget.jsGzipBytes !== null && largestJsBytes > budget.jsGzipBytes;
    const cssOver = cssBudgetBytes !== null && largestCssBytes > cssBudgetBytes;
    const status: BudgetStatus =
      jsOver || cssOver ? "over" : budget.jsGzipBytes === null ? "reported" : "within";
    return [
      {
        id: budget.id,
        label: budget.label,
        routes: routes.length,
        rendering: renderingLabel(routes),
        largestJsBytes,
        jsBudgetBytes: budget.jsGzipBytes,
        largestCssBytes,
        cssBudgetBytes,
        status,
      },
    ];
  });

export type CiState =
  | { kind: "unavailable" }
  | { kind: "none" }
  | { kind: "passed"; total: number }
  | { kind: "failed"; failed: number; total: number };

/** The newest finished run of each workflow decides that workflow's result. */
export const latestRuns = (runs: readonly WorkflowRun[]): WorkflowRun[] => {
  const newest = new Map<string, WorkflowRun>();
  for (const run of runs) {
    const known = newest.get(run.workflow);
    if (!known || Date.parse(run.completedAt) > Date.parse(known.completedAt)) {
      newest.set(run.workflow, run);
    }
  }
  return [...newest.values()].sort((a, b) => a.workflow.localeCompare(b.workflow));
};

export const ciState = (runs: readonly WorkflowRun[] | null): CiState => {
  if (runs === null) return { kind: "unavailable" };
  const latest = latestRuns(runs);
  if (latest.length === 0) return { kind: "none" };
  const failed = latest.filter((run) => run.conclusion !== "success").length;
  return failed === 0
    ? { kind: "passed", total: latest.length }
    : { kind: "failed", failed, total: latest.length };
};

export const runMinutes = (run: WorkflowRun): number =>
  Math.max(1, Math.round((Date.parse(run.completedAt) - Date.parse(run.startedAt)) / 60_000));

export const browserCounts = (
  e2e: EndToEndInventory
): { chromium: number; webkit: number; firefox: number } => {
  const webkit = e2e.specs.reduce((sum, spec) => sum + spec.webkit, 0);
  const firefox = e2e.specs.reduce((sum, spec) => sum + spec.firefox, 0);
  return { chromium: e2e.tests - webkit - firefox, webkit, firefox };
};

export const specArea = (file: string): QualitySpecArea =>
  QUALITY_SPEC_AREA_BY_FILE[file] ?? "features";

export interface SpecGroup {
  area: QualitySpecArea;
  label: string;
  specs: SpecInventory[];
  tests: number;
}

export const specsByArea = (e2e: EndToEndInventory): SpecGroup[] =>
  (Object.keys(QUALITY_SPEC_AREAS) as QualitySpecArea[]).flatMap((area) => {
    const specs = e2e.specs.filter((spec) => specArea(spec.file) === area);
    return specs.length === 0
      ? []
      : [
          {
            area,
            label: QUALITY_SPEC_AREAS[area],
            specs,
            tests: specs.reduce((sum, spec) => sum + spec.tests, 0),
          },
        ];
  });

export const advisoryTotal = (counts: SeverityCounts): number =>
  Object.values(counts).reduce((sum, value) => sum + value, 0);

/** "1 critical, 4 high, 5 moderate"; severities with no advisories are left out. */
export const advisorySummary = (counts: SeverityCounts, none: string): string => {
  const parts = Object.entries(counts)
    .filter(([, value]) => value > 0)
    .map(([severity, value]) => `${value} ${severity}`);
  return parts.length === 0 ? none : parts.join(", ");
};
