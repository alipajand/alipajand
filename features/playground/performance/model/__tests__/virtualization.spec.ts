/**
 * @jest-environment node
 */
import { createRecords, MAX_RECORDS } from "features/playground/performance/model/dataset";
import {
  expectedListNodes,
  FULL_RENDER_LIMIT,
  isAllowed,
  LIST_SIZES,
  NODES_PER_ROW,
  OVERSCAN,
  PAGE_SIZE,
  pageCount,
  pageRange,
  renderedRows,
  ROW_HEIGHT,
  VIEWPORT_HEIGHT,
  windowRange,
} from "features/playground/performance/model/virtualization";

describe("createRecords", () => {
  it("is reproducible from its seed", () => {
    expect(createRecords(20, 3)).toEqual(createRecords(20, 3));
    expect(createRecords(20, 3)).not.toEqual(createRecords(20, 4));
  });

  it("caps the dataset at the largest size the lab offers", () => {
    expect(createRecords(MAX_RECORDS + 50)).toHaveLength(MAX_RECORDS);
    expect(Math.max(...LIST_SIZES)).toBe(MAX_RECORDS);
  });

  it("stores a lower-cased search text with the title and vendor", () => {
    const [record] = createRecords(1);
    expect(record.text).toBe(`${record.title} ${record.vendor}`.toLowerCase());
  });
});

describe("list strategies", () => {
  it("refuses an unvirtualized render above the safe limit", () => {
    expect(isAllowed("full", FULL_RENDER_LIMIT)).toBe(true);
    expect(isAllowed("full", FULL_RENDER_LIMIT + 1)).toBe(false);
    expect(isAllowed("windowed", 100_000)).toBe(true);
  });

  it("renders a constant number of rows for a windowed list, whatever the size", () => {
    const visible = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + 1;
    for (const size of [1_000, 10_000, 100_000]) {
      expect(renderedRows("windowed", size)).toBe(visible + OVERSCAN);
      expect(renderedRows("windowed", size, { scrollTop: 18_000 })).toBe(visible + 2 * OVERSCAN);
    }
  });

  it("keeps the window inside the list at both ends", () => {
    expect(windowRange({ scrollTop: -40, count: 1000 }).start).toBe(0);
    const end = windowRange({ scrollTop: 10 ** 9, count: 1000 });
    expect(end.end).toBe(1000);
    expect(windowRange({ scrollTop: 0, count: 3 })).toEqual({ start: 0, end: 3 });
    expect(windowRange({ scrollTop: 0, count: 0 })).toEqual({ start: 0, end: 0 });
  });

  it("pages in fixed slices and clamps out-of-range pages", () => {
    expect(pageCount(101)).toBe(3);
    expect(pageRange(2, 101)).toEqual({ start: 100, end: 101 });
    expect(pageRange(99, 101)).toEqual({ start: 100, end: 101 });
    expect(renderedRows("paged", 10_000)).toBe(PAGE_SIZE);
  });

  it("grows the DOM linearly with size only for the full render", () => {
    expect(expectedListNodes("full", 1_000)).toBe(1_000 * NODES_PER_ROW);
    expect(expectedListNodes("full", 10_000)).toBe(10 * expectedListNodes("full", 1_000));
    expect(expectedListNodes("paged", 100_000)).toBe(expectedListNodes("paged", 1_000));
  });
});
