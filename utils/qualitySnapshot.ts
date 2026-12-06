/**
 * The committed quality snapshot behind /engineering/quality (data/qualitySnapshot.json): its
 * shape and the guards that check it. `pnpm data:quality` validates with these before it writes,
 * and the page validates the committed file when it is built, so a malformed snapshot, or one
 * that leaks a local path or a token, fails the build instead of reaching the site.
 *
 * Relative imports only: Node runs the collector directly with type stripping.
 */
import { isIsoTimestamp, isRecord, SnapshotValidationError } from "./contributionSnapshot.ts";

export const QUALITY_SCHEMA_VERSION = 1;

export const QUALITY_REPOSITORY_URL = "https://github.com/alipajand/alipajand";

export interface Ratio {
  covered: number;
  total: number;
}

export interface UnitTestResults {
  suites: number;
  tests: number;
  passed: number;
  failed: number;
  skipped: number;
  coverage: {
    files: number;
    lines: Ratio;
    statements: Ratio;
    functions: Ratio;
    branches: Ratio;
  };
}

export interface SpecInventory {
  file: string;
  tests: number;
  /** Tests that launch WebKit or Firefox themselves; the rest run in Chromium. */
  webkit: number;
  firefox: number;
  visual: number;
}

export interface EndToEndInventory {
  tests: number;
  specs: SpecInventory[];
  baselines: { darwin: number; linux: number };
  axe: { tags: string[]; disabledRules: number; knownFindings: number };
}

export interface VitalsLimits {
  lcpMs: number;
  cls: number;
  longTaskMs: number;
}

export interface VitalsResult {
  route: string;
  viewport: number;
  lcpMs: number;
  cls: number;
  longestTaskMs: number;
}

export interface LabVitals {
  limits: VitalsLimits;
  results: VitalsResult[];
}

export const RENDERING_MODES = ["static", "revalidated"] as const;
export type RenderingMode = (typeof RENDERING_MODES)[number];

export interface AssetSize {
  files: number;
  gzipBytes: number;
}

export interface RouteMeasurement {
  path: string;
  /** The app route that renders it, such as /portfolio/[slug]. */
  source: string;
  rendering: RenderingMode;
  revalidateSeconds: number | null;
  budgetId: string;
  cssBudgeted: boolean;
  htmlBytes: number;
  js: AssetSize;
  css: AssetSize;
}

export interface BudgetClass {
  id: string;
  label: string;
  /** null: measured and reported, never failed. */
  jsGzipBytes: number | null;
}

export interface Budgets {
  classes: BudgetClass[];
  cssGzipBytes: number;
  lazyChunkGzipBytes: number;
}

export interface LazyChunks {
  count: number;
  totalGzipBytes: number;
  largestGzipBytes: number;
}

export interface WorkflowJob {
  id: string;
  name: string;
  /** Runs only when started by hand, such as re-rendering visual baselines. */
  manualOnly: boolean;
  parallel: number;
  timeoutMinutes: number | null;
  steps: string[];
}

export interface Workflow {
  file: string;
  name: string;
  triggers: string[];
  jobs: WorkflowJob[];
}

export const RUN_CONCLUSIONS = [
  "success",
  "failure",
  "cancelled",
  "skipped",
  "neutral",
  "timed_out",
  "action_required",
  "startup_failure",
  "stale",
] as const;
export type RunConclusion = (typeof RUN_CONCLUSIONS)[number];

export interface WorkflowRun {
  workflow: string;
  event: string;
  conclusion: RunConclusion;
  url: string;
  startedAt: string;
  completedAt: string;
  jobs: { name: string; conclusion: RunConclusion }[];
}

export interface Verification {
  workflows: Workflow[];
  hooks: { preCommit: string[]; prePush: string[] };
  /** null when GitHub could not be asked; [] when no run had finished for the commit. */
  runs: WorkflowRun[] | null;
}

export interface Architecture {
  pageRoutes: number;
  handlers: string[];
  modules: number;
  clientModules: number;
  sharedComponents: number;
  strictTypeScript: boolean;
}

export const SEVERITIES = ["critical", "high", "moderate", "low", "info"] as const;
export type Severity = (typeof SEVERITIES)[number];
export type SeverityCounts = Record<Severity, number>;

export interface Dependencies {
  runtime: number;
  development: number;
  installed: number;
  audit: { production: SeverityCounts; all: SeverityCounts } | null;
}

export interface HistoryEntry {
  sha: string;
  collectedAt: string;
  unitTests: number;
  e2eTests: number;
  lineCoverage: Ratio;
  homeJsGzipBytes: number;
}

export const TOOLCHAIN_KEYS = [
  "node",
  "next",
  "react",
  "typescript",
  "jest",
  "playwright",
] as const;
export type Toolchain = Record<(typeof TOOLCHAIN_KEYS)[number], string>;

export interface QualitySnapshot {
  schemaVersion: typeof QUALITY_SCHEMA_VERSION;
  collectedAt: string;
  commit: { sha: string; committedAt: string };
  toolchain: Toolchain;
  machine: { platform: string; arch: string; cpus: number };
  unit: UnitTestResults;
  e2e: EndToEndInventory;
  vitals: LabVitals | null;
  routes: RouteMeasurement[];
  budgets: Budgets;
  lazyChunks: LazyChunks;
  architecture: Architecture;
  verification: Verification;
  dependencies: Dependencies;
  history: HistoryEntry[];
}

type JsonRecord = Record<string, unknown>;

const SHA = /^[0-9a-f]{40}$/;
const VERSION = /^v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/;
const ROUTE = /^\/[A-Za-z0-9\-_/[\].]*$/;
const SPEC_FILE = /^[A-Za-z0-9\-_.]+\.e2e\.ts$/;
const WORKFLOW_FILE = /^[A-Za-z0-9\-_.]+\.ya?ml$/;
const RUN_URL_PREFIX = `${QUALITY_REPOSITORY_URL}/actions/runs/`;

/** Text that must never be published: local paths, home directories and credentials. */
const UNSAFE_TEXT: readonly [RegExp, string][] = [
  [/(?:^|[\s"'`(=:])\/(?:Users|home|private|tmp|var|root|opt|Volumes)\//, "a local file path"],
  [/[A-Za-z]:\\/, "a Windows file path"],
  [/~\//, "a home-relative path"],
  [/\b(?:ghp|gho|ghs|ghu|github_pat)_[A-Za-z0-9_]{10,}/, "a GitHub token"],
  [/\b(?:npm|sk|pk|re)_[A-Za-z0-9]{16,}/, "an API key"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, "an email address"],
];

const fail = (path: string, message: string): never => {
  throw new SnapshotValidationError(path, message);
};

const record = (value: unknown, path: string): JsonRecord =>
  isRecord(value) ? value : fail(path, "expected an object");

const list = (value: unknown, path: string): unknown[] =>
  Array.isArray(value) ? value : fail(path, "expected an array");

const text = (source: JsonRecord, key: string, path: string, pattern?: RegExp): string => {
  const value = source[key];
  if (typeof value !== "string" || value.trim() === "") {
    return fail(`${path}.${key}`, "expected a non-empty string");
  }
  if (pattern && !pattern.test(value)) fail(`${path}.${key}`, `"${value}" has the wrong format`);
  return value;
};

const count = (source: JsonRecord, key: string, path: string): number => {
  const value = source[key];
  return typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : fail(`${path}.${key}`, "expected a whole number of at least 0");
};

const measure = (source: JsonRecord, key: string, path: string): number => {
  const value = source[key];
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : fail(`${path}.${key}`, "expected a finite number of at least 0");
};

const flag = (source: JsonRecord, key: string, path: string): boolean => {
  const value = source[key];
  return typeof value === "boolean" ? value : fail(`${path}.${key}`, "expected a boolean");
};

const timestamp = (source: JsonRecord, key: string, path: string): string => {
  const value = source[key];
  return isIsoTimestamp(value)
    ? value
    : fail(`${path}.${key}`, "expected an ISO 8601 UTC timestamp");
};

const oneOf = <T extends string>(
  values: readonly T[],
  source: JsonRecord,
  key: string,
  path: string
): T => {
  const value = source[key];
  return typeof value === "string" && (values as readonly string[]).includes(value)
    ? (value as T)
    : fail(`${path}.${key}`, `expected one of ${values.join(", ")}`);
};

const texts = (source: JsonRecord, key: string, path: string): string[] =>
  list(source[key], `${path}.${key}`).map((value, index) =>
    typeof value === "string" && value.trim() !== ""
      ? value
      : fail(`${path}.${key}[${index}]`, "expected a non-empty string")
  );

const unique = <T>(items: readonly T[], keyOf: (item: T) => string, path: string): void => {
  const seen = new Set<string>();
  items.forEach((item, index) => {
    const key = keyOf(item);
    if (seen.has(key)) fail(`${path}[${index}]`, `duplicate ${key}`);
    seen.add(key);
  });
};

const ratio = (source: JsonRecord, key: string, path: string): Ratio => {
  const value = record(source[key], `${path}.${key}`);
  const covered = count(value, "covered", `${path}.${key}`);
  const total = count(value, "total", `${path}.${key}`);
  if (covered > total) fail(`${path}.${key}`, "covered cannot exceed total");
  return { covered, total };
};

const severities = (source: JsonRecord, key: string, path: string): SeverityCounts => {
  const value = record(source[key], `${path}.${key}`);
  return Object.fromEntries(
    SEVERITIES.map((severity) => [severity, count(value, severity, `${path}.${key}`)])
  ) as SeverityCounts;
};

const assetSize = (source: JsonRecord, key: string, path: string): AssetSize => {
  const value = record(source[key], `${path}.${key}`);
  return {
    files: count(value, "files", `${path}.${key}`),
    gzipBytes: count(value, "gzipBytes", `${path}.${key}`),
  };
};

/** Walks every string in the value and refuses anything that looks private. */
export const assertPublishable = (value: unknown, path = "snapshot"): void => {
  if (typeof value === "string") {
    const hit = UNSAFE_TEXT.find(([pattern]) => pattern.test(value));
    if (hit) fail(path, `looks like ${hit[1]}`);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertPublishable(item, `${path}[${index}]`));
    return;
  }
  if (isRecord(value)) {
    Object.entries(value).forEach(([key, item]) => {
      assertPublishable(key, `${path}.${key}`);
      assertPublishable(item, `${path}.${key}`);
    });
  }
};

const parseUnit = (value: unknown, path: string): UnitTestResults => {
  const unit = record(value, path);
  const tests = count(unit, "tests", path);
  const passed = count(unit, "passed", path);
  const failed = count(unit, "failed", path);
  const skipped = count(unit, "skipped", path);
  if (passed + failed + skipped !== tests) {
    fail(path, "passed, failed and skipped must add up to tests");
  }
  const coverage = record(unit.coverage, `${path}.coverage`);
  return {
    suites: count(unit, "suites", path),
    tests,
    passed,
    failed,
    skipped,
    coverage: {
      files: count(coverage, "files", `${path}.coverage`),
      lines: ratio(coverage, "lines", `${path}.coverage`),
      statements: ratio(coverage, "statements", `${path}.coverage`),
      functions: ratio(coverage, "functions", `${path}.coverage`),
      branches: ratio(coverage, "branches", `${path}.coverage`),
    },
  };
};

const parseEndToEnd = (value: unknown, path: string): EndToEndInventory => {
  const e2e = record(value, path);
  const specs = list(e2e.specs, `${path}.specs`).map((item, index): SpecInventory => {
    const at = `${path}.specs[${index}]`;
    const spec = record(item, at);
    const parsed = {
      file: text(spec, "file", at, SPEC_FILE),
      tests: count(spec, "tests", at),
      webkit: count(spec, "webkit", at),
      firefox: count(spec, "firefox", at),
      visual: count(spec, "visual", at),
    };
    if (parsed.webkit + parsed.firefox > parsed.tests || parsed.visual > parsed.tests) {
      fail(at, "a subset cannot be larger than the spec");
    }
    return parsed;
  });
  unique(specs, (spec) => spec.file, `${path}.specs`);
  const tests = count(e2e, "tests", path);
  if (specs.reduce((sum, spec) => sum + spec.tests, 0) !== tests) {
    fail(`${path}.tests`, "must equal the sum of the specs");
  }
  const baselines = record(e2e.baselines, `${path}.baselines`);
  const axe = record(e2e.axe, `${path}.axe`);
  return {
    tests,
    specs,
    baselines: {
      darwin: count(baselines, "darwin", `${path}.baselines`),
      linux: count(baselines, "linux", `${path}.baselines`),
    },
    axe: {
      tags: texts(axe, "tags", `${path}.axe`),
      disabledRules: count(axe, "disabledRules", `${path}.axe`),
      knownFindings: count(axe, "knownFindings", `${path}.axe`),
    },
  };
};

const parseVitals = (value: unknown, path: string): LabVitals | null => {
  if (value === null) return null;
  const vitals = record(value, path);
  const limits = record(vitals.limits, `${path}.limits`);
  const results = list(vitals.results, `${path}.results`).map((item, index): VitalsResult => {
    const at = `${path}.results[${index}]`;
    const result = record(item, at);
    return {
      route: text(result, "route", at, ROUTE),
      viewport: count(result, "viewport", at),
      lcpMs: count(result, "lcpMs", at),
      cls: measure(result, "cls", at),
      longestTaskMs: count(result, "longestTaskMs", at),
    };
  });
  if (results.length === 0) fail(`${path}.results`, "record null instead of an empty run");
  unique(results, (result) => `${result.route}@${result.viewport}`, `${path}.results`);
  return {
    limits: {
      lcpMs: count(limits, "lcpMs", `${path}.limits`),
      cls: measure(limits, "cls", `${path}.limits`),
      longTaskMs: count(limits, "longTaskMs", `${path}.limits`),
    },
    results,
  };
};

const parseBudgets = (value: unknown, path: string): Budgets => {
  const budgets = record(value, path);
  const classes = list(budgets.classes, `${path}.classes`).map((item, index): BudgetClass => {
    const at = `${path}.classes[${index}]`;
    const entry = record(item, at);
    return {
      id: text(entry, "id", at, /^[a-z0-9-]+$/),
      label: text(entry, "label", at),
      jsGzipBytes: entry.jsGzipBytes === null ? null : count(entry, "jsGzipBytes", at),
    };
  });
  unique(classes, (entry) => entry.id, `${path}.classes`);
  return {
    classes,
    cssGzipBytes: count(budgets, "cssGzipBytes", path),
    lazyChunkGzipBytes: count(budgets, "lazyChunkGzipBytes", path),
  };
};

const parseRoutes = (value: unknown, path: string, budgets: Budgets): RouteMeasurement[] => {
  const ids = new Set(budgets.classes.map((entry) => entry.id));
  const routes = list(value, path).map((item, index): RouteMeasurement => {
    const at = `${path}[${index}]`;
    const route = record(item, at);
    const rendering = oneOf(RENDERING_MODES, route, "rendering", at);
    const revalidateSeconds =
      route.revalidateSeconds === null ? null : count(route, "revalidateSeconds", at);
    if ((rendering === "revalidated") !== (revalidateSeconds !== null)) {
      fail(`${at}.revalidateSeconds`, "only revalidated routes have an interval");
    }
    const budgetId = text(route, "budgetId", at);
    if (!ids.has(budgetId)) fail(`${at}.budgetId`, `${budgetId} is not a budget class`);
    return {
      path: text(route, "path", at, ROUTE),
      source: text(route, "source", at, ROUTE),
      rendering,
      revalidateSeconds,
      budgetId,
      cssBudgeted: flag(route, "cssBudgeted", at),
      htmlBytes: count(route, "htmlBytes", at),
      js: assetSize(route, "js", at),
      css: assetSize(route, "css", at),
    };
  });
  if (routes.length === 0) fail(path, "expected at least one route");
  unique(routes, (route) => route.path, path);
  return routes;
};

const parseWorkflow = (value: unknown, path: string): Workflow => {
  const workflow = record(value, path);
  const jobs = list(workflow.jobs, `${path}.jobs`).map((item, index): WorkflowJob => {
    const at = `${path}.jobs[${index}]`;
    const job = record(item, at);
    const parallel = count(job, "parallel", at);
    if (parallel < 1) fail(`${at}.parallel`, "expected at least 1");
    return {
      id: text(job, "id", at),
      name: text(job, "name", at),
      manualOnly: flag(job, "manualOnly", at),
      parallel,
      timeoutMinutes: job.timeoutMinutes === null ? null : count(job, "timeoutMinutes", at),
      steps: texts(job, "steps", at),
    };
  });
  return {
    file: text(workflow, "file", path, WORKFLOW_FILE),
    name: text(workflow, "name", path),
    triggers: texts(workflow, "triggers", path),
    jobs,
  };
};

const runUrl = (source: JsonRecord, path: string): string => {
  const url = text(source, "url", path);
  const id = url.startsWith(RUN_URL_PREFIX) ? url.slice(RUN_URL_PREFIX.length) : "";
  return /^\d+$/.test(id) ? url : fail(`${path}.url`, `expected a run under ${RUN_URL_PREFIX}`);
};

const parseRun = (value: unknown, path: string): WorkflowRun => {
  const run = record(value, path);
  const startedAt = timestamp(run, "startedAt", path);
  const completedAt = timestamp(run, "completedAt", path);
  if (Date.parse(completedAt) < Date.parse(startedAt)) {
    fail(`${path}.completedAt`, "a run cannot finish before it starts");
  }
  return {
    workflow: text(run, "workflow", path),
    event: text(run, "event", path),
    conclusion: oneOf(RUN_CONCLUSIONS, run, "conclusion", path),
    url: runUrl(run, path),
    startedAt,
    completedAt,
    jobs: list(run.jobs, `${path}.jobs`).map((item, index) => {
      const at = `${path}.jobs[${index}]`;
      const job = record(item, at);
      return {
        name: text(job, "name", at),
        conclusion: oneOf(RUN_CONCLUSIONS, job, "conclusion", at),
      };
    }),
  };
};

const parseVerification = (value: unknown, path: string): Verification => {
  const verification = record(value, path);
  const hooks = record(verification.hooks, `${path}.hooks`);
  const workflows = list(verification.workflows, `${path}.workflows`).map((item, index) =>
    parseWorkflow(item, `${path}.workflows[${index}]`)
  );
  unique(workflows, (workflow) => workflow.file, `${path}.workflows`);
  return {
    workflows,
    hooks: {
      preCommit: texts(hooks, "preCommit", `${path}.hooks`),
      prePush: texts(hooks, "prePush", `${path}.hooks`),
    },
    runs:
      verification.runs === null
        ? null
        : list(verification.runs, `${path}.runs`).map((item, index) =>
            parseRun(item, `${path}.runs[${index}]`)
          ),
  };
};

const parseArchitecture = (value: unknown, path: string): Architecture => {
  const architecture = record(value, path);
  const modules = count(architecture, "modules", path);
  const clientModules = count(architecture, "clientModules", path);
  if (clientModules > modules) fail(`${path}.clientModules`, "cannot exceed modules");
  return {
    pageRoutes: count(architecture, "pageRoutes", path),
    handlers: texts(architecture, "handlers", path).map((handler, index) =>
      ROUTE.test(handler) ? handler : fail(`${path}.handlers[${index}]`, "expected a route path")
    ),
    modules,
    clientModules,
    sharedComponents: count(architecture, "sharedComponents", path),
    strictTypeScript: flag(architecture, "strictTypeScript", path),
  };
};

const parseDependencies = (value: unknown, path: string): Dependencies => {
  const dependencies = record(value, path);
  const audit = dependencies.audit === null ? null : record(dependencies.audit, `${path}.audit`);
  return {
    runtime: count(dependencies, "runtime", path),
    development: count(dependencies, "development", path),
    installed: count(dependencies, "installed", path),
    audit:
      audit === null
        ? null
        : {
            production: severities(audit, "production", `${path}.audit`),
            all: severities(audit, "all", `${path}.audit`),
          },
  };
};

const parseHistory = (value: unknown, path: string): HistoryEntry[] => {
  const history = list(value, path).map((item, index): HistoryEntry => {
    const at = `${path}[${index}]`;
    const entry = record(item, at);
    return {
      sha: text(entry, "sha", at, SHA),
      collectedAt: timestamp(entry, "collectedAt", at),
      unitTests: count(entry, "unitTests", at),
      e2eTests: count(entry, "e2eTests", at),
      lineCoverage: ratio(entry, "lineCoverage", at),
      homeJsGzipBytes: count(entry, "homeJsGzipBytes", at),
    };
  });
  unique(history, (entry) => entry.sha, path);
  history.forEach((entry, index) => {
    if (index > 0 && Date.parse(entry.collectedAt) <= Date.parse(history[index - 1].collectedAt)) {
      fail(`${path}[${index}].collectedAt`, "history must be in collection order");
    }
  });
  return history;
};

/**
 * Check an unknown value against the snapshot schema and return a clean copy (unknown keys are
 * dropped). Throws SnapshotValidationError on the first problem: a missing or malformed field,
 * counts that do not add up, a route without a budget class, a run outside this repository, a
 * history that does not end with this collection, or text that looks private.
 */
export const parseQualitySnapshot = (value: unknown): QualitySnapshot => {
  assertPublishable(value);
  const snapshot = record(value, "snapshot");
  if (snapshot.schemaVersion !== QUALITY_SCHEMA_VERSION) {
    fail("snapshot.schemaVersion", `expected ${QUALITY_SCHEMA_VERSION}`);
  }
  const collectedAt = timestamp(snapshot, "collectedAt", "snapshot");
  const commit = record(snapshot.commit, "snapshot.commit");
  const sha = text(commit, "sha", "snapshot.commit", SHA);
  const committedAt = timestamp(commit, "committedAt", "snapshot.commit");
  if (Date.parse(committedAt) > Date.parse(collectedAt)) {
    fail("snapshot.commit.committedAt", "the commit cannot be newer than the collection");
  }
  const toolchain = record(snapshot.toolchain, "snapshot.toolchain");
  const machine = record(snapshot.machine, "snapshot.machine");
  const unit = parseUnit(snapshot.unit, "snapshot.unit");
  const budgets = parseBudgets(snapshot.budgets, "snapshot.budgets");
  const routes = parseRoutes(snapshot.routes, "snapshot.routes", budgets);
  const lazy = record(snapshot.lazyChunks, "snapshot.lazyChunks");
  const history = parseHistory(snapshot.history, "snapshot.history");
  const latest = history.at(-1);
  if (!latest || latest.sha !== sha || latest.collectedAt !== collectedAt) {
    fail("snapshot.history", "the last entry must be this collection");
  }

  return {
    schemaVersion: QUALITY_SCHEMA_VERSION,
    collectedAt,
    commit: { sha, committedAt },
    toolchain: Object.fromEntries(
      TOOLCHAIN_KEYS.map((key) => [key, text(toolchain, key, "snapshot.toolchain", VERSION)])
    ) as Toolchain,
    machine: {
      platform: text(machine, "platform", "snapshot.machine", /^[a-z0-9]+$/),
      arch: text(machine, "arch", "snapshot.machine", /^[a-z0-9_]+$/),
      cpus: count(machine, "cpus", "snapshot.machine"),
    },
    unit,
    e2e: parseEndToEnd(snapshot.e2e, "snapshot.e2e"),
    vitals: parseVitals(snapshot.vitals, "snapshot.vitals"),
    routes,
    budgets,
    lazyChunks: {
      count: count(lazy, "count", "snapshot.lazyChunks"),
      totalGzipBytes: count(lazy, "totalGzipBytes", "snapshot.lazyChunks"),
      largestGzipBytes: count(lazy, "largestGzipBytes", "snapshot.lazyChunks"),
    },
    architecture: parseArchitecture(snapshot.architecture, "snapshot.architecture"),
    verification: parseVerification(snapshot.verification, "snapshot.verification"),
    dependencies: parseDependencies(snapshot.dependencies, "snapshot.dependencies"),
    history,
  };
};
