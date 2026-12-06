/** Below this the top is a short scroll away anyway. */
export const BACK_TO_TOP_MIN_SCROLL = 600;

/** Shown once the reader is at least a screen, and never less than 600px, down the page. */
export const isBackToTopVisible = (scrollY: number, viewportHeight: number): boolean =>
  scrollY >= Math.max(viewportHeight, BACK_TO_TOP_MIN_SCROLL);
