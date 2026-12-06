import { createRandom } from "utils/random";

export interface Sampler {
  uniform: () => number;
  /** Standard normal, by the Box–Muller transform. */
  normal: () => number;
  /** Log-normal around `median`, with `sigma` the spread of its logarithm. */
  logNormal: (median: number, sigma: number) => number;
}

export const createSampler = (seed: number): Sampler => {
  const uniform = createRandom(seed);
  let spare: number | null = null;
  const normal = () => {
    if (spare !== null) {
      const value = spare;
      spare = null;
      return value;
    }
    const u = Math.max(uniform(), Number.EPSILON);
    const v = uniform();
    const radius = Math.sqrt(-2 * Math.log(u));
    spare = radius * Math.sin(2 * Math.PI * v);
    return radius * Math.cos(2 * Math.PI * v);
  };
  return {
    uniform,
    normal,
    logNormal: (median, sigma) => median * Math.exp(sigma * normal()),
  };
};

export const roundTo = (value: number, step: number): number => Math.round(value / step) * step;
