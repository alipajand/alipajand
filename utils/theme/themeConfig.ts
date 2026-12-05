/** Theme constants and the pre-paint script; safe to import from Server Components. */

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_PREFERENCES: readonly ThemePreference[] = ["light", "dark", "system"];
export const THEME_STORAGE_KEY = "theme";
export const THEME_ATTRIBUTE = "data-theme";
export const THEME_PREFERENCE_ATTRIBUTE = "data-theme-preference";
export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

/** Browser UI colour per theme: the ground token (--color-ink). */
export const THEME_COLOR = { light: "#f3f3ee", dark: "#0f0f0e" } as const;

/**
 * Runs in <head> before the body is parsed, so the first paint already uses the visitor's
 * theme. A stored "light" or "dark" wins; otherwise the operating system decides. Without
 * JavaScript, `color-scheme: light dark` in globals.css follows the system the same way.
 */
export const THEME_SCRIPT = `(function () {
  var root = document.documentElement;
  var stored = null;
  try {
    stored = window.localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
  } catch (error) {}
  var preference = stored === "light" || stored === "dark" ? stored : "system";
  var dark = window.matchMedia ? window.matchMedia(${JSON.stringify(DARK_SCHEME_QUERY)}).matches : true;
  root.setAttribute(${JSON.stringify(THEME_ATTRIBUTE)}, preference === "system" ? (dark ? "dark" : "light") : preference);
  root.setAttribute(${JSON.stringify(THEME_PREFERENCE_ATTRIBUTE)}, preference);
})();`;
