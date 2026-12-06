import { render, screen, within } from "@testing-library/react";

import { BOUNDARIES_EXPERIMENT } from "data/aiLab/boundaries";
import { EVALUATION_EXPERIMENT } from "data/aiLab/evaluation";
import {
  AI_LEDE,
  BOUNDARIES_SECTION,
  EVALUATION_SECTION,
  EXTRACTION_SECTION,
  PROVENANCE_ITEMS,
  PROVENANCE_SECTION,
  PROVENANCE_STREAMING,
  REVIEW_SECTION,
  STREAMING_SECTION,
  TOOLS_SECTION,
} from "data/aiLab/lab";
import { PIPELINE_EXPERIMENT } from "data/aiLab/pipeline";
import { REVIEW_EXPERIMENT } from "data/aiLab/review";
import { STREAM_EXPERIMENT, STRUCTURED_EXPERIMENT } from "data/aiLab/streaming";
import { TOOLS_EXPERIMENT } from "data/aiLab/tools";
import { AiLab } from "features/playground/ai/AiLab";
import { CONTRIBUTION_SNAPSHOT, statusLabel } from "utils/contributions";
import { installObservers } from "utils/motion/testEnvironment";

beforeEach(() => installObservers());

const WRITING = [{ slug: "how-i-would-design-a-document-review-workspace", title: "Review" }];

const SECTIONS = [
  EXTRACTION_SECTION,
  REVIEW_SECTION,
  STREAMING_SECTION,
  TOOLS_SECTION,
  EVALUATION_SECTION,
  BOUNDARIES_SECTION,
  PROVENANCE_SECTION,
];

const EXPERIMENTS = [
  PIPELINE_EXPERIMENT,
  REVIEW_EXPERIMENT,
  STREAM_EXPERIMENT,
  STRUCTURED_EXPERIMENT,
  TOOLS_EXPERIMENT,
  EVALUATION_EXPERIMENT,
  BOUNDARIES_EXPERIMENT,
];

describe("AiLab", () => {
  it("should render one h1, the breadcrumb trail and a link to every section and experiment", () => {
    render(<AiLab writing={WRITING} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "Home/Playground/AI engineering"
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

  it("should say plainly that no model runs and label every experiment", () => {
    render(<AiLab writing={WRITING} />);
    expect(screen.getByText(AI_LEDE[1])).toBeInTheDocument();
    expect(screen.getAllByText(/^Simulated/i).length).toBe(6);
    expect(screen.getAllByText(/^Illustrative/i).length).toBe(1);
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it("should render every experiment's finished default state before its script loads", () => {
    const { container } = render(<AiLab writing={WRITING} />);
    const islands = container.querySelectorAll("[data-island]");
    expect(islands).toHaveLength(7);
    islands.forEach((island) => expect(island).toHaveAttribute("data-island", "static"));
    expect(screen.getAllByText("In the review queue").length).toBeGreaterThan(0);
    expect(screen.getByText(/does not state a notice period/)).toBeInTheDocument();
    expect(
      screen.getByText(/Notice on the Halden Freight contract is due by 2027-01-30/)
    ).toBeInTheDocument();
  });

  it("should leave out the writing list when no listed post is published", () => {
    render(<AiLab writing={[]} />);
    expect(screen.queryByRole("heading", { name: "Writing" })).toBeNull();
  });

  it("should link the shipped work behind the lab and read the pull request's status", () => {
    render(<AiLab writing={WRITING} />);
    for (const item of PROVENANCE_ITEMS) {
      expect(screen.getByRole("link", { name: item.link.label })).toHaveAttribute(
        "href",
        item.link.href
      );
    }
    const pullRequest = CONTRIBUTION_SNAPSHOT.contributions.find(
      (contribution) =>
        contribution.repository === PROVENANCE_STREAMING.repository &&
        contribution.number === PROVENANCE_STREAMING.number
    )!;
    expect(
      screen.getByText(new RegExp(`: ${statusLabel(pullRequest).toLowerCase()}\\.$`))
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Review" })).toHaveAttribute(
      "href",
      "/writing/how-i-would-design-a-document-review-workspace"
    );
    expect(screen.getAllByRole("link", { name: /performance lab/i })[0]).toHaveAttribute(
      "href",
      "/playground/performance#streaming-payloads"
    );
  });
});
