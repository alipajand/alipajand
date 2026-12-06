/**
 * @jest-environment node
 */
import { createRandom } from "utils/random";
import { csvCell } from "utils/csv";
import {
  type BenchmarkResult,
  resultsToCsv,
  resultsToJson,
} from "features/playground/performance/model/results";
import {
  browserFromUserAgent,
  cumulativeLayoutShift,
  entrySupport,
  interactionToNextPaint,
  platformFromUserAgent,
  rate,
  resourceKind,
  resourceTotals,
} from "features/playground/performance/model/vitals";

describe("cumulativeLayoutShift", () => {
  it("scores the largest session window", () => {
    const shifts = [
      { startTime: 100, value: 0.05, hadRecentInput: false },
      { startTime: 400, value: 0.05, hadRecentInput: false },
      { startTime: 3000, value: 0.02, hadRecentInput: false },
    ];
    expect(cumulativeLayoutShift(shifts)).toBeCloseTo(0.1);
  });

  it("ignores shifts that follow input", () => {
    expect(cumulativeLayoutShift([{ startTime: 1, value: 0.4, hadRecentInput: true }])).toBe(0);
  });

  it("closes a window at five seconds even without a gap", () => {
    const shifts = Array.from({ length: 12 }, (_, index) => ({
      startTime: index * 900,
      value: 0.01,
      hadRecentInput: false,
    }));
    expect(cumulativeLayoutShift(shifts)).toBeCloseTo(0.06);
  });
});

describe("interactionToNextPaint", () => {
  it("takes each interaction's slowest event and reports the worst interaction", () => {
    expect(
      interactionToNextPaint([
        { interactionId: 1, duration: 40 },
        { interactionId: 1, duration: 90 },
        { interactionId: 2, duration: 60 },
        { interactionId: 0, duration: 900 },
      ])
    ).toEqual({ value: 90, interactions: 2 });
  });

  it("skips one outlier per fifty interactions", () => {
    const random = createRandom(3);
    const events = Array.from({ length: 100 }, (_, index) => ({
      interactionId: index + 1,
      duration: 20 + Math.round(random() * 10),
    }));
    events[10].duration = 800;
    events[20].duration = 700;
    events[30].duration = 120;
    expect(interactionToNextPaint(events)?.value).toBe(120);
  });

  it("reports nothing before the first interaction", () => {
    expect(interactionToNextPaint([])).toBeNull();
  });
});

describe("vitals helpers", () => {
  it("rates against the published thresholds", () => {
    expect(rate("lcp", 2500)).toBe("good");
    expect(rate("cls", 0.2)).toBe("needs-improvement");
    expect(rate("inp", 501)).toBe("poor");
  });

  it("marks entry types the browser does not list as unsupported", () => {
    const support = entrySupport(["paint", "event"]);
    expect(support.find((row) => row.type === "event")?.supported).toBe(true);
    expect(support.find((row) => row.type === "layout-shift")?.supported).toBe(false);
    expect(entrySupport(undefined).every((row) => !row.supported)).toBe(true);
  });

  it("groups resources by file type and counts cached and withheld sizes", () => {
    const totals = resourceTotals([
      {
        name: "/_next/static/chunks/a.js",
        initiatorType: "script",
        transferSize: 900,
        encodedBodySize: 600,
        decodedBodySize: 2000,
      },
      {
        name: "/_next/static/chunks/b.js?v=1",
        initiatorType: "script",
        transferSize: 0,
        encodedBodySize: 300,
        decodedBodySize: 900,
      },
      {
        name: "https://cdn.example/x.js",
        initiatorType: "script",
        transferSize: 0,
        encodedBodySize: 0,
        decodedBodySize: 0,
      },
      {
        name: "/_next/static/media/f.woff2",
        initiatorType: "css",
        transferSize: 10,
        encodedBodySize: 10,
        decodedBodySize: 10,
      },
    ]);
    expect(totals[0]).toEqual({
      kind: "script",
      files: 3,
      encoded: 900,
      decoded: 2900,
      cached: 1,
      withheld: 1,
    });
    expect(totals.map((total) => total.kind)).toEqual([
      "script",
      "stylesheet",
      "font",
      "image",
      "other",
    ]);
    expect(totals[1].files).toBe(0);
    expect(resourceKind({ name: "/api/data", initiatorType: "fetch" })).toBe("other");
  });

  it("names common browsers and platforms from the user-agent string", () => {
    const chrome =
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
    const safari =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
    const firefox = "Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0";
    expect(browserFromUserAgent(chrome)).toBe("Chrome 143");
    expect(platformFromUserAgent(chrome)).toBe("macOS");
    expect(browserFromUserAgent(safari)).toBe("Safari 18.0");
    expect(platformFromUserAgent(safari)).toBe("iOS");
    expect(browserFromUserAgent(firefox)).toBe("Firefox 146");
    expect(platformFromUserAgent(firefox)).toBe("Linux");
    expect(browserFromUserAgent("curl/8")).toBe("Unknown browser");
  });
});

describe("result export", () => {
  const result: BenchmarkResult = {
    id: 1,
    experiment: "List virtualization",
    label: 'Windowed, 100,000 rows, "fast"',
    metric: "Render",
    unit: "ms",
    warmUp: 1,
    samples: [3, 4, 5],
    summary: { count: 3, median: 4, p95: 5, min: 3, max: 5, mean: 4 },
    finishedAt: "2026-12-05T12:00:00.000Z",
    environment: {
      browser: "Chrome 143",
      platform: "macOS",
      cores: 8,
      memoryGb: null,
      reducedMotion: false,
    },
  };

  it("quotes CSV cells that need it", () => {
    expect(csvCell("plain")).toBe("plain");
    expect(csvCell('say "hi", twice')).toBe('"say ""hi"", twice"');
    expect(csvCell(null)).toBe("");
  });

  it("writes one header row and one row per result", () => {
    const lines = resultsToCsv([result]).split("\r\n");
    expect(lines).toHaveLength(2);
    expect(lines[0].split(",")).toContain("p95");
    expect(lines[1]).toContain('"Windowed, 100,000 rows, ""fast"""');
    expect(lines[1]).toContain(",3,1,4,5,3,5,Chrome 143,macOS,8,");
  });

  it("exports JSON with every sample and the environment", () => {
    const parsed = JSON.parse(resultsToJson([result], "2026-12-05T12:01:00.000Z"));
    expect(parsed.results[0].samples).toEqual([3, 4, 5]);
    expect(parsed.results[0].environment.browser).toBe("Chrome 143");
    expect(parsed.exportedAt).toBe("2026-12-05T12:01:00.000Z");
  });
});
