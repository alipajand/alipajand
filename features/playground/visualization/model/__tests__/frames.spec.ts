import { candleView, createCandles } from "features/playground/visualization/model/candles";
import {
  createCashFlow,
  interpolateWaterfall,
  waterfallFrame,
  waterfallSteps,
} from "features/playground/visualization/model/cashFlow";
import {
  createScatter,
  histogram,
  histogramFrame,
  scatterFrame,
} from "features/playground/visualization/model/distribution";
import { expandGraph, interpolatePositions } from "features/playground/visualization/model/graph";
import { totalCount, treeFromPaths } from "features/playground/visualization/model/hierarchy";
import {
  clusterSummary,
  createPointCloud,
  projectView,
} from "features/playground/visualization/model/pointCloud";
import {
  itemFlows,
  sankeyFrame,
  sankeyLayout,
} from "features/playground/visualization/model/sankey";
import { interpolateStackFrame, stackFrame } from "features/playground/visualization/model/stack";
import {
  aggregateDaily,
  bucketNear,
  DAY_MS,
  seriesExtent,
} from "features/playground/visualization/model/timeSeries";

describe("stack frames", () => {
  const rows = [
    { a: 2, b: 1 },
    { a: 3, b: 3 },
  ];

  it("should keep a hidden layer in place with no thickness", () => {
    const frame = stackFrame(rows, ["a", "b"], { a: true, b: false }, "amount", "listed");
    expect(frame.layers.map((layer) => layer.key)).toEqual(["a", "b"]);
    const hidden = frame.layers[1];
    expect(hidden.y1).toEqual(hidden.y0);
    expect(frame.high).toBe(3);
  });

  it("should fix the share domain to 0–1", () => {
    const frame = stackFrame(rows, ["a", "b"], { a: true, b: true }, "share", "listed");
    expect([frame.low, frame.high]).toEqual([0, 1]);
    expect(frame.layers[1].y1[0]).toBeCloseTo(1);
  });

  it("should interpolate layer edges point by point", () => {
    const from = stackFrame(rows, ["a", "b"], { a: true, b: false }, "amount", "listed");
    const to = stackFrame(rows, ["a", "b"], { a: true, b: true }, "amount", "listed");
    const half = interpolateStackFrame(from, to)(0.5);
    expect(half.layers[1].y1[1]).toBeCloseTo((from.layers[1].y1[1] + to.layers[1].y1[1]) / 2);
    expect(interpolateStackFrame(from, to)(1)).toEqual(to);
  });
});

describe("waterfall frames", () => {
  const months = createCashFlow(7, "2024-12", 3);
  const steps = waterfallSteps(1_000, months);

  it("should always include zero in the domain", () => {
    const frame = waterfallFrame(steps);
    expect(frame.low).toBeLessThanOrEqual(0);
    expect(frame.high).toBeGreaterThanOrEqual(Math.max(...steps.map((step) => step.end)));
  });

  it("should end on the target steps", () => {
    const from = waterfallFrame(waterfallSteps(0, months));
    const to = waterfallFrame(steps);
    expect(interpolateWaterfall(from, to)(1)).toEqual(to);
  });
});

describe("histogram and scatter frames", () => {
  it("should key bins by position and keep the peak at least one", () => {
    const { bins } = histogram([1, 2, 2, 3, 3, 3], 3, "linear");
    const frame = histogramFrame(bins);
    expect(frame.bins.map((bin) => bin.key)).toEqual(bins.map((_, index) => String(index)));
    expect(frame.peak).toBe(Math.max(...bins.map((bin) => bin.count)));
    expect(histogramFrame([]).peak).toBe(1);
  });

  it("should carry the fit and hide it when asked", () => {
    const points = createScatter(2, 60, 0.3, false);
    const shown = scatterFrame(points, true);
    expect(shown.fit).toBe(1);
    expect(shown.slope).toBeGreaterThan(0);
    expect(scatterFrame(points, false).fit).toBe(0);
    expect(new Set(shown.points.map((point) => point.key)).size).toBe(points.length);
  });
});

describe("candle view", () => {
  const candles = createCandles(3, "2025-01-06", 40);

  it("should window the last sessions and pad the price domain", () => {
    const view = candleView(candles, 10);
    const shown = candles.slice(-10);
    expect([view.start, view.end]).toEqual([30, 40]);
    expect(view.low).toBeLessThan(Math.min(...shown.map((candle) => candle.low)));
    expect(view.high).toBeGreaterThan(Math.max(...shown.map((candle) => candle.high)));
  });

  it("should keep a moving average that leaves the candles' range inside the domain", () => {
    const lagging = candles.map((candle, index) => (index < 35 ? null : candle.high * 1.5));
    const view = candleView(candles, 10, lagging);
    expect(view.high).toBeGreaterThan(
      Math.max(...candles.slice(35).map((candle) => candle.high * 1.5))
    );
    expect(candleView(candles, 10, []).high).toBe(candleView(candles, 10).high);
  });

  it("should not ask for more sessions than there are", () => {
    expect(candleView(candles, 500).start).toBe(0);
    expect(candleView([], 5)).toEqual({ start: 0, end: 1, low: 0, high: 1, volume: 1 });
  });
});

describe("time series helpers", () => {
  const start = Date.UTC(2025, 0, 6);
  const points = Array.from({ length: 14 }, (_, index) => ({
    time: start + index * DAY_MS,
    value: index,
  }));

  it("should span the series to the end of its last day", () => {
    expect(seriesExtent(points)).toEqual({ start, end: start + 14 * DAY_MS });
    expect(seriesExtent([])).toEqual({ start: 0, end: DAY_MS });
  });

  it("should find the bucket whose middle is nearest", () => {
    const weeks = aggregateDaily(points, "week");
    expect(bucketNear(weeks, start + 9 * DAY_MS)).toBe(1);
    expect(bucketNear([], start)).toBe(-1);
  });
});

describe("sankey items", () => {
  const items = [
    { repository: "a", kind: "pr", status: "merged" },
    { repository: "a", kind: "pr", status: "open" },
    { repository: "b", kind: "issue", status: "merged" },
  ];

  it("should count flows between columns and list the largest node first", () => {
    const { nodes, flows } = itemFlows(items, false);
    expect(nodes.map((node) => node.id)).toEqual([
      "repository:a",
      "repository:b",
      "kind:pr",
      "kind:issue",
      "status:merged",
      "status:open",
    ]);
    expect(flows).toContainEqual({ source: "repository:a", target: "kind:pr", value: 2 });
  });

  it("should drop the middle column when direct", () => {
    const { nodes, flows } = itemFlows(items, true);
    expect(nodes.some((node) => node.id.startsWith("kind:"))).toBe(false);
    expect(flows).toContainEqual({ source: "repository:a", target: "status:merged", value: 1 });
  });

  it("should key ribbons by their ends and join node edges", () => {
    const { nodes, flows } = itemFlows(items, false);
    const frame = sankeyFrame(
      sankeyLayout(nodes, flows, { width: 300, height: 200, nodeWidth: 10, padding: 10 })
    );
    const link = frame.links.find((entry) => entry.key === "repository:a>kind:pr")!;
    const source = frame.nodes.find((node) => node.key === "repository:a")!;
    const target = frame.nodes.find((node) => node.key === "kind:pr")!;
    expect([link.x0, link.x1]).toEqual([source.x1, target.x0]);
  });
});

describe("graph helpers", () => {
  it("should expand a compact graph", () => {
    const graph = expandGraph({ ids: ["a", "b"], groups: ["model", "d3"], edges: [[0, 1]] });
    expect(graph.nodes).toEqual([
      { id: "a", label: "a", group: "model" },
      { id: "b", label: "b", group: "d3" },
    ]);
    expect(graph.edges).toEqual([{ source: "a", target: "b" }]);
  });

  it("should move known nodes and start new ones at their end", () => {
    const step = interpolatePositions(
      { a: { x: 0, y: 0 } },
      { a: { x: 10, y: 20 }, b: { x: 5, y: 5 } }
    );
    expect(step(0.5)).toEqual({ a: { x: 5, y: 10 }, b: { x: 5, y: 5 } });
  });
});

describe("tree counts", () => {
  it("should sum counts over the leaves", () => {
    const tree = treeFromPaths(
      [
        { path: "app/a.ts", count: 10 },
        { path: "app/b.ts", count: 5 },
        { path: "utils/c.ts", count: 1 },
      ],
      "root"
    );
    expect(totalCount(tree)).toBe(16);
  });
});

describe("point cloud summaries", () => {
  const cloud = createPointCloud(5, 2_000);

  it("should account for every point once", () => {
    const clusters = clusterSummary(cloud);
    expect(clusters.reduce((sum, entry) => sum + entry.count, 0)).toBe(2_000);
    expect(clusters.reduce((sum, entry) => sum + entry.share, 0)).toBeCloseTo(1);
  });

  it("should project a view onto the plot and back", () => {
    const project = projectView({ x0: 20, x1: 40, y0: 10, y1: 30 }, 40, 10, 200, 100);
    expect([project.x(20), project.y(30)]).toEqual([40, 10]);
    expect([project.x(40), project.y(10)]).toEqual([240, 110]);
    expect(project.invert(140, 60)).toEqual([30, 20]);
  });
});
