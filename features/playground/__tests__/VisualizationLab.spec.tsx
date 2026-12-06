import { render, screen, within } from "@testing-library/react";

import {
  STACK_EXPERIMENT,
  TREEMAP_EXPERIMENT,
  WATERFALL_EXPERIMENT,
} from "data/visualizationLab/composition";
import {
  HEATMAP_EXPERIMENT,
  HISTOGRAM_EXPERIMENT,
  SCATTER_EXPERIMENT,
} from "data/visualizationLab/distribution";
import {
  COMPOSITION_SECTION,
  DISTRIBUTION_SECTION,
  formatCompact,
  METHOD_SECTION,
  SCALE_SECTION,
  STRUCTURE_SECTION,
  TIME_SECTION,
} from "data/visualizationLab/lab";
import { CLOUD_EXPERIMENT } from "data/visualizationLab/scale";
import {
  GRAPH_EXPERIMENT,
  SANKEY_EXPERIMENT,
  TREE_EXPERIMENT,
} from "data/visualizationLab/structure";
import {
  CANDLE_EXPERIMENT,
  CASH_FLOW_EXPERIMENT,
  OVERVIEW_EXPERIMENT,
} from "data/visualizationLab/time";
import { VisualizationLab } from "features/playground/visualization/VisualizationLab";
import { installObservers } from "utils/motion/testEnvironment";

beforeEach(() => installObservers());

const SECTIONS = [
  TIME_SECTION,
  COMPOSITION_SECTION,
  DISTRIBUTION_SECTION,
  STRUCTURE_SECTION,
  SCALE_SECTION,
  METHOD_SECTION,
];

const EXPERIMENTS = [
  CASH_FLOW_EXPERIMENT,
  OVERVIEW_EXPERIMENT,
  CANDLE_EXPERIMENT,
  STACK_EXPERIMENT,
  WATERFALL_EXPERIMENT,
  TREEMAP_EXPERIMENT,
  HISTOGRAM_EXPERIMENT,
  SCATTER_EXPERIMENT,
  HEATMAP_EXPERIMENT,
  SANKEY_EXPERIMENT,
  GRAPH_EXPERIMENT,
  TREE_EXPERIMENT,
  CLOUD_EXPERIMENT,
];

describe("VisualizationLab", () => {
  it("should render one h1, the breadcrumb trail and a link to every section and experiment", () => {
    render(<VisualizationLab />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "Home/Playground/Data visualization"
    );
    const nav = screen.getByRole("navigation", { name: "Sections in this lab" });
    for (const target of [...SECTIONS, ...EXPERIMENTS]) {
      expect(within(nav).getByRole("link", { name: target.title })).toHaveAttribute(
        "href",
        `#${target.id}`
      );
      expect(document.getElementById(target.id)).not.toBeNull();
    }
  });

  it("should render every chart's default state, summary and data table before its script loads", () => {
    const { container } = render(<VisualizationLab />);
    const islands = container.querySelectorAll("[data-island]");
    expect(islands).toHaveLength(EXPERIMENTS.length);
    islands.forEach((island) => expect(island).toHaveAttribute("data-island", "static"));
    for (const experiment of EXPERIMENTS) {
      const summary = document.getElementById(`${experiment.id}-summary`);
      expect(summary?.textContent?.length).toBeGreaterThan(40);
      expect(document.getElementById(`${experiment.id}-table-caption`)).not.toBeNull();
    }
  });

  it("should label where every chart's data comes from", () => {
    render(<VisualizationLab />);
    expect(screen.getAllByText(/^Simulated/).length).toBeGreaterThanOrEqual(9);
    expect(screen.getAllByText(/^Measured/).length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText(/^Reported/).length).toBeGreaterThanOrEqual(1);
  });

  it("should name every drawing and describe it with its summary", () => {
    render(<VisualizationLab />);
    const images = screen.getAllByRole("img").filter((image) => image.tagName === "svg");
    expect(images.length).toBeGreaterThanOrEqual(EXPERIMENTS.length - 1);
    images.forEach((image) => {
      expect(image).toHaveAccessibleName();
      expect(image).toHaveAccessibleDescription();
    });
  });
});

describe("compact numbers", () => {
  it("should drop trailing zeros", () => {
    expect(formatCompact(5_000)).toBe("5k");
    expect(formatCompact(1_500)).toBe("1.5k");
    expect(formatCompact(42)).toBe("42");
  });
});
