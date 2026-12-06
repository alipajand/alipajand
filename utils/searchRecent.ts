import { SEARCH_RECENT_LIMIT } from "data/search";

export const SEARCH_RECENT_STORAGE_KEY = "search-recent";

const storage = (): Storage | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

/** Destinations opened from search, newest first. Unreadable or foreign values read as none. */
export const readRecentSearches = (): string[] => {
  try {
    const value: unknown = JSON.parse(storage()?.getItem(SEARCH_RECENT_STORAGE_KEY) ?? "[]");
    return Array.isArray(value)
      ? value
          .filter((href): href is string => typeof href === "string" && href.startsWith("/"))
          .slice(0, SEARCH_RECENT_LIMIT)
      : [];
  } catch {
    return [];
  }
};

export const rememberRecentSearch = (href: string): void => {
  const next = [href, ...readRecentSearches().filter((item) => item !== href)].slice(
    0,
    SEARCH_RECENT_LIMIT
  );
  try {
    storage()?.setItem(SEARCH_RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private browsing or a full quota: search still works, it just forgets.
  }
};
