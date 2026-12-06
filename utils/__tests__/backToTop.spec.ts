import { BACK_TO_TOP_MIN_SCROLL, isBackToTopVisible } from "utils/backToTop";

describe("isBackToTopVisible", () => {
  it("should stay hidden at the top and within the first screen", () => {
    expect(isBackToTopVisible(0, 900)).toBe(false);
    expect(isBackToTopVisible(899, 900)).toBe(false);
  });

  it("should appear once the reader is a full screen down", () => {
    expect(isBackToTopVisible(900, 900)).toBe(true);
    expect(isBackToTopVisible(4000, 900)).toBe(true);
  });

  it("should wait for a minimum distance on short viewports", () => {
    expect(isBackToTopVisible(400, 320)).toBe(false);
    expect(isBackToTopVisible(BACK_TO_TOP_MIN_SCROLL, 320)).toBe(true);
  });
});
