export type ListStrategy = "full" | "paged" | "windowed";

export const LIST_STRATEGIES: readonly ListStrategy[] = ["full", "paged", "windowed"];

export const LIST_SIZES = [100, 1_000, 10_000, 50_000, 100_000] as const;

/** Above this many rows a full render can stall the tab for seconds, so the lab refuses it. */
export const FULL_RENDER_LIMIT = 10_000;

export const PAGE_SIZE = 50;
export const ROW_HEIGHT = 36;
export const VIEWPORT_HEIGHT = 360;
export const OVERSCAN = 6;

/** Elements per row: the row and its four cells. */
export const NODES_PER_ROW = 5;

export const isAllowed = (strategy: ListStrategy, count: number): boolean =>
  strategy !== "full" || count <= FULL_RENDER_LIMIT;

export interface RowRange {
  /** Index of the first rendered row. */
  start: number;
  /** One past the last rendered row. */
  end: number;
}

/** The rows a windowed list renders: the visible ones plus `overscan` on each side. */
export const windowRange = ({
  scrollTop,
  count,
  viewportHeight = VIEWPORT_HEIGHT,
  rowHeight = ROW_HEIGHT,
  overscan = OVERSCAN,
}: {
  scrollTop: number;
  count: number;
  viewportHeight?: number;
  rowHeight?: number;
  overscan?: number;
}): RowRange => {
  if (count <= 0) return { start: 0, end: 0 };
  const maxScroll = Math.max(0, count * rowHeight - viewportHeight);
  const top = Math.min(Math.max(0, scrollTop), maxScroll);
  const first = Math.floor(top / rowHeight);
  const visible = Math.ceil(viewportHeight / rowHeight) + 1;
  return {
    start: Math.max(0, first - overscan),
    end: Math.min(count, first + visible + overscan),
  };
};

export const pageCount = (count: number, pageSize = PAGE_SIZE): number =>
  Math.max(1, Math.ceil(count / pageSize));

export const pageRange = (page: number, count: number, pageSize = PAGE_SIZE): RowRange => {
  const last = pageCount(count, pageSize) - 1;
  const current = Math.min(Math.max(0, Math.floor(page)), last);
  return { start: current * pageSize, end: Math.min(count, (current + 1) * pageSize) };
};

const renderedRange = (
  strategy: ListStrategy,
  count: number,
  position: { page?: number; scrollTop?: number } = {}
): RowRange => {
  if (strategy === "full") return { start: 0, end: count };
  if (strategy === "paged") return pageRange(position.page ?? 0, count);
  return windowRange({ scrollTop: position.scrollTop ?? 0, count });
};

export const renderedRows = (
  strategy: ListStrategy,
  count: number,
  position?: { page?: number; scrollTop?: number }
): number => {
  const { start, end } = renderedRange(strategy, count, position);
  return end - start;
};

/** The elements inside the list for a strategy, which the lab checks against the real DOM. */
export const expectedListNodes = (
  strategy: ListStrategy,
  count: number,
  position?: { page?: number; scrollTop?: number }
): number => renderedRows(strategy, count, position) * NODES_PER_ROW;
