import { fireEvent, render, screen, within } from "@testing-library/react";

import { DataTable } from "components/hairline/DataTable/DataTable";
import { nextSort, sortRows } from "components/hairline/DataTable/sortRows";
import { Pagination } from "components/hairline/Pagination/Pagination";
import { paginationRange } from "components/hairline/Pagination/paginationRange";
import { Progress } from "components/hairline/Progress/Progress";
import { Skeleton } from "components/hairline/Skeleton/Skeleton";
import { EmptyState, ErrorState } from "components/hairline/StatePanel/StatePanel";
import {
  EMPTY_STATE_KIND,
  ERROR_STATE_KIND,
  PAGINATION_LABEL,
  PAGINATION_NEXT_LABEL,
  PAGINATION_PREVIOUS_LABEL,
  SKELETON_LOADING_LABEL,
} from "data/pageChrome";

describe("Progress", () => {
  it("should label a determinate bar and clamp its value", () => {
    render(<Progress label="Upload" value={140} max={200} />);
    const bar = screen.getByRole("progressbar", { name: "Upload" });
    expect(bar).toHaveAttribute("value", "140");
    expect(screen.getByText("70%")).toHaveAttribute("aria-hidden", "true");
  });

  it("should become indeterminate without a value", () => {
    render(<Progress label="Saving" />);
    expect(screen.getByRole("progressbar", { name: "Saving" })).not.toHaveAttribute("value");
  });
});

describe("Skeleton", () => {
  it("should hide the shapes and say what is loading", () => {
    const { container } = render(<Skeleton lines={4} label="Loading results" />);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(4);
    expect(screen.getByText("Loading results")).toBeInTheDocument();
  });

  it("should default to a generic label and a single media block", () => {
    const { container } = render(<Skeleton shape="block" />);
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
    expect(screen.getByText(SKELETON_LOADING_LABEL)).toBeInTheDocument();
  });
});

describe("state panels", () => {
  it("should title an empty state at the requested level with its action", () => {
    render(
      <EmptyState
        title="No matches"
        description="Try fewer filters"
        headingLevel={4}
        action={<button type="button">Clear filters</button>}
      />
    );
    expect(screen.getByRole("heading", { level: 4, name: "No matches" })).toBeInTheDocument();
    expect(screen.getByText(EMPTY_STATE_KIND)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("should only announce an error when asked", () => {
    const { rerender } = render(<ErrorState title="Could not save" />);
    expect(screen.queryByRole("alert")).toBeNull();
    rerender(<ErrorState title="Could not save" announce />);
    expect(screen.getByRole("alert")).toHaveTextContent(`${ERROR_STATE_KIND}Could not save`);
  });
});

describe("paginationRange", () => {
  it("should list every page when they fit", () => {
    expect(paginationRange(1, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("should keep the slot count constant as the page moves", () => {
    expect(paginationRange(1, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    expect(paginationRange(4, 20)).toEqual([1, 2, 3, 4, 5, "gap", 20]);
    expect(paginationRange(10, 20)).toEqual([1, "gap", 9, 10, 11, "gap", 20]);
    expect(paginationRange(18, 20)).toEqual([1, "gap", 16, 17, 18, 19, 20]);
  });

  it("should never hide a single page behind a gap", () => {
    for (let count = 1; count <= 30; count += 1) {
      for (let page = 1; page <= count; page += 1) {
        const slots = paginationRange(page, count);
        slots.forEach((slot, index) => {
          if (slot !== "gap") return;
          expect((slots[index + 1] as number) - (slots[index - 1] as number)).toBeGreaterThan(2);
        });
        expect(slots).toContain(page);
      }
    }
  });

  it("should clamp out-of-range pages and handle no pages", () => {
    expect(paginationRange(99, 3)).toEqual([1, 2, 3]);
    expect(paginationRange(1, 0)).toEqual([]);
  });
});

describe("Pagination", () => {
  it("should mark the current page and disable Previous on the first page", () => {
    const onPageChange = jest.fn();
    render(<Pagination page={1} pageCount={12} onPageChange={onPageChange} />);
    const nav = screen.getByRole("navigation", { name: PAGINATION_LABEL });
    expect(within(nav).getByRole("button", { name: "Page 1" })).toHaveAttribute(
      "aria-current",
      "page"
    );
    const previous = within(nav).getByRole("button", { name: PAGINATION_PREVIOUS_LABEL });
    expect(previous).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(previous);
    expect(onPageChange).not.toHaveBeenCalled();
    fireEvent.click(within(nav).getByRole("button", { name: PAGINATION_NEXT_LABEL }));
    expect(onPageChange).toHaveBeenCalledWith(2);
    fireEvent.click(within(nav).getByRole("button", { name: "Page 12" }));
    expect(onPageChange).toHaveBeenLastCalledWith(12);
  });

  it("should render links that work without JavaScript", () => {
    render(<Pagination page={3} pageCount={5} hrefForPage={(page) => `?page=${page}`} />);
    expect(screen.getByRole("link", { name: "Page 3" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: PAGINATION_NEXT_LABEL })).toHaveAttribute(
      "href",
      "?page=4"
    );
  });

  it("should render nothing for a single page", () => {
    const { container } = render(<Pagination page={1} pageCount={1} />);
    expect(container).toBeEmptyDOMElement();
  });
});

interface Row {
  id: string;
  name: string;
  size: number | null;
}

const ROWS: Row[] = [
  { id: "a", name: "item 10", size: 3 },
  { id: "b", name: "Item 2", size: null },
  { id: "c", name: "item 1", size: 12 },
];

describe("sortRows", () => {
  it("should sort text naturally and numbers by value, keeping empty values last", () => {
    expect(sortRows(ROWS, { key: "name", direction: "ascending" }).map((row) => row.id)).toEqual([
      "c",
      "b",
      "a",
    ]);
    expect(sortRows(ROWS, { key: "size", direction: "descending" }).map((row) => row.id)).toEqual([
      "c",
      "a",
      "b",
    ]);
    expect(sortRows(ROWS, { key: "size", direction: "ascending" }).map((row) => row.id)).toEqual([
      "a",
      "c",
      "b",
    ]);
    expect(sortRows(ROWS, null)).not.toBe(ROWS);
  });

  it("should flip a column and start new columns ascending", () => {
    expect(nextSort(null, "name")).toEqual({ key: "name", direction: "ascending" });
    expect(nextSort({ key: "name", direction: "ascending" }, "name").direction).toBe("descending");
    expect(nextSort({ key: "name", direction: "descending" }, "name").direction).toBe("ascending");
  });
});

describe("DataTable", () => {
  const columns = [
    { key: "name", header: "Name", sortable: true },
    {
      key: "size",
      header: "Size",
      align: "end",
      sortable: true,
      cell: (row: Row) => row.size ?? "—",
    },
  ] as const;

  it("should render a captioned table in a focusable scroll region", () => {
    render(<DataTable caption="Packages" columns={columns} rows={ROWS} rowKey="id" />);
    const region = screen.getByRole("region", { name: "Packages" });
    expect(region).toHaveAttribute("tabindex", "0");
    const table = within(region).getByRole("table", { name: "Packages" });
    expect(within(table).getAllByRole("row")).toHaveLength(4);
    expect(within(table).getByText("—")).toBeInTheDocument();
  });

  it("should sort from the header button and say so in aria-sort and the caption", () => {
    render(<DataTable caption="Packages" columns={columns} rows={ROWS} rowKey="id" />);
    fireEvent.click(screen.getByRole("button", { name: "Size" }));
    const header = screen.getByRole("columnheader", { name: "Size" });
    expect(header).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getByRole("table")).toHaveAccessibleName(
      /^Packages\s+\(sorted by size, ascending\)$/
    );
    fireEvent.click(screen.getByRole("button", { name: "Size" }));
    expect(header).toHaveAttribute("aria-sort", "descending");
    const cells = screen
      .getAllByRole("row")
      .slice(1)
      .map((row) => row.firstElementChild?.textContent);
    expect(cells).toEqual(["item 1", "item 10", "Item 2"]);
  });

  it("should scroll a focused header fully into the region when it starts clipped", () => {
    render(<DataTable caption="Packages" columns={columns} rows={ROWS} rowKey="id" />);
    const region = screen.getByRole("region", { name: "Packages" });
    const button = screen.getByRole("button", { name: "Size" });
    const rect = (left: number, width: number) =>
      ({ left, right: left + width, width, top: 0, bottom: 20, height: 20 }) as DOMRect;
    Object.defineProperty(region, "clientWidth", { value: 228 });
    region.getBoundingClientRect = () => rect(46, 228);
    button.getBoundingClientRect = () => rect(272, 122);
    fireEvent.focus(button);
    expect(region.scrollLeft).toBe(120);

    region.scrollLeft = 300;
    button.getBoundingClientRect = () => rect(-100, 122);
    fireEvent.focus(button);
    expect(region.scrollLeft).toBe(154);

    region.scrollLeft = 0;
    button.getBoundingClientRect = () => rect(80, 122);
    fireEvent.focus(button);
    expect(region.scrollLeft).toBe(0);
  });

  it("should report sort changes when controlled and show the empty slot", () => {
    const onSortChange = jest.fn();
    const { rerender } = render(
      <DataTable
        caption="Packages"
        columns={columns}
        rows={ROWS}
        rowKey="id"
        sort={null}
        onSortChange={onSortChange}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(onSortChange).toHaveBeenCalledWith({ key: "name", direction: "ascending" });
    expect(screen.getByRole("columnheader", { name: "Name" })).not.toHaveAttribute("aria-sort");
    rerender(
      <DataTable
        caption="Packages"
        columns={columns}
        rows={[]}
        rowKey="id"
        empty={<p>No packages</p>}
      />
    );
    expect(screen.getByText("No packages")).toBeInTheDocument();
  });
});
