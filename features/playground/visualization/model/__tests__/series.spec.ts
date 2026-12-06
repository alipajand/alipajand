import {
  cashFlowRows,
  cashFlowTotals,
  completeQuarters,
  createCashFlow,
  extremeBy,
  lastMonths,
  monthRange,
  openingBalances,
  totalExpenses,
  waterfallSteps,
} from "features/playground/visualization/model/cashFlow";
import {
  cashFlowFrame,
  interpolateCashFrame,
  seriesPoints,
  shownSeries,
} from "features/playground/visualization/model/cashFlowChart";
import {
  createCandles,
  dailyChange,
  direction,
  movingAverage,
  summarizeCandles,
} from "features/playground/visualization/model/candles";
import {
  numericScale,
  scaleTicks,
  valueDomain,
  windowIndexAt,
  windowScale,
} from "features/playground/visualization/model/scales";
import {
  aggregateDaily,
  bucketsIn,
  clampWindow,
  createDailyEvents,
  DAY_MS,
  moveEdge,
  panWindow,
  summarizeWindow,
  suggestedAggregation,
  zoomWindow,
} from "features/playground/visualization/model/timeSeries";

const both = { income: true, expenses: true };

describe("cash flow data", () => {
  const months = createCashFlow(7, "2024-12", 24);
  const rows = cashFlowRows(months);

  it("should cover fixed calendar months whatever today's date is", () => {
    expect(monthRange("2024-11", 4)).toEqual(["2024-11", "2024-12", "2025-01", "2025-02"]);
    expect(months[0].month).toBe("2024-12");
    expect(months[23].month).toBe("2026-11");
  });

  it("should be reproducible from its seed and differ between seeds", () => {
    expect(createCashFlow(7, "2024-12", 24)).toEqual(months);
    expect(createCashFlow(8, "2024-12", 24)).not.toEqual(months);
  });

  it("should round every amount to ten dollars and never go below zero", () => {
    for (const month of months) {
      for (const value of [month.income, ...Object.values(month.expenses)]) {
        expect(value % 10).toBe(0);
        expect(value).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("should derive net from income less every expense category", () => {
    rows.forEach((row, index) => {
      expect(row.expenses).toBe(totalExpenses(months[index]));
      expect(row.net).toBe(row.income - row.expenses);
    });
  });

  it("should total a window and count the months that lost money", () => {
    const window = lastMonths(rows, 6);
    const totals = cashFlowTotals(window);
    expect(window).toHaveLength(6);
    expect(totals.net).toBe(totals.income - totals.expenses);
    expect(totals.negativeMonths).toBe(window.filter((row) => row.net < 0).length);
    expect(cashFlowTotals([])).toEqual({ income: 0, expenses: 0, net: 0, negativeMonths: 0 });
  });

  it("should return the whole series when asked for more months than exist", () => {
    expect(lastMonths(rows, 99)).toHaveLength(24);
    expect(lastMonths(rows, 0)).toEqual([]);
  });

  it("should find the lowest and highest month and nothing in an empty list", () => {
    const low = extremeBy(rows, (row) => row.net, "min")!;
    expect(low.value).toBe(Math.min(...rows.map((row) => row.net)));
    expect(extremeBy([], (row: { month: string }) => row.month.length, "max")).toBeNull();
  });

  it("should bridge an opening balance to a closing one through signed steps", () => {
    const quarter = months.slice(0, 3);
    const steps = waterfallSteps(5_000, quarter);
    expect(steps.map((step) => step.key)).toEqual([
      "opening",
      "income",
      "payroll",
      "rent",
      "software",
      "other",
      "closing",
    ]);
    for (let index = 1; index < steps.length - 1; index += 1) {
      expect(steps[index].start).toBe(steps[index - 1].end);
    }
    const net = cashFlowTotals(cashFlowRows(quarter)).net;
    expect(steps.at(-1)!.end).toBe(5_000 + net);
    expect(steps.filter((step) => step.kind === "decrease")).toHaveLength(4);
  });

  it("should let the running balance cross zero and keep the bars meeting", () => {
    const steps = waterfallSteps(-1_000, months.slice(0, 1));
    expect(steps[0]).toMatchObject({ kind: "total", start: 0, end: -1_000 });
    expect(steps[1].start).toBe(-1_000);
  });

  it("should carry the balance forward month by month", () => {
    const openings = openingBalances(10_000, months.slice(0, 3));
    expect(openings[0]).toBe(10_000);
    expect(openings[1]).toBe(10_000 + rows[0].net);
    expect(openings[2]).toBe(10_000 + rows[0].net + rows[1].net);
  });

  it("should list only the quarters the data covers in full", () => {
    const quarters = completeQuarters(months);
    expect(quarters[0].key).toBe("2025-Q1");
    expect(quarters.at(-1)!.key).toBe("2026-Q3");
    expect(quarters.every((quarter) => quarter.months.length === 3)).toBe(true);
  });
});

describe("cash flow chart frames", () => {
  const rows = cashFlowRows(createCashFlow(7, "2024-12", 24));

  it("should keep marks for every month and size the domain from the window only", () => {
    const frame = cashFlowFrame(rows, { mode: "bar", range: "3", visible: both });
    expect(frame.marks).toHaveLength(48);
    expect(frame.view).toMatchObject({ start: 21, end: 24, low: 0 });
    const windowMax = Math.max(...rows.slice(21).flatMap((row) => [row.income, row.expenses]));
    expect(frame.view.high).toBeGreaterThanOrEqual(windowMax);
    expect(frame.view.high).toBeLessThan(windowMax * 1.5);
  });

  it("should split each month's band between the series shown", () => {
    const frame = cashFlowFrame(rows, { mode: "bar", range: "6", visible: both });
    const [income, expenses] = frame.marks.filter((mark) => mark.index === 0);
    expect(income.slot).toBeCloseTo(expenses.slot);
    expect(expenses.offset).toBeCloseTo(income.offset + income.slot);
    const one = cashFlowFrame(rows, {
      mode: "bar",
      range: "6",
      visible: { income: true, expenses: false },
    });
    expect(one.marks.every((mark) => mark.series === "income")).toBe(true);
    expect(one.marks[0].slot).toBeCloseTo(income.slot * 2);
  });

  it("should draw net as one bar per month that can go below zero, whatever the toggles", () => {
    const settings = {
      mode: "net" as const,
      range: "12" as const,
      visible: { income: false, expenses: false },
    };
    expect(shownSeries(settings)).toEqual(["income", "expenses"]);
    const frame = cashFlowFrame(rows, settings);
    expect(frame.marks).toHaveLength(24);
    expect(frame.marks[5].y1).toBe(rows[5].net);
    expect(frame.view.low).toBeLessThanOrEqual(Math.min(0, ...rows.slice(12).map((r) => r.net)));
  });

  it("should give an empty but drawable frame when every series is hidden", () => {
    const frame = cashFlowFrame(rows, {
      mode: "line",
      range: "6",
      visible: { income: false, expenses: false },
    });
    expect(frame.marks).toEqual([]);
    expect(frame.view).toMatchObject({ low: 0, high: 1 });
  });

  it("should morph grouped bars into net bars and remove the rest once finished", () => {
    const from = cashFlowFrame(rows, { mode: "bar", range: "6", visible: both });
    const to = cashFlowFrame(rows, { mode: "net", range: "6", visible: both });
    const step = interpolateCashFrame(from, to);
    const middle = step(0.5);
    expect(middle.marks).toHaveLength(48);
    const exiting = middle.marks.find((mark) => mark.key.endsWith(":bar:expenses"))!;
    expect(exiting.opacity).toBeCloseTo(0.5);
    expect(step(1)).toEqual(to);
    expect(step(0).view).toEqual(from.view);
  });

  it("should slide the window when the range changes", () => {
    const from = cashFlowFrame(rows, { mode: "line", range: "3", visible: both });
    const to = cashFlowFrame(rows, { mode: "line", range: "12", visible: both });
    expect(interpolateCashFrame(from, to)(0.5).view.start).toBeCloseTo(16.5);
  });

  it("should put a series' points in month order", () => {
    const frame = cashFlowFrame(rows, { mode: "line", range: "6", visible: both });
    const points = seriesPoints([...frame.marks].reverse(), "income");
    expect(points.map((point) => point.index)).toEqual([...Array(24).keys()]);
  });
});

describe("scales", () => {
  it("should handle empty, constant and zero data on a linear scale", () => {
    expect(valueDomain([])).toEqual([0, 1]);
    expect(valueDomain([0, 0])).toEqual([0, 1]);
    expect(valueDomain([5, 5])).toEqual([0, 5]);
    expect(valueDomain([-3, -3])).toEqual([-3, 0]);
    expect(valueDomain([2, 9, null, Number.NaN])).toEqual([2, 9]);
    expect(valueDomain([2, 9], "linear", { includeZero: true })).toEqual([0, 9]);
    expect(valueDomain([-4, 9], "linear", { includeZero: true })).toEqual([-4, 9]);
  });

  it("should keep zeros and negatives off a log scale by flooring them", () => {
    expect(valueDomain([0, 0], "log")).toEqual([1, 10]);
    expect(valueDomain([0, 3, 4_000], "log")).toEqual([3, 4_000]);
    expect(valueDomain([0.2, 50], "log")).toEqual([1, 50]);
    expect(valueDomain([7], "log")).toEqual([7, 70]);
    expect(numericScale("log", [1, 1_000], [0, 300])(0)).toBe(0);
  });

  it("should label a wide log scale with powers of ten only", () => {
    const wide = numericScale("log", [1, 100_000], [0, 300]);
    expect(scaleTicks(wide, "log")).toEqual([1, 10, 100, 1_000, 10_000, 100_000]);
    const narrow = numericScale("log", [10, 600], [0, 300]);
    expect(scaleTicks(narrow, "log")).toEqual([10, 20, 50, 100, 200, 500, 1_000]);
    expect(scaleTicks(numericScale("linear", [0, 10], [0, 1]), "linear")).toContain(10);
  });

  it("should map a fractional window of bands and find the band under a pixel", () => {
    const scale = windowScale(18, 24, 600);
    expect(scale.bandwidth).toBe(100);
    expect(scale.x(19)).toBe(100);
    expect(windowIndexAt(scale, 250, 24)).toBe(20);
    expect(windowIndexAt(scale, -50, 24)).toBe(17);
    expect(windowIndexAt(scale, 9_999, 24)).toBe(23);
  });
});

describe("daily time series", () => {
  const points = createDailyEvents(3, { start: "2024-12-01", days: 730, gaps: [[400, 405]] });
  const extent = { start: points[0].time, end: points.at(-1)!.time + DAY_MS };

  it("should keep missing days as null and record Christmas as zero", () => {
    expect(points.slice(400, 406).every((point) => point.value === null)).toBe(true);
    const christmas = points.find(
      (point) => new Date(point.time).toISOString() === "2024-12-25T00:00:00.000Z"
    )!;
    expect(christmas.value).toBe(0);
  });

  it("should include spikes far above the usual level", () => {
    const values = points.flatMap((point) => (point.value === null ? [] : [point.value]));
    const sorted = [...values].sort((a, b) => a - b);
    expect(sorted.at(-1)!).toBeGreaterThan(sorted[Math.floor(sorted.length / 2)] * 4);
  });

  it("should average recorded days per bucket and leave an unrecorded bucket null", () => {
    const daily = aggregateDaily(points, "day");
    expect(daily).toHaveLength(730);
    expect(daily[400].mean).toBeNull();
    const weeks = aggregateDaily(points, "week");
    const gapWeek = weeks.find((week) => week.recorded < week.days && week.recorded > 0)!;
    expect(gapWeek.mean).not.toBeNull();
    const months = aggregateDaily(points, "month");
    expect(months).toHaveLength(24);
    expect(months[0].days).toBe(31);
    expect(new Date(weeks[1].start).getUTCDay()).toBe(1);
  });

  it("should report an all-missing input as null buckets, not zero", () => {
    const empty = aggregateDaily([{ time: extent.start, value: null }], "month");
    expect(empty[0]).toMatchObject({ mean: null, peak: null, recorded: 0, days: 1 });
    expect(aggregateDaily([], "week")).toEqual([]);
  });

  it("should zoom around an anchor, pan, and stay inside the data", () => {
    const window = { start: extent.start + 100 * DAY_MS, end: extent.start + 200 * DAY_MS };
    const zoomed = zoomWindow(window, 0.5, 0.5, extent, 7 * DAY_MS);
    expect(zoomed.end - zoomed.start).toBe(50 * DAY_MS);
    expect((zoomed.start + zoomed.end) / 2).toBe((window.start + window.end) / 2);
    const tight = zoomWindow(window, 0.001, 0, extent, 7 * DAY_MS);
    expect(tight.end - tight.start).toBe(7 * DAY_MS);
    const out = zoomWindow(window, 100, 0.5, extent, 7 * DAY_MS);
    expect(out).toEqual(extent);
    const panned = panWindow(window, -500 * DAY_MS, extent);
    expect(panned).toEqual({ start: extent.start, end: extent.start + 100 * DAY_MS });
    expect(clampWindow({ start: 0, end: 1 }, extent, 7 * DAY_MS).start).toBe(extent.start);
  });

  it("should move one brush edge without passing the other", () => {
    const window = { start: extent.start + 10 * DAY_MS, end: extent.start + 40 * DAY_MS };
    expect(moveEdge(window, "start", window.end, extent, 7 * DAY_MS).start).toBe(
      window.end - 7 * DAY_MS
    );
    expect(moveEdge(window, "end", extent.end * 2, extent, 7 * DAY_MS).end).toBe(extent.end);
  });

  it("should summarise a window, counting missing and zero days apart", () => {
    const window = { start: extent.start + 380 * DAY_MS, end: extent.start + 420 * DAY_MS };
    const summary = summarizeWindow(points, window);
    expect(summary.buckets).toBe(40);
    expect(summary.missingDays).toBe(6);
    expect(summary.peak!.value).toBeGreaterThan(summary.mean!);
    expect(bucketsIn(aggregateDaily(points, "day"), window)).toHaveLength(40);
    expect(summarizeWindow(points, { start: 0, end: 1 }).mean).toBeNull();
  });

  it("should suggest coarser buckets for wider windows", () => {
    expect(suggestedAggregation({ start: 0, end: 30 * DAY_MS })).toBe("day");
    expect(suggestedAggregation({ start: 0, end: 300 * DAY_MS })).toBe("week");
    expect(suggestedAggregation(extent)).toBe("month");
  });
});

describe("candles", () => {
  const candles = createCandles(11, "2026-03-02", 120);

  it("should skip weekends and keep every high and low around the body", () => {
    expect(candles).toHaveLength(120);
    for (const candle of candles) {
      const day = new Date(candle.time).getUTCDay();
      expect(day).not.toBe(0);
      expect(day).not.toBe(6);
      expect(candle.high).toBeGreaterThanOrEqual(Math.max(candle.open, candle.close));
      expect(candle.low).toBeLessThanOrEqual(Math.min(candle.open, candle.close));
      expect(candle.volume).toBeGreaterThan(0);
    }
  });

  it("should average closes only once a full window exists", () => {
    const average = movingAverage(candles, 20);
    expect(average.slice(0, 19).every((value) => value === null)).toBe(true);
    const expected = candles.slice(0, 20).reduce((sum, candle) => sum + candle.close, 0) / 20;
    expect(average[19]).toBeCloseTo(expected, 2);
    expect(movingAverage(candles.slice(0, 5), 20).every((value) => value === null)).toBe(true);
    expect(movingAverage([], 20)).toEqual([]);
  });

  it("should describe direction and change without relying on colour", () => {
    const flat = { ...candles[0], close: candles[0].open };
    expect(direction(flat)).toBe("flat");
    expect(dailyChange(candles, 0)).toBeNull();
    expect(dailyChange(candles, 1)).toBeCloseTo(
      (candles[1].close - candles[0].close) / candles[0].close
    );
    const summary = summarizeCandles(candles)!;
    expect(summary.high.high).toBe(Math.max(...candles.map((candle) => candle.high)));
    expect(summarizeCandles([])).toBeNull();
  });
});
