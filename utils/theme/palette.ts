import type { ResolvedTheme } from "utils/theme/themeConfig";

/**
 * The colour tokens from app/globals.css, per theme, for code that cannot read CSS: canvas
 * scenes and charts drawn in JavaScript. A Jest test keeps these equal to the stylesheet.
 */
export const THEME_PALETTE = {
  dark: {
    ink: "#0f0f0e",
    ink2: "#1b1b19",
    line: "#ecece6",
    bone: "#d8d8d3",
    bone2: "#c9c9c3",
    mute: "#a3a39c",
    muteInk: "#4b4b46",
    rule: "#5b5b56",
    placeholder: "#6f6f69",
    code: "#cfcfc8",
    bandDim: "#5d5d58",
    media: "#151515",
  },
  light: {
    ink: "#f3f3ee",
    ink2: "#e6e6e0",
    line: "#141413",
    bone: "#262624",
    bone2: "#3b3b38",
    mute: "#4f4f4a",
    muteInk: "#a9a9a2",
    rule: "#8e8e88",
    placeholder: "#74746d",
    code: "#2b2b28",
    bandDim: "#8f8f89",
    media: "#dcdcd6",
  },
} as const satisfies Record<ResolvedTheme, Record<string, string>>;

export type PaletteToken = keyof (typeof THEME_PALETTE)["dark"];

export const CSS_COLOR_TOKENS: Record<PaletteToken, string> = {
  ink: "--color-ink",
  ink2: "--color-ink-2",
  line: "--color-line",
  bone: "--color-bone",
  bone2: "--color-bone-2",
  mute: "--color-mute",
  muteInk: "--color-mute-ink",
  rule: "--color-rule",
  placeholder: "--color-placeholder",
  code: "--color-code",
  bandDim: "--color-band-dim",
  media: "--color-media",
};

/**
 * Chart series. Each categorical colour reaches 3:1 against the ground in its theme, and each
 * series also has its own dash pattern and marker, so a series is never told apart by colour
 * alone. Past four series, label lines directly or split into small multiples.
 */
export const CHART_CATEGORICAL = {
  dark: ["#ecece6", "#c4c4bd", "#9e9e97", "#7d7d77"],
  light: ["#141413", "#3d3d39", "#5c5c57", "#787872"],
} as const satisfies Record<ResolvedTheme, readonly string[]>;

export const CHART_SEQUENTIAL = {
  dark: ["#2b2b28", "#454541", "#62625d", "#81817b", "#a3a39c", "#c7c7c0", "#ecece6"],
  light: ["#dadad3", "#bdbdb6", "#9c9c96", "#7c7c76", "#5c5c57", "#3a3a36", "#141413"],
} as const satisfies Record<ResolvedTheme, readonly string[]>;

export type ChartMarker = "circle" | "square" | "triangle" | "diamond";

export interface ChartSeriesStyle {
  token: string;
  dash: string;
  marker: ChartMarker;
}

export const CHART_SERIES_STYLES: readonly ChartSeriesStyle[] = [
  { token: "--chart-cat-1", dash: "none", marker: "circle" },
  { token: "--chart-cat-2", dash: "6 3", marker: "square" },
  { token: "--chart-cat-3", dash: "2 3", marker: "triangle" },
  { token: "--chart-cat-4", dash: "8 3 2 3", marker: "diamond" },
];

export const chartSeriesStyle = (index: number): ChartSeriesStyle =>
  CHART_SERIES_STYLES[
    ((index % CHART_SERIES_STYLES.length) + CHART_SERIES_STYLES.length) % CHART_SERIES_STYLES.length
  ];

const channel = (value: number): number => {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export const hexToRgb = (hex: string): [number, number, number] => {
  const value = hex.replace("#", "");
  return [0, 2, 4].map((start) => parseInt(value.slice(start, start + 2), 16)) as [
    number,
    number,
    number,
  ];
};

export const relativeLuminance = (hex: string): number => {
  const [r, g, b] = hexToRgb(hex).map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG 2.x contrast ratio between two opaque hex colours. */
export const contrastRatio = (a: string, b: string): number => {
  const [high, low] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
};

/** Values a canvas scene needs, read for the theme on screen when its setup runs. */
export interface CanvasPalette {
  ink: string;
  ink2: string;
  line: string;
  muteInk: string;
  lineRgb: string;
  muteRgb: string;
}

export const canvasPalette = (theme: ResolvedTheme): CanvasPalette => {
  const palette = THEME_PALETTE[theme];
  return {
    ink: palette.ink,
    ink2: palette.ink2,
    line: palette.line,
    muteInk: palette.muteInk,
    lineRgb: hexToRgb(palette.line).join(","),
    muteRgb: hexToRgb(palette.mute).join(","),
  };
};
