/** @jest-environment node */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  auditSeverities,
  countBaselines,
  hookCommands,
  inventoryPlaywright,
  isClientModule,
  measureRoutes,
  mergeHistory,
  parseWorkflowFile,
  readableExpression,
  summarizeCoverage,
  summarizeJest,
  summarizeRuns,
} from "../qualityCollect";
import type { RouteAssets } from "../routeAssets";

const ROOT = join(__dirname, "..", "..");

describe("quality snapshot collection", () => {
  it("reads test counts from a Jest report, counting todo tests as skipped", () => {
    expect(
      summarizeJest({
        numTotalTestSuites: 4,
        numTotalTests: 20,
        numPassedTests: 17,
        numFailedTests: 1,
        numPendingTests: 1,
        numTodoTests: 1,
        testResults: [],
      })
    ).toEqual({ suites: 4, tests: 20, passed: 17, failed: 1, skipped: 2 });
    expect(() => summarizeJest({ numTotalTests: "20" })).toThrow(/numTotalTestSuites/);
  });

  it("reads coverage totals and counts the files in scope", () => {
    const entry = (covered: number, total: number) => ({ covered, total, skipped: 0, pct: 0 });
    const metrics = {
      lines: entry(9, 10),
      statements: entry(9, 10),
      functions: entry(1, 2),
      branches: entry(3, 4),
    };

    expect(
      summarizeCoverage({
        total: metrics,
        "/repo/utils/a.ts": metrics,
        "/repo/utils/b.ts": metrics,
      })
    ).toEqual({
      files: 2,
      lines: { covered: 9, total: 10 },
      statements: { covered: 9, total: 10 },
      functions: { covered: 1, total: 2 },
      branches: { covered: 3, total: 4 },
    });
  });

  it("counts listed Playwright tests per spec, by the browser their titles name", () => {
    const spec = (title: string, tags: string[] = []) => ({ title, tags, tests: [{}] });
    const report = {
      suites: [
        {
          title: "a11y.e2e.ts",
          file: "a11y.e2e.ts",
          specs: [],
          suites: [
            { title: "axe in chromium", specs: [spec("home at 390px"), spec("home at 1440px")] },
            { title: "axe in webkit", specs: [spec("home at 390px")] },
          ],
        },
        {
          title: "visual.e2e.ts",
          file: "visual.e2e.ts",
          specs: [spec("home matches its baseline", ["visual"]), spec("runs in Firefox too")],
        },
      ],
    };

    expect(inventoryPlaywright(report)).toEqual({
      tests: 5,
      specs: [
        { file: "a11y.e2e.ts", tests: 3, webkit: 1, firefox: 0, visual: 0 },
        { file: "visual.e2e.ts", tests: 2, webkit: 0, firefox: 1, visual: 1 },
      ],
    });
  });

  it("counts visual baselines per platform", () => {
    expect(
      countBaselines(["home-1440x900-darwin.png", "home-1440x900-linux.png", "x-linux.png"])
    ).toEqual({
      darwin: 1,
      linux: 2,
    });
  });

  it("makes workflow expressions readable", () => {
    expect(readableExpression("shard ${{ matrix.shard }}/4")).toBe("shard n/4");
    expect(readableExpression("Checkout ${{ github.ref_name }}")).toBe("Checkout ref_name");
  });

  it("reads triggers, jobs, matrix size and steps from a workflow", () => {
    const workflow = parseWorkflowFile(
      "e2e.yml",
      `
name: E2E
on:
  pull_request:
  workflow_dispatch:
jobs:
  shard:
    name: Playwright (shard \${{ matrix.shard }}/2)
    timeout-minutes: 30
    strategy:
      matrix:
        shard: [1, 2]
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1
      - name: Run tests
        run: pnpm exec playwright test
      - run: |
          echo one
          echo two
  baselines:
    if: github.event_name == 'workflow_dispatch'
    steps:
      - name: Render
        run: pnpm exec playwright test --grep @visual
`
    );

    expect(workflow).toEqual({
      file: "e2e.yml",
      name: "E2E",
      triggers: ["pull_request", "workflow_dispatch"],
      jobs: [
        {
          id: "shard",
          name: "Playwright (shard n/2)",
          manualOnly: false,
          parallel: 2,
          timeoutMinutes: 30,
          steps: ["actions/checkout", "Run tests", "echo one"],
        },
        {
          id: "baselines",
          name: "baselines",
          manualOnly: true,
          parallel: 1,
          timeoutMinutes: null,
          steps: ["Render"],
        },
      ],
    });
  });

  it("reads this repository's CI workflow, budgets included", () => {
    const ci = parseWorkflowFile(
      "ci.yml",
      readFileSync(join(ROOT, ".github/workflows/ci.yml"), "utf8")
    );

    expect(ci.triggers).toEqual(["pull_request", "push"]);
    expect(ci.jobs[0].steps).toEqual(
      expect.arrayContaining([
        "Lint",
        "Typecheck",
        "Test",
        "Build",
        "CSS budget",
        "JavaScript budget",
      ])
    );
  });

  it("lists the pnpm scripts a git hook runs", () => {
    expect(
      hookCommands("#!/usr/bin/env sh\nset -e\n\npnpm run lint\npnpm test\necho done\n")
    ).toEqual(["pnpm lint", "pnpm test"]);
  });

  it("keeps finished pull request and push runs with their jobs", () => {
    const run = (id: number, overrides: Record<string, unknown>) => ({
      id,
      name: "CI",
      event: "pull_request",
      status: "completed",
      conclusion: "success",
      html_url: `https://github.com/alipajand/alipajand/actions/runs/${id}`,
      run_started_at: "2026-12-06T10:00:00Z",
      updated_at: "2026-12-06T10:05:00Z",
      ...overrides,
    });
    const runs = {
      workflow_runs: [
        run(1, { name: "E2E" }),
        run(2, { status: "in_progress", conclusion: null }),
        run(3, { event: "workflow_dispatch" }),
        run(4, { name: "CI", event: "push", conclusion: "failure" }),
      ],
    };
    const jobs = new Map<number, unknown>([
      [
        1,
        {
          jobs: [
            { name: "shard 1", conclusion: "success" },
            { name: "shard 2", conclusion: null },
          ],
        },
      ],
    ]);

    expect(summarizeRuns(runs, jobs)).toEqual([
      {
        workflow: "CI",
        event: "push",
        conclusion: "failure",
        url: "https://github.com/alipajand/alipajand/actions/runs/4",
        startedAt: "2026-12-06T10:00:00Z",
        completedAt: "2026-12-06T10:05:00Z",
        jobs: [],
      },
      {
        workflow: "E2E",
        event: "pull_request",
        conclusion: "success",
        url: "https://github.com/alipajand/alipajand/actions/runs/1",
        startedAt: "2026-12-06T10:00:00Z",
        completedAt: "2026-12-06T10:05:00Z",
        jobs: [{ name: "shard 1", conclusion: "success" }],
      },
    ]);
  });

  it("reads advisory counts from pnpm audit", () => {
    expect(
      auditSeverities({
        advisories: {},
        metadata: { vulnerabilities: { info: 0, low: 1, moderate: 2, high: 0, critical: 0 } },
      })
    ).toEqual({ critical: 0, high: 0, moderate: 2, low: 1, info: 0 });
  });

  it("joins asset sizes with how each page was prerendered", () => {
    const assets: RouteAssets[] = [
      {
        route: "/",
        htmlBytes: 10,
        js: { files: 2, gzipBytes: 100 },
        css: { files: 1, gzipBytes: 20 },
      },
      {
        route: "/portfolio/ci-kit",
        htmlBytes: 12,
        js: { files: 3, gzipBytes: 110 },
        css: { files: 2, gzipBytes: 30 },
      },
    ];
    const manifest = {
      routes: {
        "/": { initialRevalidateSeconds: 3600, srcRoute: "/" },
        "/portfolio/ci-kit": { initialRevalidateSeconds: false, srcRoute: "/portfolio/[slug]" },
      },
    };

    expect(
      measureRoutes(
        assets,
        manifest,
        () => "home",
        (route) => route === "/"
      )
    ).toEqual([
      {
        path: "/",
        source: "/",
        rendering: "revalidated",
        revalidateSeconds: 3600,
        budgetId: "home",
        cssBudgeted: true,
        htmlBytes: 10,
        js: { files: 2, gzipBytes: 100 },
        css: { files: 1, gzipBytes: 20 },
      },
      {
        path: "/portfolio/ci-kit",
        source: "/portfolio/[slug]",
        rendering: "static",
        revalidateSeconds: null,
        budgetId: "home",
        cssBudgeted: false,
        htmlBytes: 12,
        js: { files: 3, gzipBytes: 110 },
        css: { files: 2, gzipBytes: 30 },
      },
    ]);
    expect(() =>
      measureRoutes(
        assets,
        { routes: {} },
        () => "home",
        () => true
      )
    ).toThrow(/not in the prerender manifest/);
    expect(() =>
      measureRoutes(
        assets,
        manifest,
        () => null,
        () => true
      )
    ).toThrow(/no JavaScript budget/);
  });

  it("appends a collection to the history and replaces an earlier one for the same commit", () => {
    const snapshot = (sha: string, collectedAt: string) => ({
      commit: { sha, committedAt: collectedAt },
      collectedAt,
      unit: { tests: 5, coverage: { lines: { covered: 4, total: 5 } } },
      e2e: { tests: 7 },
      routes: [{ path: "/", js: { gzipBytes: 200 } }],
    });
    const first = mergeHistory([], snapshot("a".repeat(40), "2026-12-01T00:00:00Z") as never);
    const second = mergeHistory(first, snapshot("b".repeat(40), "2026-12-02T00:00:00Z") as never);
    const again = mergeHistory(second, snapshot("b".repeat(40), "2026-12-03T00:00:00Z") as never);

    expect(again.map((entry) => [entry.sha[0], entry.collectedAt])).toEqual([
      ["a", "2026-12-01T00:00:00Z"],
      ["b", "2026-12-03T00:00:00Z"],
    ]);
    expect(again[1]).toMatchObject({ unitTests: 5, e2eTests: 7, homeJsGzipBytes: 200 });
  });

  it("recognises a client module only by its leading directive", () => {
    expect(isClientModule('"use client";\n\nexport const A = 1;')).toBe(true);
    expect(isClientModule("// Browser only.\n'use client';\n")).toBe(true);
    expect(isClientModule('import x from "y";\n"use client";')).toBe(false);
    expect(isClientModule("const label = 'use client';")).toBe(false);
    expect(isClientModule("/* note */\n/** more */ 'use client';")).toBe(true);
    expect(isClientModule("/* never closed 'use client'")).toBe(false);
  });

  it("scans a pathological run of comment markers in linear time", () => {
    const source = `/*${"*//*".repeat(50_000)}`;
    const started = performance.now();

    expect(isClientModule(source)).toBe(false);
    expect(performance.now() - started).toBeLessThan(500);
  });
});
