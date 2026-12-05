import type { PaletteToken } from "utils/theme/palette";

export const FOUNDATIONS_SECTION = {
  id: "foundations",
  title: "Foundations",
  lede: [
    "The tokens under every component, with the values the stylesheet resolves them to. Colours are shown in both themes side by side, whatever theme this page is in.",
  ],
};

export const FOUNDATION_BLOCKS = {
  colour: { id: "foundations-colour", title: "Colour" },
  contrast: { id: "foundations-contrast", title: "Contrast" },
  type: { id: "foundations-type", title: "Typography" },
  spacing: { id: "foundations-spacing", title: "Spacing" },
  layout: { id: "foundations-layout", title: "Layout and breakpoints" },
  shape: { id: "foundations-shape", title: "Borders, radius and elevation" },
  focus: { id: "foundations-focus", title: "Focus" },
  icons: { id: "foundations-icons", title: "Iconography" },
  motion: { id: "foundations-motion", title: "Motion" },
} as const;

export const COLOUR_INTRO =
  "Colour tokens are roles, not hues: ink is the ground, line is the text, bone is the one contrasting band. There is no accent colour; a selected or lit state is an inversion.";

export const COLOUR_ROLES: Record<PaletteToken, string> = {
  ink: "The ground.",
  ink2: "One surface step up: panels, code blocks.",
  line: "Text, rules that carry meaning, the focus ring.",
  bone: "The contrasting band behind diagrams and tickers.",
  bone2: "A second band tone.",
  mute: "Secondary text on ink. The only one.",
  muteInk: "Labels on the bone band.",
  rule: "Decorative hairlines.",
  placeholder: "Form placeholders.",
  code: "Code text on ink-2.",
  bandDim: "Dimmed rows on the bone band.",
  media: "Letterbox behind loading screenshots.",
};

export const COLOUR_TABLE_HEADERS = {
  token: "Token",
  light: "Light",
  dark: "Dark",
  role: "Role",
};

export type ContrastTarget = "text" | "non-text" | "decorative";

export interface ContrastPair {
  foreground: PaletteToken;
  background: PaletteToken;
  target: ContrastTarget;
}

/** The pairings the components use, with the WCAG 2 minimum each has to meet. */
export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  { foreground: "line", background: "ink", target: "text" },
  { foreground: "line", background: "ink2", target: "text" },
  { foreground: "mute", background: "ink", target: "text" },
  { foreground: "mute", background: "ink2", target: "text" },
  { foreground: "ink", background: "bone", target: "text" },
  { foreground: "ink", background: "bone2", target: "text" },
  { foreground: "muteInk", background: "bone", target: "text" },
  { foreground: "muteInk", background: "line", target: "text" },
  { foreground: "code", background: "ink2", target: "text" },
  { foreground: "bandDim", background: "bone", target: "text" },
  { foreground: "placeholder", background: "ink", target: "non-text" },
  { foreground: "rule", background: "ink", target: "decorative" },
];

export const CONTRAST_MINIMUM: Record<ContrastTarget, number | null> = {
  text: 4.5,
  "non-text": 3,
  decorative: null,
};

export const CONTRAST_TARGET_LABELS: Record<ContrastTarget, string> = {
  text: "Text, 4.5:1",
  "non-text": "Non-text, 3:1",
  decorative: "Decorative, none",
};

export const CONTRAST_INTRO =
  "Ratios are computed here with the WCAG 2 formula from the token values, the same values a test checks against the stylesheet. A ratio is necessary, not sufficient: size, weight and what sits behind the text still matter.";

export const CONTRAST_EVIDENCE_SOURCE = "WCAG 2 formula on the token values";

export const CONTRAST_TABLE_HEADERS = {
  pair: "Pair",
  target: "Minimum",
  light: "Light",
  dark: "Dark",
};

export const CONTRAST_PASS = "passes";
export const CONTRAST_FAIL = "below minimum";

export const TYPE_INTRO =
  "Archivo for text and display, Geist Mono for labels and code. Fluid sizes clamp between the phone size and the 1440px desktop size.";
export const TYPE_SAMPLE = "Ship the boring version first";

export const SPACING_INTRO =
  "A short scale; components use these steps rather than one-off values.";

export const LAYOUT_INTRO =
  "A twelve-column page up to 1440px with safe-area gutters. Breakpoints are written as raw widths in media queries, since custom properties can't be used there; these names document them.";

export const SHAPE_INTRO =
  "The system is square and drawn with 1px hairlines. Elevation is a surface step and a hairline, never a shadow; dialogs and popovers use the browser's top layer instead of a z-index.";

export const FOCUS_INTRO =
  "Every focusable element gets the same ring on :focus-visible: 2px in the text colour, 3px off the element, so it contrasts with the ground as much as text does.";
export const FOCUS_SAMPLE_LABEL = "Focus ring, drawn permanently for this sample";

export const ICONS_INTRO =
  "Four inline SVG icons, drawn in currentColor and hidden from assistive technology; the text next to them carries the meaning. There is no icon font.";
export const ICONS = [
  { name: "Spark", use: "Section and ticker markers." },
  { name: "Ring", use: "Decorative marker." },
  { name: "Chev", use: "Link rows and calls to action." },
  { name: "BandChevron", use: "Flow bands." },
] as const;

export const MOTION_INTRO =
  "Six durations and four curves. With reduced motion requested, the stylesheet turns off every CSS animation and transition, and scripted motion reads a duration of zero.";
export const MOTION_PLAY_LABEL = "Play";
export const MOTION_RESET_LABEL = "Back to start";
export const MOTION_EASING_LABEL = "Curve";
export const MOTION_REDUCED_NOTE =
  "Your system asks for reduced motion, so the markers jump instead of moving. That is the behaviour being demonstrated.";
export const MOTION_TABLE_HEADERS = { name: "Token", value: "Value", range: "Range", use: "Use" };
export const MOTION_USES: Record<string, string> = {
  instant: "Press feedback, focus and toggle state.",
  micro: "Hover colour, chip and link feedback.",
  component: "Disclosures, dialogs, tabs, route fade.",
  layout: "Layout and size changes, drawers.",
  editorial: "Headings and image reveals.",
  viz: "Sequenced chart and graph transitions.",
};

export const SCALE_TABLE_HEADERS = { name: "Token", value: "Value", use: "Use", sample: "Sample" };
