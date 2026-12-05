import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  DURATION,
  DURATION_RANGE,
  durationVar,
  EASING,
  easingCss,
  easingVar,
  motionDuration,
  STAGGER_LIMIT,
  STAGGER_STEP,
  staggerDelay,
} from "utils/motion/tokens";

describe("motion tokens", () => {
  it("should keep every duration inside its range from the motion spec", () => {
    Object.entries(DURATION).forEach(([token, ms]) => {
      const [low, high] = DURATION_RANGE[token as keyof typeof DURATION];
      expect(ms).toBeGreaterThanOrEqual(low);
      expect(ms).toBeLessThanOrEqual(high);
    });
  });

  it("should order the scale from instant to viz", () => {
    const values = Object.values(DURATION);
    expect([...values].sort((a, b) => a - b)).toEqual(values);
  });

  it("should keep cubic-bezier x values inside 0..1, as CSS requires", () => {
    Object.values(EASING).forEach(([x1, , x2]) => {
      expect(x1).toBeGreaterThanOrEqual(0);
      expect(x1).toBeLessThanOrEqual(1);
      expect(x2).toBeGreaterThanOrEqual(0);
      expect(x2).toBeLessThanOrEqual(1);
    });
  });

  it("should name the custom properties", () => {
    expect(durationVar("micro")).toBe("var(--duration-micro)");
    expect(easingVar("enter")).toBe("var(--ease-enter)");
    expect(easingCss("standard")).toBe("cubic-bezier(0.2, 0, 0, 1)");
  });

  it("should return no duration under reduced motion", () => {
    expect(motionDuration("layout", false)).toBe(DURATION.layout);
    expect(motionDuration("layout", true)).toBe(0);
  });

  it("should stagger siblings and cap the delay so long lists never trail", () => {
    expect(staggerDelay(0)).toBe(0);
    expect(staggerDelay(2)).toBe(2 * STAGGER_STEP);
    expect(staggerDelay(50)).toBe(STAGGER_LIMIT * STAGGER_STEP);
    expect(staggerDelay(-3)).toBe(0);
    expect(staggerDelay(1.7, 10)).toBe(10);
  });
});

describe("motion tokens mirror", () => {
  const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

  it("should match the duration and easing custom properties", () => {
    Object.entries(DURATION).forEach(([token, ms]) => {
      expect(css).toContain(`--duration-${token}: ${ms}ms;`);
    });
    Object.entries(EASING).forEach(([token, curve]) => {
      expect(css).toContain(`--ease-${token}: cubic-bezier(${curve.join(", ")});`);
    });
  });
});
