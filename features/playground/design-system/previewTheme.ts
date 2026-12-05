import type { CSSProperties } from "react";

import {
  CHART_CATEGORICAL,
  CHART_SEQUENTIAL,
  CSS_COLOR_TOKENS,
  type PaletteToken,
  THEME_PALETTE,
} from "utils/theme/palette";
import type { ResolvedTheme } from "utils/theme/themeConfig";

/**
 * Custom properties in :root that point at a colour token. A var() in a custom property is
 * substituted where it is declared, so these hold the page theme's colour until they are
 * declared again inside the preview. A test checks this list against app/globals.css.
 */
export const PREVIEW_TOKEN_ALIASES: Readonly<Record<string, string>> = {
  "--color-focus": "--color-line",
  "--surface-0": "--color-ink",
  "--surface-1": "--color-ink-2",
  "--chart-grid": "--color-rule",
  "--chart-axis": "--color-mute",
  "--tone-fg": "--color-line",
  "--tone-bg": "--color-ink",
  "--tone-mute": "--color-mute",
  "--tone-rule": "--color-rule",
};

/**
 * Inline custom properties that put one theme inside an element. The stylesheet's tokens are
 * light-dark() pairs resolved on :root, so color-scheme on a descendant is not enough: the
 * values themselves are declared again, from the palette mirror Jest keeps equal to the CSS.
 */
export const previewThemeStyle = (theme: ResolvedTheme): CSSProperties => {
  const palette = THEME_PALETTE[theme];
  const style: Record<string, string> = { colorScheme: theme };
  for (const token of Object.keys(CSS_COLOR_TOKENS) as PaletteToken[]) {
    style[CSS_COLOR_TOKENS[token]] = palette[token];
  }
  CHART_CATEGORICAL[theme].forEach((value, index) => {
    style[`--chart-cat-${index + 1}`] = value;
  });
  CHART_SEQUENTIAL[theme].forEach((value, index) => {
    style[`--chart-seq-${index + 1}`] = value;
  });
  for (const [alias, token] of Object.entries(PREVIEW_TOKEN_ALIASES)) {
    style[alias] = `var(${token})`;
  }
  return style as CSSProperties;
};
