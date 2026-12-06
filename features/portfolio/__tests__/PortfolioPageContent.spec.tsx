import { render, screen, within } from "@testing-library/react";

import { PortfolioPageContent } from "features/portfolio/PortfolioPageContent";
import { HERO_PROFILE_LINKS_ARIA_LABEL } from "data/links";
import {
  PORTFOLIO_BAND_HEADING,
  PORTFOLIO_CLASSIFICATION_LABELS,
  PORTFOLIO_INDEX_OUTCOME_LABEL,
} from "data/portfolioIndex";
import { PORTFOLIO_PAGE_INTRO, PORTFOLIO_PROFILE_DETAILS } from "data/projects";
import { PORTFOLIO_PROFILE_LINKS_ARIA_LABEL } from "data/projectsUi";
import { getDedicatedCaseStudyProjects } from "utils/projects";

jest.mock("next/link", () => {
  return function MockLink({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  };
});

const introSection = () => screen.getByRole("region", { name: PORTFOLIO_BAND_HEADING });

describe("PortfolioPageContent", () => {
  it("should name the page with a single Selected Engineering Work H1 and keep the profile details", () => {
    render(<PortfolioPageContent />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Selected Engineering Work" })
    ).toBeInTheDocument();
    expect(screen.getByText(PORTFOLIO_PROFILE_DETAILS)).toBeInTheDocument();
  });

  it("should render every introduction paragraph unchanged", () => {
    render(<PortfolioPageContent />);

    const paragraphText = Array.from(introSection().querySelectorAll("p")).map(
      (node) => node.textContent
    );
    for (const paragraph of PORTFOLIO_PAGE_INTRO) {
      expect(paragraphText).toContain(paragraph);
    }
  });

  it("should show GitHub, LinkedIn, and booking links in the hero", () => {
    render(<PortfolioPageContent />);

    const hero = screen.getByRole("region", { name: "Selected Engineering Work" });
    const profileLinks = within(hero).getByRole("list", { name: HERO_PROFILE_LINKS_ARIA_LABEL });
    expect(
      within(profileLinks)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href"))
    ).toEqual([
      "https://github.com/alipajand",
      "https://linkedin.com/in/alipajand",
      "https://calendly.com/alipajand/intro",
    ]);
  });

  it("should render GitHub, LinkedIn, and booking links in the profile list", () => {
    render(<PortfolioPageContent />);

    const profileLinks = screen.getByRole("list", { name: PORTFOLIO_PROFILE_LINKS_ARIA_LABEL });
    const hrefs = within(profileLinks)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual([
      "https://github.com/alipajand",
      "https://linkedin.com/in/alipajand",
      "https://calendly.com/alipajand/intro",
    ]);
  });

  it("should list every dedicated case study as a text-first row with a working link", () => {
    render(<PortfolioPageContent />);

    const index = document.getElementById("case-studies") as HTMLElement;
    expect(index).toBeInTheDocument();
    for (const project of getDedicatedCaseStudyProjects()) {
      const row = document.getElementById(`project-${project.id}`) as HTMLElement;
      expect(row).toBeInTheDocument();
      const link = within(row).getByRole("link");
      expect(link.getAttribute("href")).toMatch(/^\/portfolio\//);
    }
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("should point from the case-study index to the open-source page", () => {
    render(<PortfolioPageContent />);

    const index = document.getElementById("case-studies") as HTMLElement;
    expect(within(index).getByRole("link", { name: /Open-source work/ })).toHaveAttribute(
      "href",
      "/open-source"
    );
  });

  it("should label each row with its kind of work, its problem and an outcome without figures", () => {
    render(<PortfolioPageContent />);

    const projects = getDedicatedCaseStudyProjects();
    expect(projects.map((project) => project.slug)).toEqual([
      "ledgerguard",
      "alwaysgeeky",
      "emplifi",
      "ci-kit",
      "agent-tooling",
      "tallyfolio",
      "controltech",
      "mapbylaw",
    ]);
    for (const project of projects) {
      const row = document.getElementById(`project-${project.id}`) as HTMLElement;
      expect(row).toHaveTextContent(PORTFOLIO_CLASSIFICATION_LABELS[project.classification]);
      expect(row).toHaveTextContent(project.cardProblem);
      expect(row).toHaveTextContent(`${PORTFOLIO_INDEX_OUTCOME_LABEL} ${project.indexOutcome}`);
      expect(project.indexOutcome).not.toMatch(/\d+\s?%/);
    }
  });
});
