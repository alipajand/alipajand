/**
 * @jest-environment node
 */
import { createRandom, randomBetween } from "utils/random";

describe("createRandom", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = createRandom(7);
    const b = createRandom(7);
    const first = Array.from({ length: 5 }, a);
    expect(Array.from({ length: 5 }, b)).toEqual(first);
    expect(first.every((value) => value >= 0 && value < 1)).toBe(true);
    expect(Array.from({ length: 5 }, createRandom(8))).not.toEqual(first);
  });

  it("draws whole numbers inside a range", () => {
    const random = createRandom(1);
    const values = Array.from({ length: 50 }, () => randomBetween(random, 100, 200));
    expect(values.every((value) => Number.isInteger(value) && value >= 100 && value <= 200)).toBe(
      true
    );
  });
});
