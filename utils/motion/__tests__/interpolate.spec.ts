import {
  cubicBezier,
  easingFunction,
  interpolateArray,
  interpolateNumber,
  interpolateRecord,
  keyedTransition,
  lerp,
  linear,
} from "utils/motion/interpolate";
import { EASING } from "utils/motion/tokens";

describe("cubicBezier", () => {
  it("should pin the endpoints and clamp progress outside 0..1", () => {
    const ease = cubicBezier(EASING.standard);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(-1)).toBe(0);
    expect(ease(2)).toBe(1);
  });

  it("should match known points of the CSS curves", () => {
    expect(cubicBezier([0, 0, 1, 1])(0.3)).toBeCloseTo(0.3, 4);
    // ease-in-out is symmetric around the midpoint.
    expect(cubicBezier([0.42, 0, 0.58, 1])(0.5)).toBeCloseTo(0.5, 4);
    expect(cubicBezier(EASING.enter)(0.5)).toBeGreaterThan(0.9);
    expect(cubicBezier(EASING.exit)(0.5)).toBeLessThan(0.2);
  });

  it("should solve flat-sloped curves by bisection", () => {
    const ease = cubicBezier([0, 0.5, 0, 0.5]);
    const values = [0.1, 0.25, 0.5, 0.75, 0.9].map(ease);
    values.reduce((previous, value) => {
      expect(value).toBeGreaterThanOrEqual(previous);
      return value;
    }, 0);
  });

  it("should be monotonic for every token", () => {
    Object.keys(EASING).forEach((token) => {
      const ease = easingFunction(token as keyof typeof EASING);
      let previous = 0;
      for (let t = 0; t <= 1; t += 0.05) {
        const value = ease(t);
        expect(value).toBeGreaterThanOrEqual(previous - 1e-6);
        previous = value;
      }
    });
  });
});

describe("easingFunction", () => {
  it("should accept a token, a custom function or nothing", () => {
    expect(easingFunction(linear)(0.4)).toBe(0.4);
    expect(easingFunction()(0.5)).toBe(easingFunction("standard")(0.5));
    expect(linear(3)).toBe(1);
  });
});

describe("interpolation", () => {
  it("should interpolate numbers", () => {
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(interpolateNumber(0, -8)(0.5)).toBe(-4);
  });

  it("should grow new points from the last existing point", () => {
    const step = interpolateArray([0, 10], [10, 20, 30]);
    expect(step(0)).toEqual([0, 10, 10]);
    expect(step(0.5)).toEqual([5, 15, 20]);
    expect(step(1)).toEqual([10, 20, 30]);
  });

  it("should collapse removed points onto the last remaining point", () => {
    const step = interpolateArray([0, 10, 20], [10]);
    expect(step(0.5)).toEqual([5, 10, 15]);
    expect(step(1)).toEqual([10]);
    expect(interpolateArray([], [4])(0)).toEqual([0]);
  });

  it("should interpolate shared numeric fields and take the rest from the target", () => {
    const step = interpolateRecord({ x: 0, y: 10, label: "a" }, { x: 10, y: 20, label: "b" });
    expect(step(0.5)).toEqual({ x: 5, y: 15, label: "b" });
  });
});

describe("keyedTransition", () => {
  it("should split a data change into enter, update and exit by key", () => {
    const previous = [
      { id: "a", v: 1 },
      { id: "b", v: 2 },
      { id: "c", v: 3 },
    ];
    const next = [
      { id: "c", v: 30 },
      { id: "d", v: 4 },
      { id: "a", v: 10 },
    ];
    const result = keyedTransition(previous, next, (item) => item.id);
    expect(result.enter).toEqual([{ id: "d", v: 4 }]);
    expect(result.update).toEqual([
      { from: { id: "c", v: 3 }, to: { id: "c", v: 30 } },
      { from: { id: "a", v: 1 }, to: { id: "a", v: 10 } },
    ]);
    expect(result.exit).toEqual([{ id: "b", v: 2 }]);
  });
});
