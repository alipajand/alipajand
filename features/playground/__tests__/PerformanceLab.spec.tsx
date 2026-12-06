import { render, screen, within } from "@testing-library/react";

import {
  LAYOUT_SECTION,
  LIST_SECTION,
  METHOD_SECTION,
  REACT_SECTION,
  RESULTS_SECTION,
  SEARCH_SECTION,
  STRATEGIES_SECTION,
  STREAMING_SECTION,
} from "data/performanceLab/lab";
import { BUDGETS_REFERENCE } from "data/performanceLab/method";
import { STREAMING_CONTEXT, STREAMING_EXPERIMENT } from "data/performanceLab/streaming";
import { PerformanceLab } from "features/playground/performance/PerformanceLab";
import { CONTRIBUTION_SNAPSHOT, statusLabel } from "utils/contributions";
import { installObservers } from "utils/motion/testEnvironment";

beforeEach(() => installObservers());

const SECTIONS = [
  METHOD_SECTION,
  LIST_SECTION,
  REACT_SECTION,
  LAYOUT_SECTION,
  SEARCH_SECTION,
  STREAMING_SECTION,
  STRATEGIES_SECTION,
  RESULTS_SECTION,
];

describe("PerformanceLab", () => {
  it("should render one h1, the breadcrumb trail and a link to every section", () => {
    render(<PerformanceLab />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "Home/Playground/Performance"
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
    const { container } = render(<PerformanceLab />);
    const islands = container.querySelectorAll("[data-island]");
    expect(islands).toHaveLength(9);
    islands.forEach((island) => expect(island).toHaveAttribute("data-island", "static"));
    expect(screen.getByText("10,000 records")).toBeInTheDocument();
    expect(screen.getAllByText("2,563.2 KB").length).toBeGreaterThan(0);
    expect(screen.getByText("400.5×")).toBeInTheDocument();
  });

  it("should link the rendering strategies to the architecture lab instead of repeating them", () => {
    render(<PerformanceLab />);
    expect(screen.getByRole("link", { name: STRATEGIES_SECTION.link.label })).toHaveAttribute(
      "href",
      "/playground/architecture#rendering-strategies"
    );
  });

  it("should read the pull request's status from the contributions snapshot", () => {
    render(<PerformanceLab />);
    const pullRequest = CONTRIBUTION_SNAPSHOT.contributions.find(
      (contribution) =>
        contribution.repository === STREAMING_CONTEXT.repository &&
        contribution.number === STREAMING_CONTEXT.number
    )!;
    expect(
      screen.getByText(new RegExp(`: ${statusLabel(pullRequest).toLowerCase()}\\.$`))
    ).toBeInTheDocument();
    expect(screen.getByText(STREAMING_EXPERIMENT.caption)).toBeInTheDocument();
  });

  it("should state where each budget comes from and which ones CI enforces", () => {
    render(<PerformanceLab />);
    const table = screen.getByRole("table", { name: BUDGETS_REFERENCE.caption });
    expect(within(table).getByText(/pnpm budget:css/)).toBeInTheDocument();
    expect(within(table).getAllByText(/pnpm budget:js/)).toHaveLength(3);
    expect(within(table).getAllByRole("row").length).toBeGreaterThan(3);
  });

  it("should label measured and simulated evidence", () => {
    render(<PerformanceLab />);
    expect(screen.getAllByText(/^Simulated/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^Measured/i).length).toBeGreaterThan(0);
  });
});
