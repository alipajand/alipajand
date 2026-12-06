import {
  binCount,
  createLatencies,
  createScatter,
  histogram,
  inRange,
  leastSquares,
  summarize,
} from "features/playground/visualization/model/distribution";
import {
  gridStep,
  listStep,
  nearestIndex,
  sliderStep,
} from "features/playground/visualization/model/explore";
import {
  bucketHours,
  createHourlyErrors,
  matrixPeak,
  matrixTotal,
  rowOrder,
  shadeOf,
  shadeThresholds,
} from "features/playground/visualization/model/heatmap";
import { areaPath, linePath, ribbonPath } from "features/playground/visualization/model/paths";
import {
  buildIndex,
  countInView,
  createPointCloud,
  densityGrid,
  FULL_VIEW,
  nearestPoint,
  panView,
  zoomLevel,
  zoomView,
} from "features/playground/visualization/model/pointCloud";
import { shares, stackExtent, stackLayers } from "features/playground/visualization/model/stack";
import { interpolateMarks } from "features/playground/visualization/model/transition";
import { csvCell, toCsv } from "utils/csv";

describe("histogram", () => {
  const values = createLatencies(5, 2_000);

  it("should be reproducible and positive", () => {
    expect(createLatencies(5, 2_000)).toEqual(values);
    expect(Math.min(...values)).toBeGreaterThan(0);
  });

  it("should put every value in exactly one bin", () => {
    const { bins, excluded } = histogram(values, 30, "linear");
    expect(bins).toHaveLength(30);
    expect(bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(values.length);
    expect(excluded).toBe(0);
    for (let index = 1; index < bins.length; index += 1) {
      expect(bins[index].x0).toBeCloseTo(bins[index - 1].x1);
    }
  });

  it("should make log bins equal in log space and leave out values with no logarithm", () => {
    const { bins, excluded } = histogram([0, -2, 1, 10, 100, 1_000], 3, "log");
    expect(excluded).toBe(2);
    expect(bins.map((bin) => Math.round(Math.log10(bin.x1)))).toEqual([1, 2, 3]);
    expect(bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(4);
  });

  it("should cope with no values and with every value the same", () => {
    expect(histogram([], 10, "linear")).toEqual({ bins: [], excluded: 0 });
    const same = histogram([4, 4, 4], 5, "linear");
    expect(same.bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(3);
    expect(binCount([], "sturges", 10)).toBe(0);
  });

  it("should follow each rule's bin count and cap a fixed count", () => {
    expect(binCount(values, "sturges", 0)).toBe(Math.ceil(Math.log2(values.length)) + 1);
    expect(binCount(values, "freedman-diaconis", 0)).toBeGreaterThan(
      binCount(values, "sturges", 0)
    );
    expect(binCount(values, "fixed", 500)).toBe(120);
    expect(binCount(values, "fixed", 0)).toBe(1);
  });

  it("should summarise with percentiles and nothing for no data", () => {
    const summary = summarize([1, 2, 3, 4, 100])!;
    expect(summary).toMatchObject({ count: 5, min: 1, median: 3, max: 100, mean: 22 });
    expect(summary.p95).toBeGreaterThan(summary.median);
    expect(summarize([])).toBeNull();
  });
});

describe("scatter and regression", () => {
  it("should recover a perfect line and report no fit for degenerate data", () => {
    const fit = leastSquares([
      { x: 0, y: 1 },
      { x: 1, y: 3 },
      { x: 2, y: 5 },
    ])!;
    expect(fit.slope).toBeCloseTo(2);
    expect(fit.intercept).toBeCloseTo(1);
    expect(fit.r).toBeCloseTo(1);
    expect(leastSquares([{ x: 1, y: 1 }])).toBeNull();
    expect(
      leastSquares([
        { x: 2, y: 1 },
        { x: 2, y: 5 },
      ])
    ).toBeNull();
    expect(
      leastSquares([
        { x: 1, y: 2 },
        { x: 3, y: 2 },
      ])!.r
    ).toBe(0);
  });

  it("should weaken the correlation as noise grows and let outliers pull the fit", () => {
    const tight = leastSquares(createScatter(2, 150, 0.2, false))!;
    const loose = leastSquares(createScatter(2, 150, 1.4, false))!;
    expect(tight.r).toBeGreaterThan(loose.r);
    const withOutliers = createScatter(2, 150, 0.2, true);
    expect(withOutliers.filter((point) => point.outlier)).toHaveLength(4);
    expect(leastSquares(withOutliers)!.r).toBeLessThan(tight.r);
  });

  it("should select points inside a range given in either direction", () => {
    const points = [{ x: 1 }, { x: 5 }, { x: 9 }];
    expect(inRange(points, { from: 8, to: 4 })).toEqual([{ x: 5 }]);
    expect(inRange(points, null)).toEqual([]);
  });
});

describe("heatmap", () => {
  const matrix = createHourlyErrors(4);

  it("should have a missing hour and a deploy-window spike", () => {
    expect(matrix).toHaveLength(7);
    expect(matrix[6][3]).toBeNull();
    const peak = matrixPeak(matrix)!;
    expect([1, 3]).toContain(peak.row);
    expect([14, 15]).toContain(peak.column);
  });

  it("should sum buckets and keep a bucket null only when every hour is missing", () => {
    const three = bucketHours(matrix, 3);
    expect(three[0]).toHaveLength(8);
    expect(three[0][0]).toBe((matrix[0][0] ?? 0) + (matrix[0][1] ?? 0) + (matrix[0][2] ?? 0));
    expect(three[6][1]).not.toBeNull();
    expect(bucketHours([[null, null, 4]], 2)).toEqual([[null, 4]]);
    expect(matrixTotal(three)).toBe(matrixTotal(matrix));
  });

  it("should order rows by total with ties kept in weekday order", () => {
    expect(rowOrder(matrix, "weekday")).toEqual([0, 1, 2, 3, 4, 5, 6]);
    const byTotal = rowOrder(matrix, "total");
    expect(byTotal.slice(-2).sort()).toEqual([5, 6]);
    expect(rowOrder([[1], [1]], "total")).toEqual([0, 1]);
  });

  it("should give every shade a printed boundary and handle an all-zero matrix", () => {
    const thresholds = shadeThresholds(matrix, 7);
    expect(thresholds).toHaveLength(6);
    expect(shadeOf(0, thresholds)).toBe(0);
    expect(shadeOf(matrixPeak(matrix)!.value, thresholds)).toBe(6);
    expect(shadeThresholds([[0, null]], 3)).toEqual([1, 2]);
    expect(matrixPeak([[null]])).toBeNull();
  });
});

describe("stacked layers", () => {
  const rows = [
    { a: 1, b: 3 },
    { a: 2, b: 2 },
  ];

  it("should stack amounts and shares, and re-stack when a key is hidden", () => {
    const amounts = stackLayers(rows, ["a", "b"], "amount", "listed");
    expect(amounts[1].points[0]).toMatchObject({ y0: 1, y1: 4, value: 3 });
    const share = stackLayers(rows, ["a", "b"], "share", "listed");
    expect(share[1].points[0].y1).toBeCloseTo(1);
    expect(share[0].points[0].y1).toBeCloseTo(0.25);
    expect(stackLayers(rows, ["b"], "amount", "listed")[0].points[0]).toMatchObject({
      y0: 0,
      y1: 3,
    });
    expect(stackLayers(rows, [], "amount", "listed")).toEqual([]);
  });

  it("should put the largest layer at the bottom when asked", () => {
    const layers = stackLayers(rows, ["a", "b"], "amount", "largest");
    expect(layers.find((layer) => layer.key === "b")!.position).toBe(0);
  });

  it("should keep a stream finite when a row is all zeros", () => {
    const layers = stackLayers([{ a: 0, b: 0 }, ...rows], ["a", "b"], "stream", "listed");
    for (const layer of layers) {
      for (const point of layer.points) {
        expect(Number.isFinite(point.y0) && Number.isFinite(point.y1)).toBe(true);
      }
    }
    expect(stackExtent([])).toEqual([0, 1]);
  });

  it("should rank shares of the total", () => {
    expect(shares(rows, ["a", "b"])).toEqual([
      { key: "b", total: 5, share: 5 / 8 },
      { key: "a", total: 3, share: 3 / 8 },
    ]);
    expect(shares([], ["a"])[0].share).toBe(0);
  });
});

describe("keyboard exploration", () => {
  it("should step a slider and leave unknown keys alone", () => {
    expect(sliderStep("ArrowRight", 3, 10)).toBe(4);
    expect(sliderStep("ArrowLeft", 0, 10)).toBe(0);
    expect(sliderStep("PageUp", 0, 100)).toBe(10);
    expect(sliderStep("End", 0, 10)).toBe(9);
    expect(sliderStep("Tab", 0, 10)).toBeNull();
    expect(sliderStep("Home", 0, 0)).toBeNull();
  });

  it("should move around a grid and stop at its edges", () => {
    const cell = { row: 1, column: 1 };
    expect(gridStep("ArrowUp", cell, 3, 3)).toEqual({ row: 0, column: 1 });
    expect(gridStep("ArrowLeft", { row: 0, column: 0 }, 3, 3)).toEqual({ row: 0, column: 0 });
    expect(gridStep("End", cell, 3, 5)).toEqual({ row: 1, column: 4 });
    expect(gridStep("End", cell, 3, 5, true)).toEqual({ row: 2, column: 4 });
    expect(gridStep("Home", cell, 3, 5, true)).toEqual({ row: 0, column: 0 });
    expect(gridStep("PageDown", cell, 3, 5)).toEqual({ row: 2, column: 1 });
    expect(gridStep("x", cell, 3, 5)).toBeNull();
  });

  it("should move through a list and find the nearest value", () => {
    expect(listStep("ArrowDown", 0, 3)).toBe(1);
    expect(listStep("End", 0, 3)).toBe(2);
    expect(listStep("Enter", 0, 3)).toBeNull();
    expect(nearestIndex([1, 4, 9], 6)).toBe(1);
    expect(nearestIndex([1, 4, 9], 7)).toBe(2);
    expect(nearestIndex([1, 4, 9], -5)).toBe(0);
    expect(nearestIndex([], 3)).toBe(-1);
  });
});

describe("point cloud", () => {
  const cloud = createPointCloud(9, 5_000);

  it("should keep every point on the plane", () => {
    expect(cloud.size).toBe(5_000);
    expect(Math.min(...cloud.xs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...cloud.ys)).toBeLessThanOrEqual(100);
  });

  it("should zoom around a point, pan by a fraction, and stay inside the plane", () => {
    const zoomed = zoomView(FULL_VIEW, 0.5, 50, 50);
    expect(zoomed).toEqual({ x0: 25, x1: 75, y0: 25, y1: 75 });
    expect(zoomLevel(zoomed)).toBe(2);
    expect(panView(zoomed, 0.5, 0)).toEqual({ x0: 50, x1: 100, y0: 25, y1: 75 });
    expect(panView(zoomed, 5, 0).x1).toBe(100);
    expect(zoomView(FULL_VIEW, 4, 10, 10)).toEqual(FULL_VIEW);
    expect(zoomView(FULL_VIEW, 1e-6, 50, 50).x1 - zoomView(FULL_VIEW, 1e-6, 50, 50).x0).toBe(0.5);
  });

  it("should find the nearest point with the quadtree as a full scan would", () => {
    const index = buildIndex(cloud);
    const found = nearestPoint(index, 40, 40, 100)!;
    let best = -1;
    let distance = Infinity;
    for (let i = 0; i < cloud.size; i += 1) {
      const d = (cloud.xs[i] - 40) ** 2 + (cloud.ys[i] - 40) ** 2;
      if (d < distance) {
        distance = d;
        best = i;
      }
    }
    expect((cloud.xs[found] - 40) ** 2 + (cloud.ys[found] - 40) ** 2).toBeCloseTo(distance);
    expect(best).toBeGreaterThanOrEqual(0);
    expect(nearestPoint(index, -500, -500, 1)).toBeNull();
  });

  it("should count points in view and bin them into a density grid", () => {
    expect(countInView(cloud, FULL_VIEW)).toBe(5_000);
    const grid = densityGrid(cloud, 10, 8);
    expect(grid).toHaveLength(8);
    expect(grid.flat().reduce((sum, value) => sum + value, 0)).toBe(5_000);
  });
});

describe("paths and transitions", () => {
  it("should break a line at missing values", () => {
    const path = linePath([
      { x: 0, y: 1 },
      { x: 1, y: null },
      { x: 2, y: 3 },
      { x: 3, y: 4 },
    ]);
    expect(path.match(/M/g)).toHaveLength(2);
    expect(linePath([])).toBe("");
    expect(areaPath([{ x: 0, y0: 0, y1: 1 }])).toMatch(/^M/);
    expect(ribbonPath(0, 10, 0, 5, 2)).toMatch(/Z$/);
  });

  it("should enter, update and exit marks by key", () => {
    const step = interpolateMarks(
      [
        { key: "a", v: 0 },
        { key: "gone", v: 10 },
      ],
      [
        { key: "a", v: 10 },
        { key: "new", v: 10 },
      ],
      { enter: (mark) => ({ ...mark, v: 0 }), exit: (mark) => ({ ...mark, v: 0 }) }
    );
    expect(step(0.5)).toEqual([
      { key: "a", v: 5 },
      { key: "new", v: 5 },
      { key: "gone", v: 5 },
    ]);
    expect(step(1)).toEqual([
      { key: "a", v: 10 },
      { key: "new", v: 10 },
    ]);
  });
});

describe("csv", () => {
  it("should quote only what needs quoting and join rows with CRLF", () => {
    expect(csvCell('say "hi", twice')).toBe('"say ""hi"", twice"');
    expect(
      toCsv(
        ["month", "net"],
        [
          ["2026-01", -40],
          ["2026-02", null],
        ]
      )
    ).toBe("month,net\r\n2026-01,-40\r\n2026-02,");
  });
});
