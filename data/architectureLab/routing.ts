import type { RenderingStrategy } from "features/playground/architecture/model/rendering";
import type {
  NavigationStepKind,
  RouteTree,
  SegmentOutcome,
} from "features/playground/architecture/model/routing";

export const NAVIGATION_EXPERIMENT = {
  id: "navigation",
  title: "What a navigation keeps, remounts and waits for",
  summary:
    "An example App Router app with a dashboard and a settings area. Pick where the visitor is and where they go, make the next page slow or make it throw, and see what happens to every file in the route.",
  evidenceSource: "model of the Next.js 16 documentation",
  notes: [
    "Shared layouts stay mounted on navigation and keep their state: a sidebar's scroll position or an open menu survives moving between dashboard pages.",
    "A template.tsx is keyed by the segment below it, so it remounts when that segment changes, including a different dynamic parameter. Navigating deeper does not remount templates higher up, and search params never do.",
    "A dynamic page is prefetched only down to its nearest loading.tsx. Without one there is nothing to prefetch and nothing to show early: the old page stays on screen until the new one is ready.",
    "error.tsx catches errors from the page and the segments below it, not from the layout beside it. With none above the page, the error goes to app/error.tsx or global-error.tsx, or the framework's error screen.",
    "Static pages are prefetched in full when their link enters the viewport, so navigating to them needs no request at all.",
  ],
};

export const NAVIGATION_TREE: RouteTree = {
  nodes: {
    root: { id: "root", file: "app/layout.tsx", kind: "layout", segment: "" },
    home: { id: "home", file: "app/page.tsx", kind: "page", segment: "" },
    dashboard: {
      id: "dashboard",
      file: "app/dashboard/layout.tsx",
      kind: "layout",
      segment: "dashboard",
    },
    overview: {
      id: "overview",
      file: "app/dashboard/page.tsx",
      kind: "page",
      segment: "dashboard",
      dynamic: true,
    },
    invoices: {
      id: "invoices",
      file: "app/dashboard/invoices/page.tsx",
      kind: "page",
      segment: "dashboard/invoices",
      dynamic: true,
    },
    invoice: {
      id: "invoice",
      file: "app/dashboard/invoices/[id]/page.tsx",
      kind: "page",
      segment: "dashboard/invoices/[id]",
      dynamic: true,
    },
    settingsTemplate: {
      id: "settingsTemplate",
      file: "app/settings/template.tsx",
      kind: "template",
      segment: "settings",
    },
    settings: { id: "settings", file: "app/settings/page.tsx", kind: "page", segment: "settings" },
    billing: {
      id: "billing",
      file: "app/settings/billing/page.tsx",
      kind: "page",
      segment: "settings/billing",
    },
  },
  routes: [
    { path: "/", chain: ["root", "home"] },
    { path: "/dashboard", chain: ["root", "dashboard", "overview"] },
    { path: "/dashboard/invoices", chain: ["root", "dashboard", "invoices"] },
    { path: "/dashboard/invoices/42", chain: ["root", "dashboard", "invoice"] },
    { path: "/settings", chain: ["root", "settingsTemplate", "settings"] },
    { path: "/settings/billing", chain: ["root", "settingsTemplate", "billing"] },
  ],
  boundaries: { loading: ["dashboard"], error: ["dashboard"] },
};

export const NAVIGATION_DEFAULTS = {
  from: "/dashboard",
  to: "/dashboard/invoices",
  slow: true,
  fail: false,
};

export const NAVIGATION_COPY = {
  from: "From",
  to: "To",
  slow: "Slow data on the next page",
  slowHint: "Its data takes a second to load.",
  fail: "The next page throws",
  failHint: "Rendering it raises an error.",
  boundaries: "Also in the tree: app/dashboard/loading.tsx and app/dashboard/error.tsx.",
  dynamic: "rendered per request",
  static: "prerendered",
  segments: "Files in the route",
  steps: "What happens, in order",
  same: "Pick two different routes.",
  route: (from: string, to: string) => `From ${from} to ${to}, with slow data on the next page.`,
  announce: (from: string, to: string) => `Navigation from ${from} to ${to}.`,
};

export const SEGMENT_OUTCOME_LABELS: Record<SegmentOutcome, string> = {
  kept: "kept, state preserved",
  remounted: "remounted, state reset",
  mounted: "mounted",
  rendered: "rendered",
  unmounted: "unmounted",
  failed: "threw",
};

const app = (file: string | null) =>
  file === null ? "" : file.startsWith("app/") ? file : `app/${file}`;

export const NAVIGATION_STEP_TEXT: Record<NavigationStepKind, (file: string | null) => string> = {
  "prefetch-full": () =>
    "When the link scrolled into view, the whole page was prefetched. No request on click.",
  "prefetch-partial": (file) =>
    `When the link scrolled into view, the route was prefetched down to ${app(file)}, so its fallback can show at once.`,
  "prefetch-none": () =>
    "Nothing was prefetched: the page is dynamic and no loading.tsx sits above it.",
  "keep-layouts": (file) => `Layouts down to ${app(file)} stay mounted; they don't re-render.`,
  "reset-template": (file) =>
    `${app(file)} remounts with fresh state, because the segment under it changed.`,
  "show-fallback": (file) =>
    `The fallback from ${app(file)} shows inside the kept layout straight away.`,
  "wait-old-page": () =>
    "The old page stays on screen, with no feedback, until the new one is ready.",
  "stream-page": (file) =>
    `The server renders ${app(file)} and streams it in when its data is ready.`,
  "show-page": (file) =>
    `${app(file)} replaces the previous page and the router scrolls to it. Focus stays where it was; moving it is up to the app.`,
  "catch-error": (file) =>
    `${app(file)} catches the error and renders in place of the page. The layout around it keeps working, and retry() re-renders the segment.`,
  "root-error": () =>
    "No error.tsx sits above the page, so the error escapes to the root: app/error.tsx, global-error.tsx, or the framework's error screen.",
};

export const RENDERING_EXPERIMENT = {
  id: "rendering-strategies",
  title: "When each rendering strategy shows what",
  summary:
    "The same page served six ways. Each row is what a visitor sees over time: nothing, a shell or fallback, the content before it responds to input, then the finished page. Change the server and network times to see which strategies care.",
  evidenceSource: "conceptual model with fixed inputs",
  notes: [
    "These are not measurements. Phases are laid end to end from the inputs above; real pages overlap more, and caching, compression and the device change every number.",
    "Static and incremental pages answer from the CDN, so server data time doesn't touch the visitor. The price is freshness: build time, or up to the revalidate window.",
    "Dynamic rendering waits for all of its data before sending a byte. Streaming the same page sends the shell and Suspense fallbacks first; the total is the same, the blank screen is not.",
    "Partial prerendering (the Cache Components model, opt-in in Next.js 16) sends a static shell from the CDN and streams the dynamic holes from the server in the same response.",
    "Client rendering paints an empty shell quickly, then waits for JavaScript, a render and a second round trip before any content.",
    "This site prerenders every page and revalidates some of them hourly; it uses neither streaming nor Cache Components, because none of its content depends on the request.",
  ],
};

export const RENDERING_LABELS: Record<RenderingStrategy, string> = {
  static: "Static",
  isr: "Incremental (ISR)",
  dynamic: "Dynamic",
  streaming: "Streaming",
  partial: "Partial prerendering",
  client: "Client-side",
};

export const RENDERING_HOW: Record<RenderingStrategy, string> = {
  static: "Prerendered at build; the default for a route with no request-time APIs.",
  isr: "Prerendered, then regenerated in the background after export const revalidate seconds.",
  dynamic:
    "Rendered per request because it reads cookies(), headers() or searchParams; no loading.tsx.",
  streaming: "Rendered per request, with loading.tsx or <Suspense> around the slow part.",
  partial: "cacheComponents: true; the shell is prerendered, uncached data streams in.",
  client: "A 'use client' page that fetches its data in the browser after it mounts.",
};

export const RENDERING_INPUTS = {
  originRttMs: {
    label: "Round trip to the origin",
    min: 40,
    max: 400,
    step: 20,
    initial: 160,
    unit: " ms",
  },
  dataMs: { label: "Server data time", min: 0, max: 1500, step: 50, initial: 600, unit: " ms" },
  scriptMs: {
    label: "JavaScript download",
    min: 50,
    max: 1000,
    step: 50,
    initial: 250,
    unit: " ms",
  },
} as const;

export const RENDERING_FIXED_INPUTS = { edgeRttMs: 30, renderMs: 80, hydrateMs: 120 };

export const RENDERING_COPY = {
  caption: "What the visitor sees, from the click",
  legend: [
    { tone: "hatched", label: "Nothing yet" },
    { tone: "outline", label: "Shell or fallback" },
    { tone: "dashed", label: "Content, not yet interactive" },
    { tone: "solid", label: "Content, interactive" },
  ],
  segment: {
    hatched: "nothing on screen",
    outline: "shell or fallback",
    dashed: "content, not interactive",
    solid: "content and interactive",
  },
  headers: { row: "Strategy", bar: "On screen", start: "From", end: "To" },
  tableCaption: "Milestones per strategy, in milliseconds from the click",
  tableHeaders: {
    strategy: "Strategy",
    how: "In Next.js 16",
    firstByte: "First byte",
    content: "Content",
    interactive: "Interactive",
    freshness: "Data as of",
  },
  freshness: {
    build: "the last build",
    "revalidate-window": "at most one window ago",
    request: "the request",
  },
  fixed: "Fixed: 30 ms to the CDN edge, 80 ms to render, 120 ms to hydrate.",
  inputs: "Inputs",
};

export const BOUNDARY_TREE_TITLE = "How this page is split between server and client";
export const BOUNDARY_TREE_LABEL = "This page's component tree";

export const BOUNDARY_TREE = [
  {
    id: "page",
    label: "app/playground/architecture/page.tsx",
    note: "Server Component, prerendered",
    children: [
      {
        id: "sections",
        label: "Sections, explanations, reference tables",
        note: "Server Components: HTML only, no JavaScript",
      },
      {
        id: "views",
        label: "Each experiment's default state",
        note: "Server-rendered from the same pure model the tests use",
      },
      {
        id: "island",
        label: "LabIsland",
        note: "'use client', a few hundred bytes: waits for the experiment to come near the viewport",
        children: [
          {
            id: "chunk",
            label: "The experiment's controls",
            note: "Loaded with import() on approach, focus or touch, then swapped in",
          },
        ],
      },
    ],
  },
];

export const BOUNDARY_NOTES = [
  "Everything readable is server-rendered, so the page works and reads completely without JavaScript.",
  "Each experiment's interactive code is its own chunk. Reaching one never downloads the others, and content pages never load any of it.",
];

export const ROUTING_SOURCES = {
  label: "Sources (Next.js documentation):",
  links: [
    {
      label: "Linking and navigating",
      href: "https://nextjs.org/docs/app/getting-started/linking-and-navigating",
    },
    {
      label: "layout.js",
      href: "https://nextjs.org/docs/app/api-reference/file-conventions/layout",
    },
    {
      label: "template.js",
      href: "https://nextjs.org/docs/app/api-reference/file-conventions/template",
    },
    {
      label: "loading.js",
      href: "https://nextjs.org/docs/app/api-reference/file-conventions/loading",
    },
    { label: "error.js", href: "https://nextjs.org/docs/app/api-reference/file-conventions/error" },
    {
      label: "Server and Client Components",
      href: "https://nextjs.org/docs/app/getting-started/server-and-client-components",
    },
    { label: "Caching", href: "https://nextjs.org/docs/app/getting-started/caching" },
    {
      label: "cacheComponents",
      href: "https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents",
    },
  ],
};
