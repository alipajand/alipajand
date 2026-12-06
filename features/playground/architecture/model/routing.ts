export type SegmentKind = "layout" | "template" | "page";

export interface RouteNode {
  id: string;
  file: string;
  kind: SegmentKind;
  /** The URL segment this file belongs to; "" for the app root. */
  segment: string;
  /** Pages only: rendered per request rather than prerendered at build time. */
  dynamic?: boolean;
}

export interface RouteBoundaries {
  /** Segments with a loading.tsx, by segment path. */
  loading: readonly string[];
  /** Segments with an error.tsx, by segment path. */
  error: readonly string[];
}

export interface AppRoute {
  path: string;
  /** Root to page, in nesting order. */
  chain: readonly string[];
}

export interface RouteTree {
  nodes: Readonly<Record<string, RouteNode>>;
  routes: readonly AppRoute[];
  boundaries: RouteBoundaries;
}

export type SegmentOutcome = "kept" | "remounted" | "mounted" | "rendered" | "unmounted" | "failed";

export interface SegmentPlan {
  node: RouteNode;
  outcome: SegmentOutcome;
}

export type NavigationStepKind =
  | "prefetch-full"
  | "prefetch-partial"
  | "prefetch-none"
  | "keep-layouts"
  | "show-fallback"
  | "wait-old-page"
  | "stream-page"
  | "show-page"
  | "catch-error"
  | "root-error"
  | "reset-template";

export interface NavigationStep {
  kind: NavigationStepKind;
  /** The file the step is about, when there is one. */
  file: string | null;
}

export interface NavigationPlan {
  from: string;
  to: string;
  segments: readonly SegmentPlan[];
  steps: readonly NavigationStep[];
}

export interface NavigationOptions {
  /** The destination page's data takes long enough for a fallback to matter. */
  slow: boolean;
  /** The destination page throws while rendering. */
  fail: boolean;
}

const routeOf = (tree: RouteTree, path: string): AppRoute => {
  const route = tree.routes.find((entry) => entry.path === path);
  if (!route) throw new Error(`Unknown route ${path}`);
  return route;
};

/** A template is keyed by the path of the child segment below it, so it remounts when that changes. */
const templateKey = (tree: RouteTree, route: AppRoute, index: number): string =>
  route.chain
    .slice(index + 1)
    .map((id) => tree.nodes[id].segment)
    .find((segment) => segment !== tree.nodes[route.chain[index]].segment) ??
  `${tree.nodes[route.chain[index]].segment}/`;

const nearest = (boundaries: readonly string[], segments: readonly string[]): string | null =>
  [...segments].reverse().find((segment) => boundaries.includes(segment)) ?? null;

/**
 * What the App Router does to each file on a client-side navigation, following the Next.js 16
 * documentation: shared layouts stay mounted and keep their state, a template remounts when the
 * child segment under it changes, a dynamic page is prefetched down to the nearest loading.tsx,
 * and an error is caught by the nearest error.tsx above the page that threw.
 */
export const planNavigation = (
  tree: RouteTree,
  from: string,
  to: string,
  options: NavigationOptions
): NavigationPlan => {
  const source = routeOf(tree, from);
  const target = routeOf(tree, to);
  const page = tree.nodes[target.chain.at(-1)!];
  const pageSegments = target.chain.map((id) => tree.nodes[id].segment);
  const segments: SegmentPlan[] = [];

  target.chain.forEach((id, index) => {
    const node = tree.nodes[id];
    const shared = source.chain[index] === id;
    let outcome: SegmentOutcome;
    if (node.kind === "page") outcome = options.fail ? "failed" : "rendered";
    else if (!shared) outcome = "mounted";
    else if (node.kind === "layout") outcome = "kept";
    else
      outcome =
        templateKey(tree, source, index) === templateKey(tree, target, index)
          ? "kept"
          : "remounted";
    segments.push({ node, outcome });
  });
  for (const id of source.chain) {
    if (!target.chain.includes(id)) segments.push({ node: tree.nodes[id], outcome: "unmounted" });
  }

  const loading = page.dynamic ? nearest(tree.boundaries.loading, pageSegments) : null;
  const steps: NavigationStep[] = [];
  if (!page.dynamic) steps.push({ kind: "prefetch-full", file: page.file });
  else if (loading !== null)
    steps.push({ kind: "prefetch-partial", file: `${loading}/loading.tsx` });
  else steps.push({ kind: "prefetch-none", file: null });

  const kept = segments.filter((plan) => plan.outcome === "kept" && plan.node.kind === "layout");
  if (kept.length) steps.push({ kind: "keep-layouts", file: kept.at(-1)!.node.file });
  for (const plan of segments) {
    if (plan.node.kind === "template" && plan.outcome === "remounted") {
      steps.push({ kind: "reset-template", file: plan.node.file });
    }
  }

  if (page.dynamic && options.slow) {
    steps.push(
      loading !== null
        ? { kind: "show-fallback", file: `${loading}/loading.tsx` }
        : { kind: "wait-old-page", file: null }
    );
  }
  if (options.fail) {
    const boundary = nearest(tree.boundaries.error, pageSegments);
    steps.push(
      boundary !== null
        ? { kind: "catch-error", file: `${boundary}/error.tsx` }
        : { kind: "root-error", file: null }
    );
  } else {
    if (page.dynamic) steps.push({ kind: "stream-page", file: page.file });
    steps.push({ kind: "show-page", file: page.file });
  }
  return { from, to, segments, steps };
};
