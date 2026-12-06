import type { Summary } from "features/playground/performance/model/stats";

export interface BenchmarkEnvironment {
  browser: string;
  platform: string;
  cores: number | null;
  /** Approximate device memory in GB, where the browser reports it (Chromium only). */
  memoryGb: number | null;
  reducedMotion: boolean;
}

export interface BenchmarkResult {
  id: number;
  experiment: string;
  /** What was run, such as "Windowed, 50,000 rows". */
  label: string;
  metric: string;
  unit: string;
  warmUp: number;
  samples: readonly number[];
  summary: Summary | null;
  /** ISO time the run finished, so an export can be matched to a session. */
  finishedAt: string;
  environment: BenchmarkEnvironment;
  note?: string;
}

const CSV_COLUMNS = [
  "experiment",
  "label",
  "metric",
  "unit",
  "samples",
  "warm_up_excluded",
  "median",
  "p95",
  "min",
  "max",
  "browser",
  "platform",
  "cores",
  "finished_at",
  "note",
] as const;

/** RFC 4180 quoting: wrap in quotes when the value has a comma, quote or line break. */
export const csvCell = (value: string | number | null | undefined): string => {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const round = (value: number | undefined) =>
  value === undefined ? "" : String(Math.round(value * 100) / 100);

export const resultsToCsv = (results: readonly BenchmarkResult[]): string =>
  [
    CSV_COLUMNS.join(","),
    ...results.map((result) =>
      [
        result.experiment,
        result.label,
        result.metric,
        result.unit,
        result.summary?.count ?? 0,
        result.warmUp,
        round(result.summary?.median),
        round(result.summary?.p95),
        round(result.summary?.min),
        round(result.summary?.max),
        result.environment.browser,
        result.environment.platform,
        result.environment.cores ?? "",
        result.finishedAt,
        result.note ?? "",
      ]
        .map(csvCell)
        .join(",")
    ),
  ].join("\r\n");

export const resultsToJson = (results: readonly BenchmarkResult[], exportedAt: string): string =>
  JSON.stringify(
    {
      source: "alipajand.com/playground/performance",
      exportedAt,
      note: "Measured in the visitor's browser. Each result lists its environment, trial count and the warm-up trials excluded.",
      results,
    },
    null,
    2
  );
