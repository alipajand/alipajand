import type { EntryType, Rating, ResourceKind } from "features/playground/performance/model/vitals";

export const DEVICE_EXPERIMENT = {
  id: "this-device",
  title: "Your browser and what it can measure",
  summary:
    "Read from your browser when this panel loads. Every measured result on the page carries these details, because a number from one device says little about another.",
  evidenceSource: "read from browser APIs on this device",
  notes: [
    "Core count and device memory are what the browser chooses to report. Device memory is Chromium-only and rounded to protect privacy.",
    "The refresh rate is measured, not read: the lab counts frames for one second and snaps the result to a common rate.",
    "Entry types come from the list PerformanceObserver reports as supported, so the table reflects this browser version rather than a compatibility chart.",
  ],
};

export const DEVICE_COPY = {
  factsCaption: "This device",
  facts: {
    browser: "Browser",
    platform: "Platform",
    cores: "Logical cores",
    memory: "Device memory",
    motion: "Reduced motion",
    refresh: "Display refresh",
  },
  notRead: "Not read yet",
  notReported: "Not reported by this browser",
  memory: (gb: number) => `about ${gb} GB`,
  cores: (count: number) => String(count),
  motion: (reduced: boolean) => (reduced ? "On" : "Off"),
  refresh: (hz: number) => `about ${Math.round(hz)} Hz (measured)`,
  measureRefresh: "Measure refresh rate",
  measuringRefresh: "Counting frames",
  refreshAnnouncement: (hz: number) => `Display refresh measured at about ${Math.round(hz)} hertz.`,
  supportCaption: "Measurement APIs in this browser",
  supportHeaders: { api: "API", status: "In this browser", use: "Used for" },
  supported: "Supported",
  unsupported: "Not supported",
  notChecked: "Checked when JavaScript runs",
};

export const ENTRY_TYPE_USES: Record<EntryType, string> = {
  navigation: "Server response and load timings for this page",
  resource: "Bytes this page has downloaded",
  paint: "First contentful paint",
  "largest-contentful-paint": "Largest Contentful Paint",
  "layout-shift": "Cumulative Layout Shift",
  event: "Interaction to Next Paint",
  longtask: "Main-thread tasks over 50 ms during search and list runs",
  "long-animation-frame": "Frames over 50 ms, with script attribution",
};

export const EXTRA_APIS = {
  worker: { label: "Web Worker", use: "Search off the main thread" },
  memory: {
    label: "performance.memory",
    use: "JavaScript heap size after a list render (non-standard, Chromium only)",
  },
};

export const VITALS_EXPERIMENT = {
  id: "page-vitals",
  title: "This page, measured as you use it",
  summary:
    "Core Web Vitals and download sizes for this visit, read with PerformanceObserver. They keep updating while you use the page, and the experiments below will move them.",
  evidenceSource: "PerformanceObserver in this browser, this visit",
  notes: [
    "Largest Contentful Paint stops updating at your first click or key press, as the metric defines.",
    "Layout shift is grouped into session windows (one-second gap, five-second cap) and the largest window is the score.",
    "Interaction to Next Paint here is the slowest interaction so far, ignoring one outlier per fifty; the field metric is computed the same way over the whole visit.",
    "Sizes are the compressed bytes the server sent (encodedBodySize). Production serves brotli where the browser accepts it, while the budgets below are measured with gzip, so the two are related but not equal.",
    "Experiments you have opened add their own chunks to the script total; the page itself loads none of them until you reach them.",
  ],
};

export const VITALS_COPY = {
  caption: "Core Web Vitals for this visit",
  headers: { metric: "Metric", value: "Value", rating: "Rating", detail: "Detail" },
  metrics: {
    lcp: "Largest Contentful Paint",
    cls: "Cumulative Layout Shift",
    inp: "Interaction to Next Paint (so far)",
    ttfb: "Server response (time to first byte)",
    longTasks: "Long tasks (over 50 ms)",
  },
  waiting: "Waiting for the first entry",
  noInteraction: "Interact with the page to measure",
  unsupported: (type: string) => `Not reported: this browser has no "${type}" entries`,
  interactions: (count: number) => `${count} ${count === 1 ? "interaction" : "interactions"}`,
  tasks: (count: number, total: number) =>
    count === 0 ? "None" : `${count}, ${Math.round(total)} ms in total`,
  resourcesCaption: "Downloaded by this page so far",
  resourceHeaders: {
    kind: "Type",
    files: "Files",
    encoded: "Compressed",
    decoded: "Uncompressed",
    cache: "From cache",
  },
  withheld: (count: number) =>
    `${count} ${count === 1 ? "file" : "files"} from other origins withheld ${count === 1 ? "its size" : "their sizes"}.`,
  notChecked: "Measured when JavaScript runs",
};

export const RATING_LABELS: Record<Rating, string> = {
  good: "Good",
  "needs-improvement": "Needs improvement",
  poor: "Poor",
};

export const RESOURCE_KIND_LABELS: Record<ResourceKind, string> = {
  script: "JavaScript",
  stylesheet: "CSS",
  font: "Fonts",
  image: "Images",
  other: "Other",
};

export const BUDGETS_REFERENCE = {
  id: "site-budgets",
  title: "This site's budgets",
  intro:
    "The limits this site holds itself to. They were set from a production build measured on 2026-12-05: gzip level 9 of every file a page's HTML references, so lazily loaded chunks are counted separately.",
  caption: "Budgets per page type, gzip",
  headers: { route: "Pages", budget: "Budget", check: "How it is checked" },
};

export interface SiteBudget {
  route: string;
  budget: string;
  check: string;
}

const CSS_CHECKED_IN_CI = "Fails the build in CI (pnpm budget:css)";
const JS_CHECKED_IN_CI = "Fails the build in CI (pnpm budget:js)";

export const JS_BUDGETS: readonly SiteBudget[] = [
  {
    route: "Content pages (home, portfolio, case studies, writing, open source)",
    budget: "Each at most 10 KB over its baseline; home at most 208 KB of JavaScript",
    check: JS_CHECKED_IN_CI,
  },
  {
    route: "Resume",
    budget: "At most 190 KB of JavaScript, none of it route-specific",
    check: JS_CHECKED_IN_CI,
  },
  {
    route: "Playground labs, including this one",
    budget: "At most 230 KB of JavaScript up front; each experiment's chunk at most 80 KB",
    check: JS_CHECKED_IN_CI,
  },
];

export const cssBudgetRow = (kilobytes: number): SiteBudget => ({
  route: "Every page outside the playground",
  budget: `At most ${kilobytes} KB of CSS`,
  check: CSS_CHECKED_IN_CI,
});

export const METHOD_REFERENCE = {
  id: "methodology",
  title: "How the measurements work",
  items: [
    "Durations use performance.now(). A render is timed from the state update until the next frame has been produced (a requestAnimationFrame callback, then a posted message), so it includes React's work, style, layout and paint. A keystroke is timed from the event's own timestamp to the start of the frame that shows it.",
    "Experiments that time one update run it as trials: one warm-up that is thrown away (it pays for compiling code and filling caches), then five that count, and show the median, the p95, and the minimum and maximum. Frame and keystroke experiments sample every frame or keystroke of one run instead. The streaming comparison times one full serialization per mode, so its result is a single measurement and its table counts one trial.",
    "Trials run one after another with a pause between them, so the browser can paint and respond to input. Each run has a time limit, any trial slower than two seconds ends it, and a stop button cancels it before the next trial.",
    "One experiment runs at a time. Leaving the page or hiding the tab stops a run, since a hidden tab pauses frames and would skew the numbers.",
    "React's Profiler component is compiled out of production builds, and this page runs the production build, so render counts come from effects in the measured components and durations from timestamps around each update.",
    "Under reduced motion, tests that move content run behind a cover. The work still happens underneath, so the numbers stay comparable with an uncovered run.",
  ],
};
