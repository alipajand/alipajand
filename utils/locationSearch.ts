const LOCATION_SEARCH_EVENT = "location-search-change";

/** For useSyncExternalStore: back/forward and our own replaceState writes both notify. */
export const subscribeToLocationSearch = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  window.addEventListener(LOCATION_SEARCH_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(LOCATION_SEARCH_EVENT, onChange);
  };
};

export const readLocationSearch = () => window.location.search;

export const readServerLocationSearch = () => "";

/** Replace, not push: narrowing a list is not navigation, so Back should leave the page. */
export const replaceLocationSearch = (search: string) => {
  const { pathname, hash } = window.location;
  window.history.replaceState(window.history.state, "", `${pathname}${search}${hash}`);
  window.dispatchEvent(new Event(LOCATION_SEARCH_EVENT));
};
