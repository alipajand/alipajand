/**
 * static: HTML prerendered at build time and served from a CDN.
 * isr: the same, regenerated in the background after its revalidate window.
 * dynamic: rendered on the server per request; the response waits for all of its data.
 * streaming: rendered per request, but the shell and Suspense fallbacks are sent first and the
 * data-dependent parts stream in when ready.
 * partial: Cache Components (Partial Prerendering): a prerendered static shell from the CDN with
 * the dynamic parts streamed from the server in the same response.
 * client: an HTML shell; the browser downloads the JavaScript, renders, then fetches the data.
 */
export type RenderingStrategy = "static" | "isr" | "dynamic" | "streaming" | "partial" | "client";

export const RENDERING_STRATEGIES: readonly RenderingStrategy[] = [
  "static",
  "isr",
  "dynamic",
  "streaming",
  "partial",
  "client",
];

export interface RenderingInputs {
  /** Round trip to the nearest CDN edge. */
  edgeRttMs: number;
  /** Round trip to the origin server. */
  originRttMs: number;
  /** Server time to load the page's data. */
  dataMs: number;
  /** Server time to render HTML once data is there. */
  renderMs: number;
  /** Time to download the page's JavaScript. */
  scriptMs: number;
  /** Main-thread time to hydrate (or, for client rendering, to render). */
  hydrateMs: number;
}

export type PhaseLane = "network" | "server" | "browser";

export type PhaseKind =
  | "request"
  | "data"
  | "render"
  | "html"
  | "shell"
  | "stream"
  | "script"
  | "hydrate"
  | "client-fetch";

export interface Phase {
  lane: PhaseLane;
  kind: PhaseKind;
  start: number;
  end: number;
}

export interface RenderingTimeline {
  strategy: RenderingStrategy;
  phases: readonly Phase[];
  /** First byte of HTML in the browser. */
  firstByte: number;
  /** Something meaningful is painted: the shell or the full page. */
  firstPaint: number;
  /** The data-dependent content is visible. */
  content: number;
  /** Event handlers are attached. */
  interactive: number;
  /** How old the data can be when the visitor sees it. */
  freshness: "build" | "revalidate-window" | "request";
}

const HTML_TRANSFER_SHARE = 0.25;

/**
 * A conceptual model, not a measurement: each phase is a fixed input and phases are laid end to
 * end. It shows how the order of work differs between strategies; real pages overlap more, and
 * caching, compression and device speed change every number.
 */
export const renderingTimeline = (
  strategy: RenderingStrategy,
  inputs: RenderingInputs
): RenderingTimeline => {
  const { edgeRttMs, originRttMs, dataMs, renderMs, scriptMs, hydrateMs } = inputs;
  const phases: Phase[] = [];
  const add = (lane: PhaseLane, kind: PhaseKind, start: number, length: number) => {
    phases.push({ lane, kind, start, end: start + length });
    return start + length;
  };

  const cached = strategy === "static" || strategy === "isr";
  if (cached || strategy === "partial") {
    const halfTrip = edgeRttMs / 2;
    const firstByte = add("network", "request", 0, halfTrip) + halfTrip;
    phases.push({ lane: "network", kind: "html", start: halfTrip, end: firstByte });
    const paint = firstByte + edgeRttMs * HTML_TRANSFER_SHARE;
    let content = paint;
    if (strategy === "partial") {
      const ready = add("server", "data", originRttMs / 2, dataMs);
      const rendered = add("server", "render", ready, renderMs);
      content = add("network", "stream", rendered, originRttMs / 2);
    }
    const scripts = add("network", "script", firstByte, scriptMs);
    const interactive = add("browser", "hydrate", Math.max(scripts, paint), hydrateMs);
    return {
      strategy,
      phases,
      firstByte,
      firstPaint: paint,
      content,
      interactive: Math.max(interactive, content),
      freshness:
        strategy === "static" ? "build" : strategy === "isr" ? "revalidate-window" : "request",
    };
  }

  const arrive = add("network", "request", 0, originRttMs / 2);
  if (strategy === "client") {
    const shell = add("server", "render", arrive, renderMs / 4);
    const firstByte = shell + originRttMs / 2;
    phases.push({ lane: "network", kind: "shell", start: shell, end: firstByte });
    const scripts = add("network", "script", firstByte, scriptMs);
    const rendered = add("browser", "hydrate", scripts, hydrateMs);
    const fetched = add("network", "client-fetch", rendered, originRttMs + dataMs);
    phases.push({
      lane: "server",
      kind: "data",
      start: rendered + originRttMs / 2,
      end: rendered + originRttMs / 2 + dataMs,
    });
    return {
      strategy,
      phases,
      firstByte,
      firstPaint: firstByte,
      content: fetched,
      interactive: rendered,
      freshness: "request",
    };
  }

  if (strategy === "streaming") {
    const shell = add("server", "render", arrive, renderMs / 4);
    const firstByte = shell + originRttMs / 2;
    phases.push({ lane: "network", kind: "shell", start: shell, end: firstByte });
    const ready = add("server", "data", arrive, dataMs);
    const rendered = add("server", "render", Math.max(ready, shell), renderMs);
    const content = add("network", "stream", rendered, originRttMs / 2);
    const scripts = add("network", "script", firstByte, scriptMs);
    const hydrated = add("browser", "hydrate", scripts, hydrateMs);
    return {
      strategy,
      phases,
      firstByte,
      firstPaint: firstByte,
      content,
      interactive: Math.max(hydrated, content),
      freshness: "request",
    };
  }

  const ready = add("server", "data", arrive, dataMs);
  const rendered = add("server", "render", ready, renderMs);
  const firstByte = add("network", "html", rendered, originRttMs / 2);
  const scripts = add("network", "script", firstByte, scriptMs);
  const hydrated = add("browser", "hydrate", scripts, hydrateMs);
  return {
    strategy,
    phases,
    firstByte,
    firstPaint: firstByte,
    content: firstByte,
    interactive: hydrated,
    freshness: "request",
  };
};

export const timelineEnd = (timeline: RenderingTimeline): number =>
  Math.max(timeline.interactive, timeline.content, ...timeline.phases.map((phase) => phase.end));
