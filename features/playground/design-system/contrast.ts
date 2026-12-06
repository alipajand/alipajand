/** Two decimals, rounded down, so a ratio never reads as passing when it falls just short. */
export const formatRatio = (ratio: number) => `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`;
