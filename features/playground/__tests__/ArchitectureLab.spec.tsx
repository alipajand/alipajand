import { render, screen, within } from "@testing-library/react";

import {
  ASYNC_SECTION,
  CACHE_SECTION,
  COMPONENTS_SECTION,
  RESILIENCE_SECTION,
  ROUTING_SECTION,
  STATE_SECTION,
} from "data/architectureLab/lab";
import { PATTERN_COPY, PATTERN_FILES, PATTERN_IDS } from "data/architectureLab/components";
import { ArchitectureLab } from "features/playground/architecture/ArchitectureLab";
import { installObservers } from "utils/motion/testEnvironment";

beforeEach(() => installObservers());

const SECTIONS = [
  STATE_SECTION,
  ASYNC_SECTION,
  CACHE_SECTION,
  ROUTING_SECTION,
  COMPONENTS_SECTION,
  RESILIENCE_SECTION,
];

describe("ArchitectureLab", () => {
  it("should render one h1, the breadcrumb trail and a link to every section", () => {
    render(<ArchitectureLab />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "Home/Playground/Frontend architecture"
    );
    const nav = screen.getByRole("navigation", { name: "Sections in this lab" });
    for (const section of SECTIONS) {
      expect(within(nav).getByRole("link", { name: section.title })).toHaveAttribute(
        "href",
        `#${section.id}`
      );
      expect(document.getElementById(section.id)).not.toBeNull();
    }
  });

  it("should render every experiment's default state before its script loads", () => {
    const { container } = render(<ArchitectureLab />);
    const islands = container.querySelectorAll("[data-island]");
    expect(islands).toHaveLength(12);
    islands.forEach((island) => expect(island).toHaveAttribute("data-island", "static"));
    expect(screen.getByText("Results don't match the input")).toBeInTheDocument();
    expect(screen.getAllByText(/^1 order created$/).length).toBeGreaterThan(0);
  });

  it("should show the source file of every accordion pattern", () => {
    render(<ArchitectureLab />);
    for (const id of PATTERN_IDS) {
      const code = screen.getByLabelText(PATTERN_FILES[id]);
      expect(code.textContent).toContain("export const");
      expect(screen.getByText(PATTERN_COPY.sourceSummary(PATTERN_FILES[id]))).toBeInTheDocument();
    }
  });

  it("should label every experiment with how its evidence was produced", () => {
    render(<ArchitectureLab />);
    expect(screen.getAllByText(/^Simulated/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^Measured/i).length).toBeGreaterThan(0);
  });
});
