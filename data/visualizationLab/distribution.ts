import { type ExperimentCopy, formatNumber, formatPercent } from "data/visualizationLab/lab";
import type { BinRule, ScatterGroup } from "features/playground/visualization/model/distribution";
import type { BucketHours, RowOrder } from "features/playground/visualization/model/heatmap";

export const HISTOGRAM_SEED = 4_242;
export const HISTOGRAM_SIZES = ["200", "2000", "20000", "100000"] as const;
export type HistogramSize = (typeof HISTOGRAM_SIZES)[number];

export const HISTOGRAM_EXPERIMENT: ExperimentCopy = {
  id: "histogram",
  title: "Histogram",
  summary:
    "Response times for a fictional API: a fast majority, a slower second group and a long tail. Change the binning rule, the sample size and the scale, or draw a new sample, and watch which settings hide the second peak.",
  evidence: {
    why: "A histogram shows the shape of a distribution that an average hides: here, two groups of requests and a tail that a mean of all three describes badly. Percentile markers tie the shape to the numbers a service is judged by.",
    transform:
      "Samples are drawn from a seeded mixture of three log-normal distributions. d3-array picks the bin count with Sturges', Scott's or the Freedman–Diaconis rule and bins the values; on a log scale the bins are equal in log space, and values at or below zero, which have no logarithm, are counted and left out.",
    rendering:
      "SVG rectangles keyed by bin, so a change of rule, scale or sample moves the bars that persist and grows or shrinks the rest. 100,000 samples are binned in a few milliseconds; at most 120 bars are drawn.",
    cost: "Generating, sorting and binning happen once per sample, not per frame; the largest sample is 100,000 values. The drawing never has more than 120 bars.",
    access:
      "The explorer steps through the bins and reads each range, count and share. Median, 95th and 99th percentiles are printed above the chart and labelled on it, not only drawn as lines.",
    excerpt: { file: "distribution.ts", name: "histogram" },
  },
};

export const BIN_RULE_LABELS: Record<BinRule, string> = {
  sturges: "Sturges",
  scott: "Scott",
  "freedman-diaconis": "Freedman–Diaconis",
  fixed: "Fixed",
};

export const HISTOGRAM_SIZE_LABELS: Record<HistogramSize, string> = {
  "200": "200",
  "2000": "2,000",
  "20000": "20,000",
  "100000": "100,000",
};

const ms = (value: number) => `${formatNumber(value, value < 10 ? 1 : 0)} ms`;

export const HISTOGRAM_COPY = {
  rule: "Bins",
  size: "Sample size",
  scale: "Scale",
  bins: "Number of bins",
  reseed: "Draw a new sample",
  chart: "response time bins",
  axis: "Requests",
  xAxis: "Response time (ms)",
  median: "Median",
  p95: "95th",
  p99: "99th",
  mean: "Mean",
  metrics: "Summary of the sample",
  bin: (from: number, to: number, count: number, share: number) =>
    `${ms(from)} to ${ms(to)}: ${formatNumber(count)} ${count === 1 ? "request" : "requests"} (${formatPercent(share)})`,
  summary: (
    count: number,
    bins: number,
    rule: string,
    median: number,
    p95: number,
    p99: number,
    peak: { from: number; to: number } | null
  ) =>
    `${formatNumber(count)} requests in ${bins} bins (${rule}). Half finished within ${ms(median)}, 95% within ${ms(p95)} and 99% within ${ms(p99)}.${
      peak ? ` The tallest bin is ${ms(peak.from)} to ${ms(peak.to)}.` : ""
    }`,
  excluded: (count: number) =>
    count ? `${formatNumber(count)} values at or below zero are left out of the log scale.` : "",
  tableCaption: (bins: number) => `Requests per bin, ${bins} bins`,
  headers: ["Range (ms)", "Requests", "Share"],
  csvHeader: ["from_ms", "to_ms", "requests", "share"],
  fileName: "response-time-bins.csv",
  meta: (count: number, seed: number) => ({
    source: `Simulated: ${formatNumber(count)} draws from a seeded mixture of three log-normal distributions (seed ${seed}). Not measurements of a real service.`,
    units: "Milliseconds per request; bars count requests.",
    range: "One sample; no time dimension.",
    aggregation:
      "Counts per bin. Percentiles are computed from the sorted sample, not from the bins.",
    limitations:
      "Real latency has a floor and a timeout that this mixture does not model; the number of bins is capped at 120.",
  }),
};

export const SCATTER_SEED = 77;
export const SCATTER_COUNT = 240;
export const SCATTER_NOISE = ["low", "medium", "high"] as const;
export type ScatterNoise = (typeof SCATTER_NOISE)[number];
export const SCATTER_NOISE_VALUES: Record<ScatterNoise, number> = {
  low: 0.25,
  medium: 0.55,
  high: 0.95,
};

export const SCATTER_EXPERIMENT: ExperimentCopy = {
  id: "scatter",
  title: "Scatter plot with a fit",
  summary:
    "Page weight against load time for invented pages in three groups. Add noise or four outliers and watch the least-squares line and r move; brush a range of page weights to list and export the pages in it.",
  evidence: {
    why: "A scatter plot is the honest way to show two measures per item, and a fitted line with its r makes the relationship concrete. The outlier toggle shows how few points it takes to move a least-squares fit.",
    transform:
      "Points are generated around one slope with seeded noise. The fit is ordinary least squares computed in the model, with Pearson's r; the brush filters points by page weight.",
    rendering:
      "SVG markers keyed by page, so a change of noise moves each point to its new place, and the fit line animates by its slope and intercept. Groups differ by marker shape.",
    cost: "244 points at most: well within what SVG draws and hit-tests comfortably.",
    access:
      "The point explorer steps through pages in order of weight and reads each one. The brush edges are sliders labelled in kilobytes, and the selection is a table that can be copied.",
    excerpt: { file: "distribution.ts", name: "leastSquares" },
  },
};

export const SCATTER_GROUP_LABELS: Record<ScatterGroup, string> = {
  a: "Articles",
  b: "Product pages",
  c: "Dashboards",
};

export const SCATTER_COPY = {
  noise: "Noise",
  noiseLabels: { low: "Low", medium: "Medium", high: "High" } as Record<ScatterNoise, string>,
  outliers: "Add four outliers",
  fit: "Show the fitted line",
  groups: "Page types",
  chart: "pages by weight",
  brush: "Page weight range for the selection",
  brushStart: "Lightest page weight selected",
  brushEnd: "Heaviest page weight selected",
  xAxis: "Page weight (KB)",
  axis: "Load time (s)",
  kb: (value: number) => `${formatNumber(value)} KB`,
  point: (id: number, group: string, x: number, y: number, outlier: boolean) =>
    `Page ${id + 1}, ${group.toLowerCase()}${outlier ? ", outlier" : ""}: ${formatNumber(x)} KB, ${formatNumber(y, 2)} s`,
  fitText: (slope: number, intercept: number, r: number, n: number) =>
    `Fit over ${n} pages: load time is about ${formatNumber(intercept, 2)} s plus ${formatNumber(slope * 100, 3)} s per 100 KB; r = ${formatNumber(r, 2)}.`,
  summary: (n: number, r: number | null, slope: number | null, outliers: boolean) =>
    `${n} pages${outliers ? ", four of them outliers," : ""} plotted by weight and load time.${
      r === null || slope === null
        ? ""
        : ` Heavier pages load more slowly: each extra 100 KB adds about ${formatNumber(slope * 100, 2)} s, and r is ${formatNumber(r, 2)}.`
    }`,
  selection: (count: number, from: number, to: number, mean: number | null) =>
    `${count} ${count === 1 ? "page" : "pages"} between ${formatNumber(from)} and ${formatNumber(to)} KB${
      mean === null ? "." : `, loading in ${formatNumber(mean, 2)} s on average.`
    }`,
  selectionCaption: "Pages in the selected weight range",
  headers: ["Page", "Type", "Weight (KB)", "Load time (s)"],
  csvHeader: ["page", "type", "weight_kb", "load_s", "outlier"],
  fileName: "selected-pages.csv",
  meta: (noise: string) => ({
    source:
      "Simulated: invented pages generated from a fixed seed. Not measurements of this site or any other.",
    units: "Kilobytes transferred and seconds to load.",
    range: `240 pages, plus four outliers when they are on. Noise: ${noise.toLowerCase()}.`,
    aggregation: "None: one point per page.",
    limitations:
      "A straight line is the only model fitted; r measures how well a line fits, not whether weight causes slowness.",
  }),
};

export const HEATMAP_SEED = 909;

export const HEATMAP_EXPERIMENT: ExperimentCopy = {
  id: "heatmap",
  title: "Heatmap",
  summary:
    "Errors by weekday and hour for a fictional service over four weeks, as a grid you can move through cell by cell. Group the hours, sort the days by total, print the values, and find the hour with no data.",
  evidence: {
    why: "A heatmap shows a two-way pattern (busy hours, a recurring spike) that would take a line per weekday to show otherwise. It is poor at exact values, so the values can be printed and every cell reads its number.",
    transform:
      "Four invented weeks are summed into a 7 × 24 matrix. Hours are summed into 3- or 6-hour buckets on request; a bucket is empty only if every hour in it is. Shades use equal-width thresholds from zero to the maximum, printed in the legend.",
    rendering:
      "An HTML table, not SVG: the grid is already tabular, a table gives screen readers row and column headers for free, and CSS paints each cell from the sequential palette.",
    cost: "168 cells at most, re-bucketed and re-sorted on each change; no animation.",
    access:
      "The table is an ARIA grid with one tab stop: arrows move between cells, Home and End go to the ends of a row, Ctrl+Home and Ctrl+End to the corners. Each cell reads its value with its day and hour headers; the empty cell says no data and is hatched.",
    excerpt: { file: "heatmap.ts", name: "shadeThresholds" },
  },
};

export const WEEKDAY_LABELS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const BUCKET_LABELS: Record<BucketHours, string> = {
  "1": "1 hour",
  "3": "3 hours",
  "6": "6 hours",
};

export const ROW_ORDER_LABELS: Record<RowOrder, string> = {
  weekday: "Weekday",
  total: "Busiest first",
};

const hour = (value: number) => `${String(value).padStart(2, "0")}:00`;

export const HEATMAP_COPY = {
  bucket: "Group hours",
  order: "Order days",
  values: "Print the values",
  grid: "Errors by weekday and hour",
  legend: "Errors per cell",
  noData: "No data",
  hours: (start: number, size: number) =>
    size === 1 ? hour(start) : `${hour(start)}–${hour(start + size)}`,
  cell: (day: string, hours: string, value: number | null) =>
    value === null ? `${day} ${hours}: no data` : `${day} ${hours}: ${formatNumber(value)} errors`,
  summary: (
    total: number,
    peak: { day: string; hours: string; value: number } | null,
    busiest: string,
    quietest: string,
    missing: number
  ) =>
    `${formatNumber(total)} errors over four weeks. ${
      peak ? `The worst cell is ${peak.day} ${peak.hours} with ${formatNumber(peak.value)}.` : ""
    } ${busiest} has the most errors and ${quietest} the fewest.${
      missing ? ` ${missing} ${missing === 1 ? "cell has" : "cells have"} no data.` : ""
    }`,
  range: (from: number, to: number) => `${formatNumber(from)}–${formatNumber(to)}`,
  tableCaption: "Errors by weekday and hour, one row per cell",
  headers: ["Day", "Hours", "Errors"],
  csvHeader: ["weekday", "hours", "errors"],
  fileName: "errors-by-hour.csv",
  meta: (bucket: string) => ({
    source:
      "Simulated: invented error counts for a fictional service, generated from a fixed seed.",
    units: "Errors summed over four weeks for each weekday and hour, in UTC.",
    range: "Four weeks, Monday to Sunday, 00:00 to 24:00.",
    aggregation: `Sum per cell; hours grouped by ${bucket.toLowerCase()}.`,
    limitations:
      "Sunday 03:00 has no data because the invented collector was down; it is shown as empty, not zero.",
  }),
};
