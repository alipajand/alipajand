/**
 * Motion tokens, mirrored from the custom properties in app/globals.css so CSS and JavaScript
 * animate on the same scale. A Jest test keeps the two in step.
 *
 * Duration ranges come from the Portfolio 2.0 motion spec; each token sits inside its range.
 * Reduced motion is not a token: with `prefers-reduced-motion: reduce` every CSS animation and
 * transition is switched off in globals.css, and `motionDuration()` returns 0 for JavaScript.
 */

export const DURATION = {
  /** 80–120ms: press feedback, focus and toggle state. */
  instant: 100,
  /** 120–180ms: hover colour, chip and link feedback. */
  micro: 150,
  /** 180–280ms: disclosures, dialogs, tabs, nav indicator, route fade. */
  component: 250,
  /** 280–450ms: layout and size changes, drawers, route movement. */
  layout: 400,
  /** 450–700ms: case-study headings, image reveals, selected section entrances. */
  editorial: 600,
  /** 700–1200ms: sequenced chart and graph transitions. */
  viz: 900,
} as const;

export type DurationToken = keyof typeof DURATION;

export const DURATION_RANGE: Record<DurationToken, readonly [number, number]> = {
  instant: [80, 120],
  micro: [120, 180],
  component: [180, 280],
  layout: [280, 450],
  editorial: [450, 700],
  viz: [700, 1200],
};

export type CubicBezier = readonly [number, number, number, number];

export const EASING = {
  /** The Hairline signature in-out curve: scroll-linked lit states and diagrams. */
  hairline: [0.6, 0.05, 0.2, 1],
  /** General interface transitions. */
  standard: [0.2, 0, 0, 1],
  /** Things arriving: dialogs, reveals, route content. Fast start, long settle. */
  enter: [0.16, 1, 0.3, 1],
  /** Things leaving: quick and out of the way. */
  exit: [0.7, 0, 0.84, 0],
} as const satisfies Record<string, CubicBezier>;

export type EasingToken = keyof typeof EASING;

/** Distance a rising element travels, in px (`--motion-shift`). */
export const MOTION_SHIFT = 12;

/** Delay between staggered siblings, in ms (`--stagger-step`). */
export const STAGGER_STEP = 60;

/** Siblings past this index share the last delay, so long lists never trail. */
export const STAGGER_LIMIT = 8;

export const durationVar = (token: DurationToken): string => `var(--duration-${token})`;

export const easingVar = (token: EasingToken): string => `var(--ease-${token})`;

export const easingCss = (token: EasingToken): string =>
  `cubic-bezier(${EASING[token].join(", ")})`;

/** Duration in ms for JavaScript-driven motion: 0 when the visitor asked for reduced motion. */
export const motionDuration = (token: DurationToken, reducedMotion: boolean): number =>
  reducedMotion ? 0 : DURATION[token];

export const staggerDelay = (index: number, step: number = STAGGER_STEP): number =>
  Math.min(Math.max(0, Math.floor(index)), STAGGER_LIMIT) * step;

/**
 * Spring presets are deliberately absent. Every transition on the site has a fixed endpoint
 * and no velocity to carry over (no drag or fling), so a duration and a curve say the same
 * thing in fewer moving parts. Add one only for a gesture that hands over velocity.
 */
