import type { ListStrategy } from "features/playground/performance/model/virtualization";

export const LIST_EXPERIMENT = {
  id: "list-virtualization",
  title: "Rendering 100 to 100,000 rows",
  summary:
    "Pick a size and a strategy, then run it. Each trial unmounts the list and renders it again; the update test changes a value every visible row reads; the scroll test moves the list for about a second and records every frame.",
  evidenceSource: "performance.now() and frame callbacks in your browser",
  notes: [
    "A full render's cost grows with the row count: more elements to create, style and lay out, and more memory held for rows nobody can see. The lab stops at 10,000 rows because past that a single render can freeze a tab for seconds.",
    "Pagination keeps every page cheap and is the most accessible option: rows stay in the document in order, and find-in-page, screen readers and printing see a complete page. The cost is extra clicks.",
    "A window renders only what fits in the viewport plus a few rows either side, so 100,000 rows cost the same as 1,000. The trade-offs are real: find-in-page cannot see unrendered rows, rows need a known height, and screen readers need aria-rowcount and aria-rowindex to report where they are.",
    "Windowing is the wrong default below a few hundred rows. Measure first: if a full render of the real list fits the frame budget, the simpler list wins.",
  ],
};

export const LIST_STRATEGY_LABELS: Record<ListStrategy, string> = {
  full: "Every row",
  paged: "Pages of 50",
  windowed: "Window",
};

export const LIST_STRATEGY_DESCRIPTIONS: Record<ListStrategy, string> = {
  full: "Renders all rows at once. Up to 10,000.",
  paged: "Renders one page and a pager.",
  windowed: "Renders the rows in view, positioned in a tall scroller.",
};

export const LIST_COPY = {
  size: "Rows",
  strategy: "Strategy",
  run: "Run render trials",
  update: "Run update trials",
  scroll: "Measure scrolling",
  scrollPaged: "Scrolling applies to the full and windowed lists.",
  tooMany: "Rendering more than 10,000 rows at once can freeze the tab, so this lab stops there.",
  listLabel: (count: string) => `Synthetic records, ${count} rows`,
  columns: { id: "No.", title: "Item", vendor: "Vendor", amount: "Amount" },
  pager: "List pages",
  domCaption: "Elements inside the list",
  domMeasured: (count: string, model: string) => `${count} measured · ${model} expected`,
  heap: (mb: string) => `${mb} MB of JavaScript heap after the last render (coarse, Chromium only)`,
  heapUnsupported: "Heap size is not reported by this browser.",
  renderMetric: "Render, update to next frame",
  updateMetric: "Update every rendered row, to next frame",
  scrollMetric: "Frame interval while scrolling",
  scrollSummary: (fps: string, dropped: number, long: number) =>
    `${fps} frames per second · ${dropped} dropped · ${long} over 50 ms`,
  runLabel: (strategy: string, rows: string) => `${strategy}, ${rows} rows`,
  compareCaption: "Median render time for each run this visit",
  previewCaption: "The first rows, rendered on the server",
  announce: (label: string, median: string) => `${label}: median ${median}.`,
  modelCaption: "Rows and list elements each strategy renders",
  modelHeaders: { rows: "Rows", full: "Every row", paged: "Pages of 50", windowed: "Window" },
  refused: "refused",
};
