import { useSyncExternalStore } from "react";

import {
  DARK_SCHEME_QUERY,
  type ResolvedTheme,
  THEME_ATTRIBUTE,
  THEME_COLOR,
  THEME_PREFERENCE_ATTRIBUTE,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "utils/theme/themeConfig";

export {
  DARK_SCHEME_QUERY,
  type ResolvedTheme,
  THEME_ATTRIBUTE,
  THEME_COLOR,
  THEME_PREFERENCE_ATTRIBUTE,
  THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "utils/theme/themeConfig";

const isStoredPreference = (value: unknown): value is "light" | "dark" =>
  value === "light" || value === "dark";

const listeners = new Set<() => void>();
let preference: ThemePreference | null = null;

const readStored = (): ThemePreference => {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isStoredPreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
};

const darkQuery = (): MediaQueryList | null =>
  typeof window.matchMedia === "function" ? window.matchMedia(DARK_SCHEME_QUERY) : null;

export const resolveTheme = (value: ThemePreference): ResolvedTheme => {
  if (value !== "system") return value;
  const query = darkQuery();
  return !query || query.matches ? "dark" : "light";
};

const syncThemeColor = (theme: ResolvedTheme) => {
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute("content", THEME_COLOR[theme]);
  });
};

export const THEME_SWITCHING_ATTRIBUTE = "data-theme-switching";

/**
 * Colour transitions on hover states would otherwise play all at once when the theme flips,
 * smearing the change across a quarter second. Suspend them for the frame that switches.
 */
const suspendTransitions = (root: HTMLElement) => {
  if (typeof window.requestAnimationFrame !== "function") return;
  root.setAttribute(THEME_SWITCHING_ATTRIBUTE, "");
  window.requestAnimationFrame(() =>
    window.requestAnimationFrame(() => root.removeAttribute(THEME_SWITCHING_ATTRIBUTE))
  );
};

const apply = (value: ThemePreference) => {
  const root = document.documentElement;
  const theme = resolveTheme(value);
  const current = root.getAttribute(THEME_ATTRIBUTE);
  // The first application is not a switch: the head script already painted this theme.
  if (current && current !== theme) suspendTransitions(root);
  root.setAttribute(THEME_ATTRIBUTE, theme);
  root.setAttribute(THEME_PREFERENCE_ATTRIBUTE, value);
  syncThemeColor(theme);
};

const notify = () => listeners.forEach((listener) => listener());

export const getThemePreference = (): ThemePreference => {
  if (preference === null) preference = readStored();
  return preference;
};

export const getResolvedTheme = (): ResolvedTheme => {
  const attribute = document.documentElement.getAttribute(THEME_ATTRIBUTE);
  return attribute === "light" || attribute === "dark"
    ? attribute
    : resolveTheme(getThemePreference());
};

export const setThemePreference = (value: ThemePreference): void => {
  preference = value;
  try {
    if (value === "system") window.localStorage.removeItem(THEME_STORAGE_KEY);
    else window.localStorage.setItem(THEME_STORAGE_KEY, value);
  } catch {}
  apply(value);
  notify();
};

const resync = () => {
  const stored = readStored();
  const changed = stored !== preference;
  preference = stored;
  apply(stored);
  if (changed || stored === "system") notify();
};

const onSchemeChange = () => {
  if (getThemePreference() !== "system") return;
  apply("system");
  notify();
};

const onStorage = (event: StorageEvent) => {
  if (event.key === THEME_STORAGE_KEY || event.key === null) resync();
};

const onPageShow = (event: PageTransitionEvent) => {
  if (event.persisted) resync();
};

export const subscribeTheme = (listener: () => void): (() => void) => {
  if (listeners.size === 0) {
    darkQuery()?.addEventListener("change", onSchemeChange);
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
    apply(getThemePreference());
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      darkQuery()?.removeEventListener("change", onSchemeChange);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
    }
  };
};

/** The visitor's choice; null while server rendering, when it is not known yet. */
export const useThemePreference = (): ThemePreference | null =>
  useSyncExternalStore(subscribeTheme, getThemePreference, () => null);

/** The theme on screen. Server rendering assumes the reference dark theme. */
export const useResolvedTheme = (): ResolvedTheme =>
  useSyncExternalStore(subscribeTheme, getResolvedTheme, () => "dark");

export const resetThemeForTests = (): void => {
  preference = null;
  listeners.clear();
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  document.documentElement.removeAttribute(THEME_PREFERENCE_ATTRIBUTE);
  document.documentElement.removeAttribute(THEME_SWITCHING_ATTRIBUTE);
  window.removeEventListener("storage", onStorage);
  window.removeEventListener("pageshow", onPageShow);
};
