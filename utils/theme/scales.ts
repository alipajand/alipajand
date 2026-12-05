/**
 * The non-colour tokens from app/globals.css, by name and value, for pages that document them.
 * Nothing styles from these; a Jest test keeps every value equal to the stylesheet.
 */

export interface TokenEntry {
  name: string;
  value: string;
  use: string;
}

export const SPACE_TOKENS: readonly TokenEntry[] = [
  { name: "--space-1", value: "6px", use: "The smallest gap, such as icon to label." },
  { name: "--space-2", value: "12px", use: "Gaps inside a component." },
  { name: "--space-3", value: "16px", use: "Padding inside panels." },
  { name: "--space-4", value: "24px", use: "Gaps between components." },
  { name: "--space-5", value: "34px", use: "Space around section heads." },
];

export const TYPE_TOKENS: readonly TokenEntry[] = [
  { name: "--text-page-head", value: "clamp(34px, 5.4vw, 88px)", use: "Page titles." },
  { name: "--text-section", value: "clamp(28px, 3vw, 50px)", use: "Section titles." },
  { name: "--text-card", value: "clamp(20px, 2vw, 30px)", use: "Card and group titles." },
  { name: "--text-lead", value: "clamp(19px, 1.6vw, 23px)", use: "The first paragraph." },
  { name: "--text-article", value: "18px", use: "Long-form reading." },
  { name: "--text-body", value: "17px", use: "Interface and body text." },
  { name: "--text-caption", value: "15px", use: "Captions and secondary text." },
  { name: "--text-code", value: "14px", use: "Code blocks." },
  { name: "--text-label", value: "12px", use: "Mono labels, uppercase and tracked." },
];

export const LEADING_TOKENS: readonly TokenEntry[] = [
  { name: "--leading-display", value: "0.9", use: "Display and section titles." },
  { name: "--leading-body", value: "1.55", use: "Body text." },
  { name: "--leading-code", value: "1.6", use: "Code." },
  { name: "--tracking-label", value: "0.08em", use: "Mono labels." },
  { name: "--tracking-chip", value: "0.04em", use: "Chips." },
];

export const SHAPE_TOKENS: readonly TokenEntry[] = [
  { name: "--stroke-hairline", value: "1px", use: "Every rule and border." },
  { name: "--stroke-progress", value: "2px", use: "Progress lines and the focus ring." },
  { name: "--radius-pill", value: "99px", use: "Chips and switches; everything else is square." },
];

export const FOCUS_TOKENS: readonly TokenEntry[] = [
  { name: "--focus-width", value: "var(--stroke-progress)", use: "Ring thickness: 2px." },
  { name: "--focus-offset", value: "3px", use: "Gap between the element and the ring." },
  {
    name: "--color-focus",
    value: "var(--color-line)",
    use: "The text colour, so it contrasts like text.",
  },
];

export const LAYOUT_TOKENS: readonly TokenEntry[] = [
  { name: "--page-max", value: "1440px", use: "Widest the page grows." },
  { name: "--grid-columns", value: "12", use: "Columns in the page grid." },
  {
    name: "--gutter-l",
    value: "max(16px, env(safe-area-inset-left, 0px))",
    use: "Left gutter, clear of a notch.",
  },
  {
    name: "--gutter-r",
    value: "max(16px, env(safe-area-inset-right, 0px))",
    use: "Right gutter, clear of a notch.",
  },
];

export const ELEVATION_TOKENS: readonly TokenEntry[] = [
  { name: "--surface-0", value: "var(--color-ink)", use: "The page." },
  { name: "--surface-1", value: "var(--color-ink-2)", use: "One step up: panels, code, hover." },
  { name: "--z-raised", value: "1", use: "The header and local stacking." },
  { name: "--z-sticky", value: "5", use: "Sticky rails." },
  { name: "--z-skip", value: "20", use: "The skip link." },
  { name: "--z-overlay", value: "50", use: "Toasts and tooltips, which are not in the top layer." },
];

export const BREAKPOINT_TOKENS: readonly TokenEntry[] = [
  { name: "--breakpoint-narrow", value: "420px", use: "Small-phone adjustments." },
  {
    name: "--breakpoint-menu",
    value: "520px",
    use: "At or below it, the header collapses into a menu.",
  },
  { name: "--breakpoint-stack", value: "760px", use: "Most multi-column layouts stack." },
  {
    name: "--breakpoint-split",
    value: "960px",
    use: "Side rails and split panels go single-column.",
  },
  {
    name: "--breakpoint-nav",
    value: "1180px",
    use: "At or below it, the header navigation tightens.",
  },
];
