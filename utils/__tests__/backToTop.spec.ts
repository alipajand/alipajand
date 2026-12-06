import {
  BACK_TO_TOP_HIDE_DISTANCE,
  BACK_TO_TOP_MIN_SCROLL,
  BACK_TO_TOP_REVEAL_DISTANCE,
  type BackToTopState,
  nextBackToTopState,
  settleBackToTopState,
} from "utils/backToTop";

const VH = 800;
const MAX = 6000;

const scrollThrough = (
  positions: number[],
  from: BackToTopState = { visible: false, turnY: positions[0] }
) =>
  positions.reduce<BackToTopState>(
    (state, y) => nextBackToTopState(state, { y, vh: VH, max: MAX }),
    from
  );

describe("nextBackToTopState", () => {
  it("should stay hidden while the reader scrolls down", () => {
    expect(scrollThrough([0, 900, 2000, 4000]).visible).toBe(false);
  });

  it("should appear once the reader heads back up from well down the page", () => {
    const deep = scrollThrough([0, 2000, 3000]);
    expect(
      nextBackToTopState(deep, { y: 3000 - BACK_TO_TOP_REVEAL_DISTANCE + 1, vh: VH, max: MAX })
        .visible
    ).toBe(false);
    expect(
      nextBackToTopState(deep, { y: 3000 - BACK_TO_TOP_REVEAL_DISTANCE, vh: VH, max: MAX }).visible
    ).toBe(true);
  });

  it("should add up upward travel spread over several frames", () => {
    expect(scrollThrough([3000, 2990, 2980, 2970, 2960, 2950]).visible).toBe(true);
  });

  it("should hide as soon as the reader scrolls down again", () => {
    const shown = scrollThrough([3000, 2800, 2600]);
    expect(shown.visible).toBe(true);
    expect(
      nextBackToTopState(shown, { y: 2600 + BACK_TO_TOP_HIDE_DISTANCE - 1, vh: VH, max: MAX })
        .visible
    ).toBe(true);
    expect(
      nextBackToTopState(shown, { y: 2600 + BACK_TO_TOP_HIDE_DISTANCE, vh: VH, max: MAX }).visible
    ).toBe(false);
  });

  it("should measure the hide distance from the highest point reached", () => {
    expect(scrollThrough([3000, 2800, 2500, 2505]).visible).toBe(true);
    expect(scrollThrough([3000, 2800, 2500, 2510]).visible).toBe(false);
  });

  it("should not appear within the first screen, or the first 600px on short viewports", () => {
    expect(scrollThrough([3000, 2000, VH - 1]).visible).toBe(false);
    const short = (y: number) => ({ y, vh: 320, max: MAX });
    const deep = nextBackToTopState({ visible: false, turnY: 1500 }, short(1500));
    expect(nextBackToTopState(deep, short(BACK_TO_TOP_MIN_SCROLL - 1)).visible).toBe(false);
    expect(nextBackToTopState(deep, short(BACK_TO_TOP_MIN_SCROLL)).visible).toBe(true);
  });

  it("should show at the very end of the page, where it rests below the footer", () => {
    expect(scrollThrough([0, 3000, MAX]).visible).toBe(true);
    expect(scrollThrough([0, 3000, MAX - 2]).visible).toBe(true);
    expect(scrollThrough([0, 3000, MAX - 100]).visible).toBe(false);
  });

  it("should stay hidden when a page is restored part way down", () => {
    expect(scrollThrough([3000]).visible).toBe(false);
  });
});

describe("settleBackToTopState", () => {
  it("should step away once scrolling stops part way down the page", () => {
    expect(settleBackToTopState({ y: 2600, vh: VH, max: MAX })).toEqual({
      visible: false,
      turnY: 2600,
    });
  });

  it("should stay at the end of the page", () => {
    expect(settleBackToTopState({ y: MAX, vh: VH, max: MAX }).visible).toBe(true);
  });
});
