import {
  type ExperimentCopy,
  formatCad,
  formatDay,
  formatMonthKey,
  formatNumber,
  formatPercent,
  formatSignedCad,
} from "data/visualizationLab/lab";
import type {
  CashFlowMode,
  CashFlowRange,
  CashFlowSettings,
} from "features/playground/visualization/model/cashFlowChart";
import type { Aggregation } from "features/playground/visualization/model/timeSeries";

export const CASH_FLOW_DATA = { seed: 2_026, first: "2024-12", months: 24 } as const;

export const CASH_FLOW_DEFAULTS: CashFlowSettings = {
  mode: "line",
  range: "12",
  visible: { income: true, expenses: true },
};

export const CASH_FLOW_EXPERIMENT: ExperimentCopy = {
  id: "financial-time-series",
  title: "Financial time series",
  summary:
    "Two years of monthly income and expenses for a fictional studio. Switch between lines, grouped bars and net cash flow, change the range, hide a series, and copy what is shown as CSV. Each month keeps its identity through every change, so the eye can follow it.",
  evidence: {
    why: "Lines show the trend of two series against each other; grouped bars make one month's pair easy to compare; net bars answer the question the other two only imply, which months lost money.",
    transform:
      "Expenses are the sum of four categories per month. Net is income less expenses. The range keeps the last 3, 6 or 12 months, and the vertical scale is fitted to the months in view, always from zero.",
    rendering:
      "SVG drawn by React. The chart is described in data space (month index, value) and projected on every frame, so a change of range animates by moving the window and domain rather than by tweening pixels, and the axis and the bars cannot drift apart.",
    cost: "48 marks at most, recomputed per animation frame: negligible. A transition lasts 400 ms and is skipped entirely with reduced motion or paused motion.",
    access:
      "The plot is one image named by the title and described by a generated summary. Exploring is an ARIA slider over the months whose value text reads every series; series differ by dash, marker and texture as well as shade; losses are hatched and signed.",
    excerpt: { file: "cashFlowChart.ts", name: "cashFlowFrame" },
  },
};

export const CASH_FLOW_MODE_LABELS: Record<CashFlowMode, string> = {
  line: "Lines",
  bar: "Bars",
  net: "Net cash flow",
};

export const CASH_FLOW_RANGE_LABELS: Record<CashFlowRange, string> = {
  "3": "3 months",
  "6": "6 months",
  "12": "12 months",
};

export const CASH_SERIES_LABELS = { income: "Income", expenses: "Expenses" } as const;

export const CASH_FLOW_COPY = {
  mode: "Chart",
  range: "Range",
  series: "Series",
  chart: "income and expenses by month",
  gain: "Net gain",
  loss: "Net loss",
  totals: "Totals for the months shown",
  income: "Income",
  expenses: "Expenses",
  net: "Net",
  lossMonths: "Months with a loss",
  axis: "CAD",
  tableCaption: (months: number) => `Income, expenses and net by month, last ${months} months`,
  headers: ["Month", "Income (CAD)", "Expenses (CAD)", "Net (CAD)"],
  csvHeader: ["month", "income_cad", "expenses_cad", "net_cad"],
  fileName: (months: number) => `studio-cash-flow-${months}-months.csv`,
  point: (month: string, parts: readonly string[]) =>
    `${formatMonthKey(month, true)}: ${parts.join(", ")}`,
  value: (label: string, value: number) => `${label.toLowerCase()} ${formatCad(value)}`,
  netValue: (value: number) => `net ${formatSignedCad(value)}`,
  summary: (
    months: number,
    first: string,
    last: string,
    totals: { income: number; expenses: number; net: number; negativeMonths: number },
    weakest: { month: string; value: number } | null
  ) =>
    [
      `From ${formatMonthKey(first)} to ${formatMonthKey(last)} (${months} months), income totalled ${formatCad(totals.income)} and expenses ${formatCad(totals.expenses)}, a net of ${formatSignedCad(totals.net)}.`,
      totals.negativeMonths
        ? `${totals.negativeMonths} of the ${months} months lost money${weakest ? `; the weakest was ${formatMonthKey(weakest.month)} at ${formatSignedCad(weakest.value)}` : ""}.`
        : "No month in the range lost money.",
    ].join(" "),
  meta: (first: string, last: string, months: number, total: number) => ({
    source:
      "Simulated: a fictional studio's books, generated from a fixed seed. Not the finances of Ali Pajand or of any real business.",
    units: "Canadian dollars per calendar month, rounded to the nearest $10.",
    range: `${formatMonthKey(first)} to ${formatMonthKey(last)}: ${months} of ${total} months.`,
    aggregation:
      "One value per month. Expenses are the sum of payroll, rent, software and other costs.",
    limitations:
      "No taxes, transfers, accruals or invoices paid late: cash in and cash out by month only.",
  }),
  announce: (mode: string, range: string, summary: string) => `${mode}, ${range}. ${summary}`,
};

export const DAILY_DATA = {
  seed: 314,
  start: "2024-12-01",
  days: 730,
  gaps: [[418, 425]] as [number, number][],
} as const;

export const OVERVIEW_EXPERIMENT: ExperimentCopy = {
  id: "zoom-pan-brush",
  title: "Zoom, pan and brush",
  summary:
    "Two years of daily events for a fictional service. Brush a range on the overview, or zoom and pan the detail with a pinch, a drag or the buttons. Daily, weekly and monthly averages, a linear or log scale, and a gap where nothing was recorded.",
  evidence: {
    why: "Overview and detail is the standard answer to a series too long to read at one resolution: the overview keeps the context, the brush chooses what the detail shows.",
    transform:
      "Days are grouped into calendar weeks (Monday first) or months with d3-time, and each bucket shows the mean per recorded day, so a partial week or month at the edge does not read as a drop. Days with no record stay empty instead of becoming zero.",
    rendering:
      "SVG paths from d3-shape with gaps where values are missing. The window is a pair of timestamps held in React state; Ctrl or Command with the wheel zooms around the pointer, a drag pans, and the brush handles are sliders.",
    cost: "The overview draws weekly averages, about 105 points. The detail draws at most 730, and the automatic setting keeps it to a few hundred by switching to a coarser average as the window widens.",
    access:
      "The two brush handles are ARIA sliders with dates as their values, so the range can be set exactly from the keyboard. Zoom and pan have buttons. The detail has the same slider explorer as the other series.",
    excerpt: { file: "timeSeries.ts", name: "aggregateDaily" },
  },
};

export const AGGREGATION_LABELS: Record<Aggregation | "auto", string> = {
  auto: "Automatic",
  day: "Daily",
  week: "Weekly",
  month: "Monthly",
};

export const OVERVIEW_COPY = {
  aggregation: "Average",
  scale: "Scale",
  chart: "daily events",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  panLeft: "Earlier",
  panRight: "Later",
  showAll: "Show all",
  brushStart: "Start of the range",
  brushEnd: "End of the range",
  overview: "Overview of the whole series; drag the shaded range or its edges",
  gestures:
    "Drag the chart to pan; hold Ctrl or Command and scroll, or pinch, to zoom. On the overview, drag to choose a new range.",
  missing: "No data recorded",
  axis: "Events per day",
  point: (
    start: number,
    end: number,
    aggregation: Aggregation,
    value: number | null,
    recorded: number,
    days: number
  ) =>
    `${aggregation === "day" ? formatDay(start) : `${formatDay(start)} to ${formatDay(end - 86_400_000)}`}: ${
      value === null
        ? "no data recorded"
        : `${formatNumber(value, aggregation === "day" ? 0 : 1)} events per day`
    }${aggregation !== "day" && value !== null && recorded < days ? ` (${recorded} of ${days} days recorded)` : ""}`,
  summary: (
    start: number,
    end: number,
    mean: number | null,
    peak: { start: number; value: number } | null,
    missing: number,
    zeros: number
  ) =>
    [
      `From ${formatDay(start)} to ${formatDay(end - 86_400_000)} the service averaged ${mean === null ? "no recorded" : formatNumber(mean)} events a day.`,
      peak ? `The busiest day was ${formatDay(peak.start)} with ${formatNumber(peak.value)}.` : "",
      missing ? `${missing} ${missing === 1 ? "day has" : "days have"} no data.` : "",
      zeros
        ? `${zeros} ${zeros === 1 ? "day" : "days"} recorded zero, which a log scale draws on its floor.`
        : "",
    ]
      .filter(Boolean)
      .join(" "),
  tableCaption: (aggregation: string) =>
    `${aggregation} average events per day in the selected range`,
  headers: ["Period", "Events per day", "Days recorded"],
  csvHeader: ["period_start", "events_per_day", "days_recorded", "days_in_period"],
  fileName: "daily-events.csv",
  range: (start: number, end: number, days: number) =>
    `${formatDay(start)} to ${formatDay(end - 86_400_000)} (${formatNumber(days)} days)`,
  meta: (aggregation: string, range: string) => ({
    source: "Simulated: daily event counts for a fictional service, generated from a fixed seed.",
    units: "Events per day. Weekly and monthly views show the mean per recorded day.",
    range,
    aggregation: `${aggregation}. Weeks start on Monday; months are calendar months in UTC.`,
    limitations:
      "Eight days in early 2026 have no data and are drawn as a gap. Zero days exist (25 December); a log scale cannot place them and draws them on its floor.",
  }),
  announce: (range: string, aggregation: string) =>
    `Showing ${range}, ${aggregation.toLowerCase()}.`,
};

export const CANDLE_DATA = { seed: 1_729, start: "2026-03-02", sessions: 130 } as const;

export const CANDLE_RANGES = ["1", "3", "6"] as const;
export type CandleRange = (typeof CANDLE_RANGES)[number];

export const CANDLE_EXPERIMENT: ExperimentCopy = {
  id: "candlestick",
  title: "Candlestick and volume",
  summary:
    "Six months of daily prices for a ticker that does not exist, with volume underneath and an optional 20-day moving average. Up and down days differ by shape, hollow or filled, and not by colour.",
  evidence: {
    why: "A candle shows four prices per day (open, high, low, close) in one mark, which a line of closes cannot. Volume on a shared time axis below shows which moves had weight behind them.",
    transform:
      "A seeded random walk in percentage terms, with wicks beyond the body and more volume on bigger moves. The moving average is a running sum over 20 closes and is empty until 20 sessions exist.",
    rendering:
      "SVG from React: one line and one rectangle per session, positioned on a band scale over trading days, so weekends leave no gaps. The price axis is fitted to the lows and highs in view.",
    cost: "At most 130 sessions with three elements each (wick, body and volume bar), under 400 in all, redrawn on every frame of a range change.",
    access:
      "Rising days are hollow, falling days filled, as on paper charts; the value text for each session states open, high, low, close, the change from the previous close and the volume in words.",
    excerpt: { file: "candles.ts", name: "movingAverage" },
  },
};

/** Trading sessions in each range, about 21 a month. */
export const CANDLE_RANGE_SESSIONS: Record<CandleRange, number> = { "1": 21, "3": 63, "6": 130 };

export const CANDLE_DEFAULTS = { range: "3" as CandleRange, average: true };

export const CANDLE_RANGE_LABELS: Record<CandleRange, string> = {
  "1": "1 month",
  "3": "3 months",
  "6": "6 months",
};

export const CANDLE_COPY = {
  range: "Range",
  average: "20-day moving average",
  chart: "daily prices",
  legend: "Marks",
  up: "Rising day (hollow)",
  down: "Falling day (filled)",
  averageLegend: "20-day average",
  volume: "Volume",
  price: "Price (fictional units)",
  point: (
    time: number,
    candle: { open: number; high: number; low: number; close: number; volume: number },
    change: number | null,
    average: number | null
  ) =>
    `${formatDay(time)}: open ${formatNumber(candle.open, 2)}, high ${formatNumber(candle.high, 2)}, low ${formatNumber(candle.low, 2)}, close ${formatNumber(candle.close, 2)}${
      change === null
        ? ""
        : `, ${change >= 0 ? "up" : "down"} ${formatPercent(Math.abs(change))} on the day`
    }, volume ${formatNumber(candle.volume)}${average === null ? "" : `, 20-day average ${formatNumber(average, 2)}`}`,
  summary: (
    sessions: number,
    first: number,
    last: number,
    change: number,
    high: { time: number; high: number },
    low: { time: number; low: number },
    upDays: number
  ) =>
    `Over ${sessions} sessions from ${formatDay(first)} to ${formatDay(last)} the fictional price ${change >= 0 ? "rose" : "fell"} ${formatPercent(Math.abs(change))}. It peaked at ${formatNumber(high.high, 2)} on ${formatDay(high.time)} and bottomed at ${formatNumber(low.low, 2)} on ${formatDay(low.time)}; ${upDays} sessions closed higher than they opened.`,
  tableCaption: (sessions: number) =>
    `Daily open, high, low, close and volume, last ${sessions} sessions`,
  headers: ["Date", "Open", "High", "Low", "Close", "Volume", "20-day average"],
  csvHeader: ["date", "open", "high", "low", "close", "volume", "ma20"],
  fileName: "fictional-ticker.csv",
  meta: (range: string) => ({
    source:
      "Simulated: a seeded random walk for a fictional ticker. Not market data, not a security that exists, and not advice of any kind.",
    units: "Prices in arbitrary units with two decimals; volume in shares.",
    range,
    aggregation: "One candle per trading day; weekends are skipped.",
    limitations: "No dividends, splits, holidays or after-hours trading.",
  }),
};
