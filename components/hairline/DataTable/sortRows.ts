export type SortDirection = "ascending" | "descending";

export interface SortState<K extends string> {
  key: K;
  direction: SortDirection;
}

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

const compareValues = (a: unknown, b: unknown): number => {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  return collator.compare(String(a), String(b));
};

/** A sorted copy. Stable, numbers by value, text by natural order; empty values always last. */
export const sortRows = <Row, K extends Extract<keyof Row, string>>(
  rows: readonly Row[],
  sort: SortState<K> | null
): Row[] => {
  if (!sort) return [...rows];
  const sign = sort.direction === "ascending" ? 1 : -1;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((left, right) => {
      const a = left.row[sort.key];
      const b = right.row[sort.key];
      const empty = (value: unknown) => value === null || value === undefined;
      if (empty(a) !== empty(b)) return empty(a) ? 1 : -1;
      return sign * compareValues(a, b) || left.index - right.index;
    })
    .map(({ row }) => row);
};

export const nextSort = <K extends string>(current: SortState<K> | null, key: K): SortState<K> =>
  current?.key === key && current.direction === "ascending"
    ? { key, direction: "descending" }
    : { key, direction: "ascending" };
