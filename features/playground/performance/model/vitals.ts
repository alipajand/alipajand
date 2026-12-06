export interface LayoutShift {
  startTime: number;
  value: number;
  hadRecentInput: boolean;
}

/**
 * Cumulative Layout Shift as Core Web Vitals defines it: shifts are grouped into session windows
 * that end after a one-second gap or at five seconds, shifts right after input don't count, and
 * the score is the largest window.
 */
export const cumulativeLayoutShift = (shifts: readonly LayoutShift[]): number => {
  let best = 0;
  let current = 0;
  let windowStart = -Infinity;
  let previous = -Infinity;
  for (const shift of [...shifts].sort((a, b) => a.startTime - b.startTime)) {
    if (shift.hadRecentInput) continue;
    if (shift.startTime - previous > 1000 || shift.startTime - windowStart > 5000) {
      current = 0;
      windowStart = shift.startTime;
    }
    current += shift.value;
    previous = shift.startTime;
    best = Math.max(best, current);
  }
  return best;
};

export interface InteractionEvent {
  interactionId: number;
  duration: number;
}

/**
 * Interaction to Next Paint from Event Timing entries: one latency per interaction (its slowest
 * event), then the worst, ignoring one outlier per 50 interactions as the metric does.
 */
export const interactionToNextPaint = (
  events: readonly InteractionEvent[]
): { value: number; interactions: number } | null => {
  const worst = new Map<number, number>();
  for (const event of events) {
    if (!event.interactionId) continue;
    worst.set(event.interactionId, Math.max(worst.get(event.interactionId) ?? 0, event.duration));
  }
  if (worst.size === 0) return null;
  const sorted = [...worst.values()].sort((a, b) => b - a);
  const skip = Math.min(sorted.length - 1, Math.floor(sorted.length / 50));
  return { value: sorted[skip], interactions: sorted.length };
};

export type Rating = "good" | "needs-improvement" | "poor";

/** The published Core Web Vitals thresholds. */
const VITAL_THRESHOLDS = {
  lcp: [2500, 4000],
  cls: [0.1, 0.25],
  inp: [200, 500],
} as const;

export const rate = (metric: keyof typeof VITAL_THRESHOLDS, value: number): Rating => {
  const [good, poor] = VITAL_THRESHOLDS[metric];
  return value <= good ? "good" : value <= poor ? "needs-improvement" : "poor";
};

/** Entry types the lab reads, in the order the support table lists them. */
export const ENTRY_TYPES = [
  "navigation",
  "resource",
  "paint",
  "largest-contentful-paint",
  "layout-shift",
  "event",
  "longtask",
  "long-animation-frame",
] as const;

export type EntryType = (typeof ENTRY_TYPES)[number];

export const entrySupport = (
  supported: readonly string[] | undefined
): { type: EntryType; supported: boolean }[] =>
  ENTRY_TYPES.map((type) => ({ type, supported: supported?.includes(type) ?? false }));

export interface ResourceSample {
  name: string;
  initiatorType: string;
  transferSize: number;
  encodedBodySize: number;
  decodedBodySize: number;
}

export type ResourceKind = "script" | "stylesheet" | "font" | "image" | "other";

export const resourceKind = (
  sample: Pick<ResourceSample, "name" | "initiatorType">
): ResourceKind => {
  const path = sample.name.split(/[?#]/)[0];
  if (/\.m?js$/.test(path)) return "script";
  if (/\.css$/.test(path)) return "stylesheet";
  if (/\.(woff2?|ttf|otf)$/.test(path)) return "font";
  if (/\.(png|jpe?g|webp|avif|gif|svg|ico)$/.test(path) || sample.initiatorType === "img") {
    return "image";
  }
  return "other";
};

export interface ResourceTotals {
  kind: ResourceKind;
  files: number;
  /** Compressed body bytes, as the server sent them. */
  encoded: number;
  decoded: number;
  /** Files the browser reported a zero transfer for: served from its cache. */
  cached: number;
  /** Files whose sizes the browser withheld (cross-origin without Timing-Allow-Origin). */
  withheld: number;
}

export const RESOURCE_KINDS: readonly ResourceKind[] = [
  "script",
  "stylesheet",
  "font",
  "image",
  "other",
];

/** One row per kind, empty kinds included, so the table keeps its height as files arrive. */
export const resourceTotals = (samples: readonly ResourceSample[]): ResourceTotals[] =>
  RESOURCE_KINDS.map((kind) => {
    const files = samples.filter((sample) => resourceKind(sample) === kind);
    return {
      kind,
      files: files.length,
      encoded: files.reduce((total, file) => total + file.encodedBodySize, 0),
      decoded: files.reduce((total, file) => total + file.decodedBodySize, 0),
      cached: files.filter((file) => file.transferSize === 0 && file.encodedBodySize > 0).length,
      withheld: files.filter((file) => file.encodedBodySize === 0 && file.decodedBodySize === 0)
        .length,
    };
  });

/** A short browser name from the user-agent string, for labelling results. */
export const browserFromUserAgent = (userAgent: string): string => {
  const match = (pattern: RegExp) => userAgent.match(pattern)?.[1];
  const edge = match(/Edg\/(\d+)/);
  if (edge) return `Edge ${edge}`;
  const firefox = match(/Firefox\/(\d+)/);
  if (firefox) return `Firefox ${firefox}`;
  const chrome = match(/Chrome\/(\d+)/);
  if (chrome) return `Chrome ${chrome}`;
  const safari = /Safari\//.test(userAgent) ? match(/Version\/(\d+(?:\.\d+)?)/) : undefined;
  if (safari) return `Safari ${safari}`;
  return "Unknown browser";
};

export const platformFromUserAgent = (userAgent: string): string => {
  if (/iPhone|iPad|iPod/.test(userAgent)) return "iOS";
  if (/Android/.test(userAgent)) return "Android";
  if (/Mac OS X|Macintosh/.test(userAgent)) return "macOS";
  if (/Windows/.test(userAgent)) return "Windows";
  if (/CrOS/.test(userAgent)) return "ChromeOS";
  if (/Linux/.test(userAgent)) return "Linux";
  return "Unknown platform";
};
