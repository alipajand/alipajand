import { act, fireEvent, render, screen, within } from "@testing-library/react";

import { LabAnnouncer } from "components/lab/LabAnnouncer";
import { HEATMAP_COPY } from "data/visualizationLab/distribution";
import { CLOUD_COPY } from "data/visualizationLab/scale";
import { OVERVIEW_COPY } from "data/visualizationLab/time";
import HeatmapLab from "features/playground/visualization/distribution/HeatmapLab";
import CloudLab from "features/playground/visualization/scale/CloudLab";
import OverviewLab from "features/playground/visualization/time/OverviewLab";
import { installObservers } from "utils/motion/testEnvironment";

const withAnnouncer = (lab: React.ReactNode) =>
  render(
    <>
      {lab}
      <LabAnnouncer />
    </>
  );

const announced = () => screen.getByRole("status").textContent ?? "";

const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });

beforeEach(() => {
  installObservers();
  jest.useFakeTimers();
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("HeatmapLab", () => {
  it("should keep one tab stop and move it with the arrow keys", () => {
    render(<HeatmapLab />);
    const grid = screen.getByRole("grid", { name: HEATMAP_COPY.grid });
    const focusable = () =>
      within(grid)
        .getAllByRole("gridcell")
        .filter((cell) => cell.tabIndex === 0);
    expect(focusable()).toHaveLength(1);
    const first = focusable()[0];
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(document.activeElement).toHaveAttribute("data-cell", "0-1");
    fireEvent.keyDown(document.activeElement!, { key: "End", ctrlKey: true });
    expect(document.activeElement).toHaveAttribute("data-cell", "6-23");
    expect(focusable()).toHaveLength(1);
  });

  it("should read every cell's value, and say so where there is none", () => {
    render(<HeatmapLab />);
    expect(screen.getAllByText(HEATMAP_COPY.noData).length).toBeGreaterThan(0);
  });
});

describe("CloudLab", () => {
  it("should zoom, pan and reset from the keyboard and announce once it settles", () => {
    withAnnouncer(<CloudLab />);
    const viewer = screen.getByRole("application", { name: CLOUD_COPY.viewer });
    expect(screen.getByText(/of 50,000 points in view at 1\.0×/)).toBeInTheDocument();
    fireEvent.keyDown(viewer, { key: "+" });
    fireEvent.keyDown(viewer, { key: "+" });
    expect(screen.getByText(/in view at 2\.0×/)).toBeInTheDocument();
    expect(announced()).toBe("");
    advance(500);
    expect(announced()).toMatch(/in view at 2\.0×/);
    fireEvent.keyDown(viewer, { key: "ArrowLeft" });
    fireEvent.keyDown(viewer, { key: "0" });
    expect(screen.getByText(/50,000 of 50,000 points in view at 1\.0×/)).toBeInTheDocument();
  });

  it("should leave Ctrl and Cmd zoom shortcuts to the browser", () => {
    withAnnouncer(<CloudLab />);
    const viewer = screen.getByRole("application", { name: CLOUD_COPY.viewer });
    for (const modifier of [{ ctrlKey: true }, { metaKey: true }]) {
      for (const key of ["+", "=", "-", "0"]) {
        expect(fireEvent.keyDown(viewer, { key, ...modifier })).toBe(true);
      }
    }
    expect(screen.getByText(/of 50,000 points in view at 1\.0×/)).toBeInTheDocument();
    expect(fireEvent.keyDown(viewer, { key: "+" })).toBe(false);
  });

  it("should read the point nearest the centre on Enter", () => {
    withAnnouncer(<CloudLab />);
    fireEvent.keyDown(screen.getByRole("application"), { key: "Enter" });
    advance(100);
    expect(announced()).toMatch(/^Nearest point: .+ cluster at \(/);
  });

  it("should offer SVG only for the smallest cloud", () => {
    render(<CloudLab />);
    expect(screen.queryByRole("radio", { name: "SVG" })).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "5,000" }));
    fireEvent.click(screen.getByRole("radio", { name: "SVG" }));
    expect(document.querySelectorAll("circle")).toHaveLength(5_000);
    fireEvent.click(screen.getByRole("radio", { name: "250,000" }));
    expect(document.querySelectorAll("circle")).toHaveLength(0);
    expect(screen.getByText(CLOUD_COPY.svgLimit)).toBeInTheDocument();
  });
});

describe("OverviewLab", () => {
  it("should zoom with the buttons and announce the new range", () => {
    withAnnouncer(<OverviewLab />);
    fireEvent.click(screen.getByRole("button", { name: OVERVIEW_COPY.zoomIn }));
    advance(100);
    expect(announced().length).toBeGreaterThan(0);
    const before = announced();
    fireEvent.click(screen.getByRole("button", { name: OVERVIEW_COPY.showAll }));
    advance(100);
    expect(announced()).not.toBe(before);
  });
});
