export const PLAYGROUND_PATH = "/playground";

export const PLAYGROUND_PAGE_LABEL = "Playground";

export const PLAYGROUND_META_TITLE = "Playground | Ali Pajand";

export const PLAYGROUND_META_DESCRIPTION =
  "Working labs built from the site's own components and tokens: a design-system workbench with generated code, deterministic simulations of frontend architecture trade-offs, performance experiments measured in your browser, scripted simulations of the software around a language model, and accessible charts built with React and d3.";

export const PLAYGROUND_HEADING = "Playground";

export const PLAYGROUND_LEDE = [
  "Labs that run the site's real code instead of describing it. Each one renders its explanation on the server, loads its interactive part only when you reach it, and labels every number with how it was produced.",
  "Nothing here starts on its own, and every experiment has a reset.",
];

export const PLAYGROUND_LABS_HEADING = "Labs";

export const PLAYGROUND_HOW_HEADING = "How the labs are built";

export const PLAYGROUND_HOW = [
  "Server-rendered first: the explanation and a static default state are in the HTML, so a lab reads completely without JavaScript.",
  "Interactive parts are separate chunks that load when the section comes near the viewport, on focus, or on pointer entry, so other pages never pay for them.",
  "Every figure carries an evidence label: measured on this site, reported from elsewhere, simulated from a model, or illustrative.",
  "Controls are the same kit the rest of the site uses, so keyboard, screen reader and reduced-motion behaviour is shared rather than re-invented per lab.",
];

/** One entry of a lab's section index; ids are the anchors on the lab page. */
export interface LabNavItem {
  id: string;
  label: string;
  children?: readonly LabNavItem[];
}

export interface PlaygroundLab {
  slug: string;
  href: string;
  title: string;
  summary: string;
  covers: readonly string[];
}

/** Only labs that exist. A new lab adds its entry here when its route ships. */
export const PLAYGROUND_LABS: readonly PlaygroundLab[] = [
  {
    slug: "design-system",
    href: "/playground/design-system",
    title: "Design system",
    summary:
      "The site's components and tokens, documented from typed metadata, with live controls and usage code that is type-checked against the real components.",
    covers: [
      "Workbench: props, theme, direction, width and motion",
      "Foundations: colour contrast in both themes, type, spacing, motion",
      "Accessibility lab: focus, names, errors, live regions, RTL",
      "Compositions: settings form, filtering, table, dialog, toasts, dashboard",
    ],
  },
  {
    slug: "architecture",
    href: "/playground/architecture",
    title: "Frontend architecture",
    summary:
      "Deterministic simulations of the trade-offs behind product UI, each race and retry backed by a regression test that replays it.",
    covers: [
      "State ownership: six wirings of one inbox, with measured render counts",
      "Requests: lifecycle, out-of-order responses, retries, optimistic updates",
      "Caching, App Router navigation and rendering strategies",
      "Component APIs and resilient UI: undo, double submit, stale tabs, offline",
    ],
  },
  {
    slug: "performance",
    href: "/playground/performance",
    title: "Performance",
    summary:
      "Experiments that measure rendering, layout and search cost in your browser, next to the models that predict them, with every number labelled measured or simulated.",
    covers: [
      "Method: this device's timing APIs, page vitals and the site's budgets",
      "Lists: full, paged and windowed rendering up to 100,000 rows",
      "React re-renders, animated properties and layout thrashing",
      "Search while typing, streaming payload growth and exportable results",
    ],
  },
  {
    slug: "ai",
    href: "/playground/ai",
    title: "AI engineering",
    summary:
      "Scripted, deterministic simulations of the software around a language model, with no model, keys or network calls: extraction, human review, streaming, tool approval, evaluation and untrusted content.",
    covers: [
      "Extraction: staged pipeline with timeouts, retries and a review queue",
      "Human review: suggestions, corrections, undo and an append-only audit log",
      "Streaming: cancel, reconnect and resume, structured output, screen readers",
      "Tool approval, evaluation against labelled data and untrusted content",
    ],
  },
  {
    slug: "visualization",
    href: "/playground/visualization",
    title: "Data visualization",
    summary:
      "Fourteen kinds of chart from React and d3 modules, each with a generated summary, a data table, keyboard exploration and reduced-motion behaviour; some read this site's own source, page routes and contribution snapshot.",
    covers: [
      "Time series: cash flow, zoom and brush, candlesticks",
      "Parts of a whole: stacked area, waterfall, a treemap of this site's source",
      "Distribution: histogram, scatter with regression, heatmap",
      "Structure and scale: Sankey, dependency graph, page tree, 250,000-point canvas",
    ],
  },
];

export const LAB_CONTROLS_LABEL = "Controls";
export const LAB_OUTPUT_LABEL = "Output";
export const LAB_NOTES_HEADING = "Engineering notes";
export const LAB_RESET_LABEL = "Reset";
export const LAB_SECTION_NAV_LABEL = "Sections in this lab";
export const LAB_LOAD_FAILED =
  "The interactive version could not load. The static version above is complete; reload the page to try again.";
export const LAB_NO_SCRIPT =
  "JavaScript is off, so this shows the default state. The controls need JavaScript.";
