import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  canvasPalette,
  CHART_CATEGORICAL,
  CHART_SEQUENTIAL,
  CHART_SERIES_STYLES,
  chartSeriesStyle,
  contrastRatio,
  CSS_COLOR_TOKENS,
  hexToRgb,
  type PaletteToken,
  THEME_PALETTE,
} from "utils/theme/palette";
import { THEME_COLOR } from "utils/theme/themeConfig";

const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

/** The first declaration of a custom property: the light-dark() pair in @theme or :root. */
const lightDark = (property: string): { light: string; dark: string } => {
  const match = css.match(
    new RegExp(`${property}:\\s*light-dark\\((#[0-9a-f]{6}),\\s*(#[0-9a-f]{6})\\)`, "i")
  );
  if (!match) throw new Error(`${property} is not a light-dark() pair in globals.css`);
  return { light: match[1].toLowerCase(), dark: match[2].toLowerCase() };
};

/** The value in the @supports fallback, which must stay the dark side. */
const fallback = (property: string): string | undefined => {
  const block = css.slice(css.indexOf("@supports not (color: light-dark"));
  return block.match(new RegExp(`${property}:\\s*(#[0-9a-f]{6})`, "i"))?.[1].toLowerCase();
};

const tokens = Object.keys(CSS_COLOR_TOKENS) as PaletteToken[];
const THEMES = ["dark", "light"] as const;

describe("palette mirror", () => {
  it.each(tokens)("should match globals.css for %s in both themes", (token) => {
    const property = CSS_COLOR_TOKENS[token];
    const pair = lightDark(property);
    expect(THEME_PALETTE.light[token]).toBe(pair.light);
    expect(THEME_PALETTE.dark[token]).toBe(pair.dark);
    expect(fallback(property)).toBe(pair.dark);
  });

  it("should match the chart ramps in globals.css", () => {
    CHART_CATEGORICAL.dark.forEach((dark, i) => {
      expect(lightDark(`--chart-cat-${i + 1}`)).toEqual({
        light: CHART_CATEGORICAL.light[i],
        dark,
      });
    });
    CHART_SEQUENTIAL.dark.forEach((dark, i) => {
      expect(lightDark(`--chart-seq-${i + 1}`)).toEqual({
        light: CHART_SEQUENTIAL.light[i],
        dark,
      });
    });
  });

  it("should use the ground colour for the browser UI", () => {
    expect(THEME_COLOR.dark).toBe(THEME_PALETTE.dark.ink);
    expect(THEME_COLOR.light).toBe(THEME_PALETTE.light.ink);
  });
});

describe("contrast", () => {
  const TEXT = 4.5;
  const NON_TEXT = 3;

  it.each(THEMES)("should keep every text pairing at AA in the %s theme", (theme) => {
    const p = THEME_PALETTE[theme];
    const pairs: Array<[string, string, number]> = [
      [p.line, p.ink, TEXT],
      [p.line, p.ink2, TEXT],
      [p.mute, p.ink, TEXT],
      [p.mute, p.ink2, TEXT],
      [p.code, p.ink2, TEXT],
      [p.ink, p.bone, TEXT],
      [p.ink, p.bone2, TEXT],
      [p.muteInk, p.bone, TEXT],
      [p.muteInk, p.line, TEXT],
      [p.bandDim, p.bone, TEXT],
      [p.placeholder, p.ink, NON_TEXT],
    ];
    pairs.forEach(([fg, bg, minimum]) => {
      expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(minimum);
    });
  });

  it.each(THEMES)("should give each chart series 3:1 against the %s ground", (theme) => {
    CHART_CATEGORICAL[theme].forEach((colour) => {
      expect(contrastRatio(colour, THEME_PALETTE[theme].ink)).toBeGreaterThanOrEqual(NON_TEXT);
    });
  });

  it("should never rely on colour alone to tell chart series apart", () => {
    const dashes = new Set(CHART_SERIES_STYLES.map((style) => style.dash));
    const markers = new Set(CHART_SERIES_STYLES.map((style) => style.marker));
    expect(dashes.size).toBe(CHART_SERIES_STYLES.length);
    expect(markers.size).toBe(CHART_SERIES_STYLES.length);
    expect(chartSeriesStyle(4)).toBe(CHART_SERIES_STYLES[0]);
    expect(chartSeriesStyle(-1)).toBe(CHART_SERIES_STYLES[3]);
  });

  it("should compute WCAG ratios", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
    expect(hexToRgb("#0f0f0e")).toEqual([15, 15, 14]);
  });
});

describe("canvasPalette", () => {
  it("should hand canvas scenes the colours of the theme on screen", () => {
    expect(canvasPalette("dark")).toEqual({
      ink: "#0f0f0e",
      ink2: "#1b1b19",
      line: "#ecece6",
      muteInk: "#4b4b46",
      lineRgb: "236,236,230",
      muteRgb: "163,163,156",
    });
    expect(canvasPalette("light").ink).toBe(THEME_PALETTE.light.ink);
  });
});
