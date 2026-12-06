/**
 * Keyboard steps for exploring a chart. They follow the WAI-ARIA patterns the explorers use:
 * a slider for ordered data, a grid for a matrix, a listbox for an unordered set.
 */

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Slider keys. Page keys move a tenth of the data. Returns null for keys a slider leaves alone. */
export const sliderStep = (key: string, index: number, length: number): number | null => {
  if (length <= 0) return null;
  const page = Math.max(1, Math.round(length / 10));
  switch (key) {
    case "ArrowRight":
    case "ArrowUp":
      return clamp(index + 1, 0, length - 1);
    case "ArrowLeft":
    case "ArrowDown":
      return clamp(index - 1, 0, length - 1);
    case "PageUp":
      return clamp(index + page, 0, length - 1);
    case "PageDown":
      return clamp(index - page, 0, length - 1);
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return null;
  }
};

export interface Cell {
  row: number;
  column: number;
}

/** Grid keys: arrows by one cell, Home/End within the row, Ctrl+Home/End to the corners. */
export const gridStep = (
  key: string,
  cell: Cell,
  rows: number,
  columns: number,
  ctrl = false
): Cell | null => {
  if (rows <= 0 || columns <= 0) return null;
  const at = (row: number, column: number): Cell => ({
    row: clamp(row, 0, rows - 1),
    column: clamp(column, 0, columns - 1),
  });
  switch (key) {
    case "ArrowRight":
      return at(cell.row, cell.column + 1);
    case "ArrowLeft":
      return at(cell.row, cell.column - 1);
    case "ArrowDown":
      return at(cell.row + 1, cell.column);
    case "ArrowUp":
      return at(cell.row - 1, cell.column);
    case "Home":
      return ctrl ? at(0, 0) : at(cell.row, 0);
    case "End":
      return ctrl ? at(rows - 1, columns - 1) : at(cell.row, columns - 1);
    case "PageDown":
      return at(rows - 1, cell.column);
    case "PageUp":
      return at(0, cell.column);
    default:
      return null;
  }
};

/** Listbox keys: up and down, Home and End. */
export const listStep = (key: string, index: number, length: number): number | null => {
  if (length <= 0) return null;
  switch (key) {
    case "ArrowDown":
    case "ArrowRight":
      return clamp(index + 1, 0, length - 1);
    case "ArrowUp":
    case "ArrowLeft":
      return clamp(index - 1, 0, length - 1);
    case "Home":
      return 0;
    case "End":
      return length - 1;
    default:
      return null;
  }
};

/** Index of the value nearest `target` in an ascending list; -1 when the list is empty. */
export const nearestIndex = (sorted: readonly number[], target: number): number => {
  if (!sorted.length) return -1;
  let low = 0;
  let high = sorted.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (sorted[middle] < target) low = middle + 1;
    else high = middle;
  }
  if (low > 0 && Math.abs(sorted[low - 1] - target) <= Math.abs(sorted[low] - target)) {
    return low - 1;
  }
  return low;
};
