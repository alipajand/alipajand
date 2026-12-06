/** Below this the top is a short scroll away anyway. */
export const BACK_TO_TOP_MIN_SCROLL = 600;

/** Upward travel that reads as heading back rather than a bounce at the end of a fling. */
export const BACK_TO_TOP_REVEAL_DISTANCE = 48;

/** Any real downward travel means the reader is reading again. */
export const BACK_TO_TOP_HIDE_DISTANCE = 8;

/** Long enough to reach the link after the scroll stops, short enough not to linger over text. */
export const BACK_TO_TOP_GRACE_MS = 2500;

/** Within this distance of the end the link sits in its own band below the footer. */
const END_TOLERANCE = 4;

export interface BackToTopScroll {
  y: number;
  vh: number;
  max: number;
}

/**
 * `turnY` is the scroll position the next change is measured from: the deepest point reached
 * while the link is hidden, and the highest while it is shown.
 */
export interface BackToTopState {
  visible: boolean;
  turnY: number;
}

export const initialBackToTopState = (y: number): BackToTopState => ({ visible: false, turnY: y });

export const isAtPageEnd = ({ y, max }: BackToTopScroll): boolean => max - y <= END_TOLERANCE;

const isFarEnough = ({ y, vh }: BackToTopScroll): boolean =>
  y >= Math.max(vh, BACK_TO_TOP_MIN_SCROLL);

/**
 * Shown while the reader scrolls back up from well down the page, hidden again as soon as they
 * scroll down, and always shown at the very end, where it no longer floats over the page.
 */
export const nextBackToTopState = (
  state: BackToTopState,
  scroll: BackToTopScroll
): BackToTopState => {
  const { y } = scroll;
  if (isAtPageEnd(scroll)) return { visible: true, turnY: y };
  if (!isFarEnough(scroll)) return { visible: false, turnY: y };
  if (!state.visible) {
    const deepest = Math.max(state.turnY, y);
    return deepest - y >= BACK_TO_TOP_REVEAL_DISTANCE
      ? { visible: true, turnY: y }
      : { visible: false, turnY: deepest };
  }
  const highest = Math.min(state.turnY, y);
  return y - highest >= BACK_TO_TOP_HIDE_DISTANCE
    ? { visible: false, turnY: y }
    : { visible: true, turnY: highest };
};

/** Once scrolling has stopped for the grace period the link steps away, except at the end. */
export const settleBackToTopState = (scroll: BackToTopScroll): BackToTopState => ({
  visible: isAtPageEnd(scroll),
  turnY: scroll.y,
});
