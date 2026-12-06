/** @jest-environment node */

import committed from "data/qualitySnapshot.json";
import {
  assertPublishable,
  parseQualitySnapshot,
  type QualitySnapshot,
} from "utils/qualitySnapshot";
const SHA = "0123456789abcdef0123456789abcdef01234567";

const fixture = (): QualitySnapshot => ({
  schemaVersion: 1,
  collectedAt: "2026-12-06T12:00:00.000Z",
  commit: { sha: SHA, committedAt: "2026-12-06T11:30:00.000Z" },
  toolchain: {
    node: "v24.22.1",
    next: "16.4.6",
    react: "19.3.1",
    typescript: "6.0.3",
    jest: "30.5.2",
    playwright: "1.65.1",
  },
  machine: { platform: "darwin", arch: "arm64", cpus: 10 },
  unit: {
    suites: 3,
    tests: 10,
    passed: 9,
    failed: 0,
    skipped: 1,
    coverage: {
      files: 4,
      lines: { covered: 90, total: 100 },
      statements: { covered: 90, total: 100 },
      functions: { covered: 8, total: 10 },
      branches: { covered: 18, total: 20 },
    },
  },
  e2e: {
    tests: 12,
    specs: [
      { file: "a11y.e2e.ts", tests: 8, webkit: 4, firefox: 0, visual: 0 },
      { file: "visual.e2e.ts", tests: 4, webkit: 0, firefox: 1, visual: 2 },
    ],
    baselines: { darwin: 2, linux: 2 },
    axe: { tags: ["wcag2a", "wcag2aa"], disabledRules: 0, knownFindings: 0 },
  },
  vitals: {
    limits: { lcpMs: 2500, cls: 0.1, longTaskMs: 250 },
    results: [
      { route: "/", viewport: 390, lcpMs: 120, cls: 0, longestTaskMs: 0 },
      { route: "/", viewport: 1440, lcpMs: 90, cls: 0.002, longestTaskMs: 61 },
    ],
  },
  routes: [
    {
      path: "/",
      source: "/",
      rendering: "revalidated",
      revalidateSeconds: 3600,
      budgetId: "home",
      cssBudgeted: true,
      htmlBytes: 140_000,
      js: { files: 11, gzipBytes: 206_000 },
      css: { files: 12, gzipBytes: 21_000 },
    },
    {
      path: "/playground",
      source: "/playground",
      rendering: "static",
      revalidateSeconds: null,
      budgetId: "playground",
      cssBudgeted: false,
      htmlBytes: 50_000,
      js: { files: 9, gzipBytes: 185_000 },
      css: { files: 8, gzipBytes: 12_000 },
    },
    {
      path: "/_not-found",
      source: "/_not-found",
      rendering: "static",
      revalidateSeconds: null,
      budgetId: "not-found",
      cssBudgeted: true,
      htmlBytes: 30_000,
      js: { files: 9, gzipBytes: 185_000 },
      css: { files: 3, gzipBytes: 9_000 },
    },
  ],
  budgets: {
    classes: [
      { id: "home", label: "Home", jsGzipBytes: 212_992 },
      { id: "playground", label: "Playground and labs", jsGzipBytes: 235_520 },
      { id: "not-found", label: "Not found", jsGzipBytes: null },
    ],
    cssGzipBytes: 30_720,
    lazyChunkGzipBytes: 81_920,
  },
  lazyChunks: { count: 3, totalGzipBytes: 30_000, largestGzipBytes: 18_000 },
  architecture: {
    pageRoutes: 3,
    handlers: ["/api/contact"],
    modules: 40,
    clientModules: 6,
    sharedComponents: 12,
    strictTypeScript: true,
  },
  verification: {
    workflows: [
      {
        file: "ci.yml",
        name: "CI",
        triggers: ["pull_request", "push"],
        jobs: [
          {
            id: "ci",
            name: "Lint, typecheck, test, build",
            manualOnly: false,
            parallel: 1,
            timeoutMinutes: null,
            steps: ["Lint", "Typecheck", "Test", "Build"],
          },
        ],
      },
    ],
    hooks: { preCommit: ["pnpm lint", "pnpm test"], prePush: ["pnpm lint"] },
    runs: [
      {
        workflow: "CI",
        event: "pull_request",
        conclusion: "success",
        url: "https://github.com/alipajand/alipajand/actions/runs/123",
        startedAt: "2026-12-06T11:31:00Z",
        completedAt: "2026-12-06T11:36:00Z",
        jobs: [{ name: "Lint, typecheck, test, build", conclusion: "success" }],
      },
    ],
  },
  dependencies: {
    runtime: 17,
    development: 30,
    installed: 700,
    audit: {
      production: { critical: 0, high: 0, moderate: 0, low: 0, info: 0 },
      all: { critical: 1, high: 4, moderate: 5, low: 0, info: 0 },
    },
  },
  history: [
    {
      sha: "fedcba9876543210fedcba9876543210fedcba98",
      collectedAt: "2026-12-01T12:00:00.000Z",
      unitTests: 8,
      e2eTests: 10,
      lineCoverage: { covered: 85, total: 100 },
      homeJsGzipBytes: 205_000,
    },
    {
      sha: SHA,
      collectedAt: "2026-12-06T12:00:00.000Z",
      unitTests: 10,
      e2eTests: 12,
      lineCoverage: { covered: 90, total: 100 },
      homeJsGzipBytes: 206_000,
    },
  ],
});

type Mutable = Record<string, unknown> & QualitySnapshot;

const withChange = (change: (snapshot: Mutable) => void): unknown => {
  const snapshot = structuredClone(fixture()) as Mutable;
  change(snapshot);
  return snapshot;
};

describe("parseQualitySnapshot", () => {
  it("accepts the committed snapshot", () => {
    const snapshot = parseQualitySnapshot(committed);

    expect(snapshot.history.at(-1)?.sha).toBe(snapshot.commit.sha);
    expect(snapshot.routes.map((route) => route.path)).toContain("/");
  });

  it("accepts a well-formed snapshot and drops keys it does not know", () => {
    const parsed = parseQualitySnapshot({ ...fixture(), extra: "ignored" });

    expect(parsed).toEqual(fixture());
    expect(parsed).not.toHaveProperty("extra");
  });

  it("accepts snapshots whose vitals, CI runs or audit could not be collected", () => {
    const parsed = parseQualitySnapshot(
      withChange((snapshot) => {
        snapshot.vitals = null;
        snapshot.verification.runs = null;
        snapshot.dependencies.audit = null;
      })
    );

    expect(parsed.vitals).toBeNull();
    expect(parsed.verification.runs).toBeNull();
    expect(parsed.dependencies.audit).toBeNull();
  });

  it.each<[string, (snapshot: Mutable) => void, RegExp]>([
    ["another schema version", (s) => void (s.schemaVersion = 2 as 1), /schemaVersion/],
    ["a short commit hash", (s) => void (s.commit.sha = "0123abc"), /commit\.sha/],
    [
      "a commit newer than the collection",
      (s) => void (s.commit.committedAt = "2026-12-07T00:00:00Z"),
      /committedAt/,
    ],
    ["unit counts that do not add up", (s) => void (s.unit.passed = 10), /add up/],
    [
      "more covered lines than lines",
      (s) => void (s.unit.coverage.lines = { covered: 101, total: 100 }),
      /covered cannot exceed/,
    ],
    ["a negative count", (s) => void (s.e2e.baselines.linux = -1), /baselines\.linux/],
    ["an e2e total that is not the sum of its specs", (s) => void (s.e2e.tests = 13), /sum/],
    [
      "a spec outside the e2e folder naming",
      (s) => void (s.e2e.specs[0].file = "../a11y.ts"),
      /specs\[0\]\.file/,
    ],
    [
      "a route without a budget class",
      (s) => void (s.routes[0].budgetId = "unknown"),
      /not a budget class/,
    ],
    [
      "a revalidation interval on a static route",
      (s) => void (s.routes[1].revalidateSeconds = 60),
      /revalidateSeconds/,
    ],
    ["a duplicate route", (s) => void (s.routes[1].path = "/"), /duplicate \//],
    [
      "a run in another repository",
      (s) => void (s.verification.runs![0].url = "https://github.com/someone/else/actions/runs/1"),
      /runs\[0\]\.url/,
    ],
    [
      "a run that finishes before it starts",
      (s) => void (s.verification.runs![0].completedAt = "2026-12-06T11:00:00Z"),
      /finish before/,
    ],
    [
      "an unknown run conclusion",
      (s) => void ((s.verification.runs![0] as { conclusion: string }).conclusion = "green"),
      /conclusion/,
    ],
    [
      "a history that does not end with this collection",
      (s) => void s.history.pop(),
      /last entry must be this collection/,
    ],
    [
      "a history out of order",
      (s) => void (s.history[0].collectedAt = "2026-12-07T00:00:00.000Z"),
      /collection order/,
    ],
    ["an empty vitals run", (s) => void (s.vitals!.results = []), /record null/],
  ])("rejects %s", (_, change, message) => {
    expect(() => parseQualitySnapshot(withChange(change))).toThrow(message);
  });

  it.each([
    ["a macOS home path", "/Users/someone/project/e2e/a11y.e2e.ts", /local file path/],
    ["a Linux path", "built in /home/runner/work", /local file path/],
    ["a temporary directory", "/private/tmp/quality-abc/jest.json", /local file path/],
    ["a Windows path", "C:\\Users\\someone", /Windows file path/],
    ["a GitHub token", "token ghp_abcdefghijklmnopqrstuvwxyz0123", /GitHub token/],
    ["an email address", "someone@example.com", /email address/],
  ])("refuses text with %s anywhere in the snapshot", (_, value, message) => {
    const snapshot = withChange((s) => {
      s.verification.workflows[0].jobs[0].steps.push(value);
    });

    expect(() => parseQualitySnapshot(snapshot)).toThrow(message);
    expect(() => assertPublishable({ nested: [{ value }] })).toThrow(/nested\[0\]\.value/);
  });

  it("allows route paths, run links and version numbers", () => {
    expect(() =>
      assertPublishable([
        "/portfolio/[slug]/presentation",
        "https://github.com/alipajand/alipajand/actions/runs/47623511908",
        "v24.22.1",
        "pnpm budget:css",
      ])
    ).not.toThrow();
  });
});
