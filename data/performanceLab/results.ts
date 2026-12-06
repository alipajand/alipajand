export const RESULTS_EXPERIMENT = {
  id: "session-results",
  title: "Results from this visit",
  summary:
    "Each measured run adds a row here. Download them as JSON, with every sample and the device details, or as CSV for a spreadsheet.",
  evidenceSource: "collected from the runs above",
  notes: [
    "Results stay in this tab's memory. Reloading the page clears them, and nothing is sent to a server.",
    "Compare runs from the same visit on the same device. Other tabs, battery saving, thermal throttling and extensions all move the numbers.",
  ],
};

export const RESULTS_COPY = {
  empty: "No measured runs yet. Results appear here as you run the experiments above.",
  caption: "Measured runs this visit",
  headers: {
    experiment: "Experiment",
    run: "Run",
    metric: "Metric",
    count: "Trials",
    median: "Median",
    p95: "p95",
    range: "Min to max",
    device: "Browser",
  },
  downloadJson: "Download JSON",
  downloadCsv: "Download CSV",
  clear: "Clear results",
  cleared: "Results cleared.",
  fileName: (extension: string) => `performance-lab-results.${extension}`,
  noJs: "Results need JavaScript: they are collected in your browser as experiments run.",
  count: (count: number) => `${count} ${count === 1 ? "run" : "runs"}`,
};
