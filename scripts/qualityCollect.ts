/**
 * Turns raw tool output (Jest, Playwright, the Next.js build, workflow files, GitHub Actions,
 * pnpm audit) into the pieces of the quality snapshot. Pure functions, so each parser is tested
 * against fixtures; scripts/collect-quality.ts runs the tools and does the I/O.
 */
import { load } from "js-yaml";

import {
  RUN_CONCLUSIONS,
  SEVERITIES,
  type HistoryEntry,
  type QualitySnapshot,
  type Ratio,
  type RouteMeasurement,
  type RunConclusion,
  type SeverityCounts,
  type SpecInventory,
  type UnitTestResults,
  type Workflow,
  type WorkflowRun,
} from "../utils/qualitySnapshot.ts";
import type { RouteAssets } from "./routeAssets.ts";

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const asRecord = (value: unknown, what: string): JsonRecord => {
  if (!isRecord(value)) throw new Error(`${what}: expected an object`);
  return value;
};

const asNumber = (value: unknown, what: string): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${what}: expected a number`);
  }
  return value;
};

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** `jest --json` output, without coverage. */
export const summarizeJest = (report: unknown): Omit<UnitTestResults, "coverage"> => {
  const jest = asRecord(report, "Jest report");
  const field = (key: string) => asNumber(jest[key], `Jest report ${key}`);
  return {
    suites: field("numTotalTestSuites"),
    tests: field("numTotalTests"),
    passed: field("numPassedTests"),
    failed: field("numFailedTests"),
    skipped: field("numPendingTests") + field("numTodoTests"),
  };
};

/** Jest's json-summary coverage report: totals over every file in the coverage scope. */
export const summarizeCoverage = (summary: unknown): UnitTestResults["coverage"] => {
  const report = asRecord(summary, "coverage summary");
  const total = asRecord(report.total, "coverage summary total");
  const ratio = (key: string): Ratio => {
    const entry = asRecord(total[key], `coverage ${key}`);
    return {
      covered: asNumber(entry.covered, `coverage ${key}.covered`),
      total: asNumber(entry.total, `coverage ${key}.total`),
    };
  };
  return {
    files: Object.keys(report).filter((key) => key !== "total").length,
    lines: ratio("lines"),
    statements: ratio("statements"),
    functions: ratio("functions"),
    branches: ratio("branches"),
  };
};

const WEBKIT = /\bwebkit\b/i;
const FIREFOX = /\bfirefox\b/i;

/**
 * `playwright test --list --reporter=json`: tests per spec file. A test counts as WebKit or
 * Firefox when that browser is named in its title or a describe block's title, which is how the
 * suites that launch those browsers label them.
 */
export const inventoryPlaywright = (report: unknown): { tests: number; specs: SpecInventory[] } => {
  const root = asRecord(report, "Playwright report");
  const specs = new Map<string, SpecInventory>();

  const visit = (suite: JsonRecord, file: string, titles: string[]) => {
    for (const item of asArray(suite.specs)) {
      const spec = asRecord(item, "Playwright spec");
      const title = [...titles, String(spec.title ?? "")].join(" › ");
      const runs = asArray(spec.tests).length;
      const tags = asArray(spec.tags).map(String);
      const entry = specs.get(file) ?? { file, tests: 0, webkit: 0, firefox: 0, visual: 0 };
      entry.tests += runs;
      if (WEBKIT.test(title)) entry.webkit += runs;
      else if (FIREFOX.test(title)) entry.firefox += runs;
      if (tags.includes("visual")) entry.visual += runs;
      specs.set(file, entry);
    }
    for (const child of asArray(suite.suites)) {
      const nested = asRecord(child, "Playwright suite");
      visit(nested, file, [...titles, String(nested.title ?? "")]);
    }
  };

  for (const item of asArray(root.suites)) {
    const suite = asRecord(item, "Playwright suite");
    const file = String(suite.file ?? suite.title ?? "");
    visit(suite, file.split("/").at(-1) ?? file, []);
  }
  const list = [...specs.values()].sort((a, b) => a.file.localeCompare(b.file));
  return { tests: list.reduce((sum, spec) => sum + spec.tests, 0), specs: list };
};

export const countBaselines = (files: readonly string[]): { darwin: number; linux: number } => ({
  darwin: files.filter((file) => file.endsWith("-darwin.png")).length,
  linux: files.filter((file) => file.endsWith("-linux.png")).length,
});

/** Workflow expressions read badly on a page: a matrix value becomes "n", anything else its last word. */
export const readableExpression = (value: string): string =>
  value.replace(/\$\{\{\s*([^}]+?)\s*\}\}/g, (_, expression: string) =>
    expression.startsWith("matrix.") ? "n" : (expression.split(".").at(-1) ?? expression)
  );

const stepLabel = (step: JsonRecord): string | null => {
  if (typeof step.name === "string") return readableExpression(step.name);
  if (typeof step.uses === "string") return step.uses.split("@")[0];
  if (typeof step.run === "string") return step.run.split("\n")[0].trim();
  return null;
};

const matrixSize = (job: JsonRecord): number => {
  const matrix = isRecord(job.strategy) && isRecord(job.strategy.matrix) ? job.strategy.matrix : {};
  return Object.values(matrix).reduce<number>(
    (size, values) => (Array.isArray(values) ? size * values.length : size),
    1
  );
};

/** One GitHub Actions workflow file: what triggers it and which steps each job runs. */
export const parseWorkflowFile = (file: string, source: string): Workflow => {
  const workflow = asRecord(load(source), file);
  const on = workflow.on;
  const triggers =
    typeof on === "string"
      ? [on]
      : Array.isArray(on)
        ? on.map(String)
        : Object.keys(asRecord(on, `${file} on`));
  const jobs = Object.entries(asRecord(workflow.jobs, `${file} jobs`)).map(([id, value]) => {
    const job = asRecord(value, `${file} job ${id}`);
    return {
      id,
      name: readableExpression(typeof job.name === "string" ? job.name : id),
      manualOnly:
        typeof job.if === "string" && /event_name\s*==\s*'workflow_dispatch'/.test(job.if),
      parallel: matrixSize(job),
      timeoutMinutes: typeof job["timeout-minutes"] === "number" ? job["timeout-minutes"] : null,
      steps: asArray(job.steps)
        .map((step) => stepLabel(asRecord(step, `${file} step`)))
        .filter((label): label is string => label !== null),
    };
  });
  return { file, name: String(workflow.name ?? file), triggers, jobs };
};

/** The pnpm scripts a Husky hook runs, in order. */
export const hookCommands = (source: string): string[] =>
  source
    .split("\n")
    .map((line) => /^\s*pnpm\s+(?:run\s+)?([\w:-]+)/.exec(line)?.[1])
    .filter((script): script is string => script !== undefined)
    .map((script) => `pnpm ${script}`);

const conclusion = (value: unknown): RunConclusion | null =>
  typeof value === "string" && (RUN_CONCLUSIONS as readonly string[]).includes(value)
    ? (value as RunConclusion)
    : null;

/**
 * GitHub's `/actions/runs?head_sha=` and `/actions/runs/{id}/jobs` responses, reduced to
 * finished runs triggered by a pull request or a push. Manual and in-progress runs are left out.
 */
export const summarizeRuns = (
  runs: unknown,
  jobsByRun: ReadonlyMap<number, unknown>
): WorkflowRun[] =>
  asArray(asRecord(runs, "workflow runs").workflow_runs)
    .map((item) => asRecord(item, "workflow run"))
    .filter(
      (run) =>
        run.status === "completed" &&
        (run.event === "pull_request" || run.event === "push") &&
        conclusion(run.conclusion) !== null
    )
    .map((run) => ({
      workflow: String(run.name),
      event: String(run.event),
      conclusion: conclusion(run.conclusion) as RunConclusion,
      url: String(run.html_url),
      startedAt: String(run.run_started_at ?? run.created_at),
      completedAt: String(run.updated_at),
      jobs: asArray(asRecord(jobsByRun.get(Number(run.id)) ?? {}, "jobs").jobs)
        .map((job) => asRecord(job, "job"))
        .filter((job) => conclusion(job.conclusion) !== null)
        .map((job) => ({
          name: String(job.name),
          conclusion: conclusion(job.conclusion) as RunConclusion,
        })),
    }))
    .sort((a, b) => a.workflow.localeCompare(b.workflow));

/** `pnpm audit --json`: advisory counts by severity. */
export const auditSeverities = (report: unknown): SeverityCounts => {
  const metadata = asRecord(asRecord(report, "audit report").metadata, "audit metadata");
  const counts = asRecord(metadata.vulnerabilities, "audit vulnerabilities");
  return Object.fromEntries(
    SEVERITIES.map((severity) => [severity, asNumber(counts[severity] ?? 0, severity)])
  ) as SeverityCounts;
};

interface PrerenderRoute {
  initialRevalidateSeconds?: number | false;
  srcRoute?: string | null;
}

/** Joins the per-page asset sizes with how Next.js prerendered each page. */
export const measureRoutes = (
  assets: readonly RouteAssets[],
  prerender: unknown,
  budgetIdFor: (route: string) => string | null,
  cssBudgeted: (route: string) => boolean
): RouteMeasurement[] => {
  const routes = asRecord(asRecord(prerender, "prerender manifest").routes, "prerender routes");
  return assets.map((entry) => {
    const page = routes[entry.route] as PrerenderRoute | undefined;
    if (!page) throw new Error(`${entry.route} is not in the prerender manifest`);
    const budgetId = budgetIdFor(entry.route);
    if (budgetId === null) throw new Error(`${entry.route} has no JavaScript budget class`);
    const revalidate =
      typeof page.initialRevalidateSeconds === "number" ? page.initialRevalidateSeconds : null;
    return {
      path: entry.route,
      source: page.srcRoute ?? entry.route,
      rendering: revalidate === null ? "static" : "revalidated",
      revalidateSeconds: revalidate,
      budgetId,
      cssBudgeted: cssBudgeted(entry.route),
      htmlBytes: entry.htmlBytes,
      js: entry.js,
      css: entry.css,
    };
  });
};

const HISTORY_LIMIT = 60;

/** Appends this collection, replacing an earlier one for the same commit. */
export const mergeHistory = (
  previous: readonly HistoryEntry[],
  snapshot: Pick<QualitySnapshot, "commit" | "collectedAt" | "unit" | "e2e" | "routes">
): HistoryEntry[] => {
  const home = snapshot.routes.find((route) => route.path === "/");
  if (!home) throw new Error("The home page was not measured");
  const entry: HistoryEntry = {
    sha: snapshot.commit.sha,
    collectedAt: snapshot.collectedAt,
    unitTests: snapshot.unit.tests,
    e2eTests: snapshot.e2e.tests,
    lineCoverage: snapshot.unit.coverage.lines,
    homeJsGzipBytes: home.js.gzipBytes,
  };
  return [...previous.filter((item) => item.sha !== entry.sha), entry].slice(-HISTORY_LIMIT);
};

/** True when the first statement, after whitespace and comments, is the "use client" directive. */
export const isClientModule = (source: string): boolean => {
  let index = 0;
  while (index < source.length) {
    if (/\s/.test(source[index])) {
      index += 1;
    } else if (source.startsWith("//", index)) {
      const end = source.indexOf("\n", index);
      if (end === -1) return false;
      index = end + 1;
    } else if (source.startsWith("/*", index)) {
      const end = source.indexOf("*/", index + 2);
      if (end === -1) return false;
      index = end + 2;
    } else {
      break;
    }
  }
  return source.startsWith('"use client"', index) || source.startsWith("'use client'", index);
};
