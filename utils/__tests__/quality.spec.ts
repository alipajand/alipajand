import { QUALITY_SPEC_AREA_BY_FILE, QUALITY_STALE_AFTER_DAYS } from "data/quality";
import {
  advisorySummary,
  advisoryTotal,
  browserCounts,
  ciState,
  formatKilobytes,
  formatMilliseconds,
  formatShare,
  latestRuns,
  QUALITY_SNAPSHOT,
  renderingLabel,
  routeClassSummaries,
  runMinutes,
  specsByArea,
  staleDays,
} from "utils/quality";
import type { QualitySnapshot, RouteMeasurement, WorkflowRun } from "utils/qualitySnapshot";

const copy = (): QualitySnapshot => JSON.parse(JSON.stringify(QUALITY_SNAPSHOT));

const run = (overrides: Partial<WorkflowRun>): WorkflowRun => ({
  workflow: "CI",
  event: "pull_request",
  conclusion: "success",
  url: "https://github.com/alipajand/alipajand/actions/runs/1",
  startedAt: "2026-12-06T10:00:00.000Z",
  completedAt: "2026-12-06T10:07:20.000Z",
  jobs: [{ name: "build", conclusion: "success" }],
  ...overrides,
});

describe("formatters", () => {
  it("should show sizes in kilobytes with one decimal", () => {
    expect(formatKilobytes(204_800)).toBe("200.0 KB");
    expect(formatKilobytes(1536)).toBe("1.5 KB");
  });

  it("should show a share as a percentage and an empty one as n/a", () => {
    expect(formatShare({ covered: 1, total: 3 })).toBe("33.3%");
    expect(formatShare({ covered: 0, total: 0 })).toBe("n/a");
  });

  it("should switch to seconds from one second up", () => {
    expect(formatMilliseconds(736)).toBe("736 ms");
    expect(formatMilliseconds(2500)).toBe("2.50 s");
  });
});

describe("staleDays", () => {
  const collectedAt = "2026-12-06T12:00:00.000Z";

  it("should stay quiet while the snapshot is within the limit", () => {
    const now = new Date(Date.parse(collectedAt) + QUALITY_STALE_AFTER_DAYS * 86_400_000);
    expect(staleDays(collectedAt, now)).toBeNull();
  });

  it("should give the age in days once the snapshot is past the limit", () => {
    const now = new Date(Date.parse(collectedAt) + 45 * 86_400_000);
    expect(staleDays(collectedAt, now)).toBe(45);
  });

  it("should not report a negative age for a clock behind the snapshot", () => {
    expect(staleDays(collectedAt, new Date("2026-01-01T00:00:00Z"))).toBeNull();
  });
});

describe("ciState", () => {
  it("should tell an unreachable API from a commit with no finished runs", () => {
    expect(ciState(null)).toEqual({ kind: "unavailable" });
    expect(ciState([])).toEqual({ kind: "none" });
  });

  it("should judge each workflow by its newest run", () => {
    const runs = [
      run({ conclusion: "failure", completedAt: "2026-12-06T10:05:00.000Z" }),
      run({ completedAt: "2026-12-06T11:05:00.000Z" }),
      run({ workflow: "E2E", conclusion: "success" }),
    ];
    expect(latestRuns(runs)).toHaveLength(2);
    expect(ciState(runs)).toEqual({ kind: "passed", total: 2 });
  });

  it("should count workflows whose newest run did not pass", () => {
    const runs = [run({}), run({ workflow: "E2E", conclusion: "cancelled" })];
    expect(ciState(runs)).toEqual({ kind: "failed", failed: 1, total: 2 });
  });

  it("should round a run's duration to whole minutes, at least one", () => {
    expect(runMinutes(run({}))).toBe(7);
    expect(runMinutes(run({ completedAt: "2026-12-06T10:00:05.000Z" }))).toBe(1);
  });
});

describe("renderingLabel", () => {
  const route = (revalidateSeconds: number | null): RouteMeasurement => ({
    ...QUALITY_SNAPSHOT.routes[0],
    rendering: revalidateSeconds === null ? "static" : "revalidated",
    revalidateSeconds,
  });

  it("should name a single refresh interval and a mix of modes", () => {
    expect(renderingLabel([route(null)])).toBe("Static");
    expect(renderingLabel([route(3600), route(3600)])).toBe("Static, refreshed hourly");
    expect(renderingLabel([route(null), route(3600)])).toBe("1 static, 1 refreshed");
  });
});

describe("routeClassSummaries", () => {
  it("should cover every measured page exactly once", () => {
    const summaries = routeClassSummaries(QUALITY_SNAPSHOT);
    expect(summaries.reduce((sum, entry) => sum + entry.routes, 0)).toBe(
      QUALITY_SNAPSHOT.routes.length
    );
  });

  it("should report the largest page in a class against that class's budget", () => {
    const snapshot = copy();
    const home = snapshot.routes.find((entry) => entry.path === "/");
    const budget = snapshot.budgets.classes.find((entry) => entry.id === home?.budgetId);
    if (!home || budget?.jsGzipBytes == null) throw new Error("the snapshot has no budgeted home");
    home.js.gzipBytes = budget.jsGzipBytes + 1;

    const summary = routeClassSummaries(snapshot).find((entry) => entry.id === budget.id);
    expect(summary?.largestJsBytes).toBe(budget.jsGzipBytes + 1);
    expect(summary?.status).toBe("over");
  });

  it("should mark classes without a JavaScript budget as reported only", () => {
    const unbudgeted = QUALITY_SNAPSHOT.budgets.classes.filter(
      (entry) => entry.jsGzipBytes === null
    );
    const summaries = routeClassSummaries(QUALITY_SNAPSHOT);
    for (const budget of unbudgeted) {
      const summary = summaries.find((entry) => entry.id === budget.id);
      if (summary) expect(summary.status).toBe("reported");
    }
  });
});

describe("browser test inventory", () => {
  it("should split the total across engines", () => {
    const { chromium, webkit, firefox } = browserCounts(QUALITY_SNAPSHOT.e2e);
    expect(chromium + webkit + firefox).toBe(QUALITY_SNAPSHOT.e2e.tests);
    expect(chromium).toBeGreaterThan(0);
  });

  it("should map only spec files that exist", () => {
    const files = new Set(QUALITY_SNAPSHOT.e2e.specs.map((spec) => spec.file));
    for (const file of Object.keys(QUALITY_SPEC_AREA_BY_FILE)) expect(files).toContain(file);
  });

  it("should place every spec in exactly one area", () => {
    const grouped = specsByArea(QUALITY_SNAPSHOT.e2e).flatMap((group) => group.specs);
    expect(grouped).toHaveLength(QUALITY_SNAPSHOT.e2e.specs.length);
  });
});

describe("advisories", () => {
  it("should total and describe only the severities present", () => {
    const counts = { critical: 1, high: 4, moderate: 5, low: 0, info: 0 };
    expect(advisoryTotal(counts)).toBe(10);
    expect(advisorySummary(counts, "none")).toBe("1 critical, 4 high, 5 moderate");
    expect(advisorySummary({ critical: 0, high: 0, moderate: 0, low: 0, info: 0 }, "none")).toBe(
      "none"
    );
  });
});
