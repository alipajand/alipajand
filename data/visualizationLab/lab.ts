export const VISUALIZATION_LAB_SLUG = "visualization";

export const VISUALIZATION_TITLE = "Data visualization";

export const VISUALIZATION_META_TITLE = "Data visualization lab | Ali Pajand";

export const VISUALIZATION_META_DESCRIPTION =
  "Fourteen kinds of chart built with React and d3 modules: time series with zoom and brush, candlesticks, stacked areas, a waterfall, a treemap of this site's source, histograms, scatter plots, a heatmap, a Sankey of open-source contributions, a module dependency graph, the site's page tree and a canvas scatter of 250,000 points. Each one has a text summary, a data table, keyboard exploration and reduced-motion behaviour.";

export const VISUALIZATION_OVERLINE = "Playground / Lab";

export const VISUALIZATION_LEDE = [
  "Charts as interface code: d3 modules do the arithmetic (scales, stacks, bins, layouts) and React owns every element on the page, so a chart renders on the server, hydrates without a second owner of the DOM, and follows the site's themes and motion settings.",
  "Each chart states where its data comes from. The treemap, the Sankey, the dependency graph and the page tree read this site's own source, contribution snapshot and sitemap when the page is built. Every other dataset is generated from a fixed seed and labelled simulated: the financial figures belong to a fictional studio, and the prices to a ticker that does not exist.",
];

export const TIME_SECTION = {
  id: "time-series",
  title: "Time series",
  lede: [
    "Values over time, where the hard parts are the edges of the data: partial periods, missing days, zeros on a log scale, and keeping each point recognisable while the range changes.",
  ],
};

export const COMPOSITION_SECTION = {
  id: "parts-of-a-whole",
  title: "Parts of a whole",
  lede: [
    "How a total breaks down: by category over time, as a running balance, and as nested rectangles. Shape and texture carry the categories as well as shade, since the palette is greyscale by design.",
  ],
};

export const DISTRIBUTION_SECTION = {
  id: "distribution",
  title: "Distribution and correlation",
  lede: [
    "How values spread and how two of them move together. Each of these charts can mislead with the wrong default, such as bins that hide a second peak, a fit pulled by four points, or a colour ramp with no printed scale, so the controls expose the defaults.",
  ],
};

export const STRUCTURE_SECTION = {
  id: "structure",
  title: "Flows and structure",
  lede: [
    "Networks and hierarchies built from this site's own data. A node-link drawing is hard to read without a pointer, so each one is paired with the keyboard pattern that fits its shape: a listbox for a set of nodes, a tree view for a hierarchy.",
  ],
};

export const SCALE_SECTION = {
  id: "scale",
  title: "Rendering at scale",
  lede: [
    "SVG gives every mark an element, which is what makes it accessible and easy to style, and also what stops it scaling. Past a few thousand marks the drawing moves to a canvas, and the accessible version moves to aggregates and a nearest-point readout.",
  ],
};

export const METHOD_SECTION = {
  id: "how-the-charts-are-built",
  title: "How the charts are built",
  lede: ["The rules every chart on this page follows, and where each part of the work happens."],
};

export const SIMULATED_SOURCE = "generated from a fixed seed in this page's source";
export const BUILD_SOURCE = "read from this site's repository when the page was built";

export const formatNumber = (value: number, digits = 0): string =>
  value.toLocaleString("en-CA", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const formatCad = (value: number): string =>
  `${value < 0 ? "−" : ""}$${formatNumber(Math.abs(value))}`;

export const formatSignedCad = (value: number): string =>
  `${value >= 0 ? "+" : "−"}$${formatNumber(Math.abs(value))}`;

export const formatPercent = (fraction: number, digits = 1): string =>
  `${fraction < 0 ? "−" : ""}${formatNumber(Math.abs(fraction) * 100, digits)}%`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** `2026-03` as "Mar 2026" (or "March 2026"). */
export const formatMonthKey = (key: string, long = false): string => {
  const month = Number(key.slice(5, 7)) - 1;
  return `${(long ? MONTHS_LONG : MONTHS)[month]} ${key.slice(0, 4)}`;
};

/** A UTC timestamp as "3 Mar 2026". */
export const formatDay = (time: number): string => {
  const date = new Date(time);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

export const formatMonthOfTime = (time: number): string => {
  const date = new Date(time);
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
};

const trimmed = (value: number, digits: number): string =>
  value.toLocaleString("en-CA", { maximumFractionDigits: digits });

/** Short axis labels: 1.2k, 5k, 45k, 3.1M. */
export const formatCompact = (value: number): string => {
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  if (abs >= 1_000_000) return `${sign}${trimmed(abs / 1_000_000, abs >= 10_000_000 ? 0 : 1)}M`;
  if (abs >= 1_000) return `${sign}${trimmed(abs / 1_000, abs >= 10_000 ? 0 : 1)}k`;
  return `${sign}${trimmed(abs, abs < 10 ? 1 : 0)}`;
};

export const META_LABELS = {
  source: "Source",
  units: "Units",
  range: "Range",
  aggregation: "Aggregation",
  limitations: "Limitations",
};

export const COMMON = {
  table: "Show the data as a table",
  copyCsv: "Copy as CSV",
  copied: "Copied",
  downloadCsv: "Download CSV",
  copiedAnnouncement: (rows: number) => `Copied ${rows} ${rows === 1 ? "row" : "rows"} as CSV.`,
  copyFailed: "The clipboard is not available here; use Download CSV instead.",
  reset: "Reset",
  series: "Series",
  view: "View",
  scale: "Scale",
  scaleLabels: { linear: "Linear", log: "Log" },
  scaleAnnouncement: (scale: string) => `${scale} scale.`,
  evidenceHeading: "How it is built",
  evidenceLabels: {
    why: "Why this chart",
    transform: "Transformation",
    rendering: "Rendering",
    cost: "Cost",
    access: "Accessibility",
  },
  excerpt: (file: string) => `Code excerpt: ${file}`,
  explore: (chart: string) => `Explore ${chart}`,
  exploreHint: "Arrow keys move one step, Page Up and Page Down a tenth, Home and End to the ends.",
  empty: "Nothing to show: every series is hidden.",
  noData: "No data",
};

export interface ChartEvidence {
  why: string;
  transform: string;
  rendering: string;
  cost: string;
  access: string;
  /** Model file and exported name for the code excerpt read at build time. */
  excerpt?: { file: string; name: string };
}

export interface ExperimentCopy {
  id: string;
  title: string;
  summary: string;
  evidence: ChartEvidence;
}
