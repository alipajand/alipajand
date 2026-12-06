export const ARCHITECTURE_LAB_SLUG = "architecture";

export const ARCHITECTURE_TITLE = "Frontend architecture";

export const ARCHITECTURE_META_TITLE = "Frontend architecture lab | Ali Pajand";

export const ARCHITECTURE_META_DESCRIPTION =
  "Working simulations of frontend architecture trade-offs: where state lives and what re-renders, request races and retries, caching, App Router navigation and rendering, component APIs, and UI that survives failure.";

export const ARCHITECTURE_OVERLINE = "Playground / Lab";

export const ARCHITECTURE_LEDE = [
  "The decisions that decide whether a product UI stays correct under real conditions: who owns state, what happens when responses arrive out of order, what a cache is allowed to show, and how a screen recovers when the network or another tab disagrees with it.",
  "There is no network here. Every experiment runs against a simulated server on a virtual clock, so the same inputs always give the same result, and each race the page demonstrates has a regression test that replays it. Where a number comes from this browser instead, it says so.",
];

export const STATE_SECTION = {
  id: "state",
  title: "State ownership",
  lede: [
    "Where state lives decides which components re-render when it changes. The same inbox, wired six ways, with every render counted.",
  ],
};

export const ASYNC_SECTION = {
  id: "requests",
  title: "Request lifecycle",
  lede: [
    "A request is a small state machine, and most async bugs are transitions nobody designed for: a response after a cancel, an old response after a new one, a failure after a newer success.",
  ],
};

export const CACHE_SECTION = {
  id: "caching",
  title: "Caching",
  lede: [
    "A cache is a decision about how stale data may be and who pays to refresh it. One key, two components and a controllable clock make the trade-offs visible.",
  ],
};

export const ROUTING_SECTION = {
  id: "routing",
  title: "Routing and rendering",
  lede: [
    "How the Next.js 16 App Router this site runs on moves between pages, and when each rendering strategy shows what. The route tree and the timelines are models of the documented behaviour, not measurements.",
  ],
};

export const COMPONENTS_SECTION = {
  id: "component-apis",
  title: "Component APIs",
  lede: [
    "One accordion, built seven ways. Each version below is the code that runs beside it, read from the source file at build time, so the excerpt and the behaviour can't drift apart.",
  ],
};

export const RESILIENCE_SECTION = {
  id: "resilience",
  title: "Resilient UI",
  lede: [
    "Interfaces that stay honest when things go wrong: a delete that can be undone, a submit that can't charge twice, a save that won't silently overwrite another tab, and changes that survive going offline.",
  ],
};

export const PLAYBACK_LABELS = {
  group: "Playback",
  play: "Play",
  pause: "Pause",
  step: "Step",
  restart: "Restart",
  position: (step: number, total: number) => `Step ${step} of ${total}`,
};

export const CLOCK_LABELS = {
  group: "Clock",
  run: "Run clock",
  pause: "Pause clock",
  advance: (seconds: number) => `Advance ${seconds} s`,
  time: (ms: number) => `t = ${(ms / 1000).toFixed(1)} s`,
};

export const formatMs = (ms: number): string => `${Math.round(ms)} ms`;

export const DIAGRAM_TABLE_SUMMARY = "Show as a table";
export const EVENT_LOG_TITLE = "Event log";
export const EVENT_LOG_EMPTY = "Nothing has happened yet.";
