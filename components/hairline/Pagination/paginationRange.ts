export type PageSlot = number | "gap";

const run = (from: number, to: number): number[] =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

/**
 * The page numbers to show: the first and last, the current page with `siblings` on each side,
 * and a gap where pages are skipped. The number of slots stays constant as the current page
 * moves, and a gap always stands for at least two pages.
 */
export const paginationRange = (page: number, pageCount: number, siblings = 1): PageSlot[] => {
  if (pageCount <= 0) return [];
  const slots = siblings * 2 + 5;
  if (pageCount <= slots) return run(1, pageCount);

  const current = Math.min(Math.max(1, Math.round(page)), pageCount);
  const first = Math.max(current - siblings, 1);
  const last = Math.min(current + siblings, pageCount);
  const leftGap = first > 3;
  const rightGap = last < pageCount - 2;
  const edge = siblings * 2 + 3;

  if (!leftGap) return [...run(1, edge), "gap", pageCount];
  if (!rightGap) return [1, "gap", ...run(pageCount - edge + 1, pageCount)];
  return [1, "gap", ...run(first, last), "gap", pageCount];
};
