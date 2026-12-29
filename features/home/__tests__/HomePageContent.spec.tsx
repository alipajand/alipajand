import { render, screen, within } from "@testing-library/react";

import type { WritingPost } from "components/Writing/WritingPost";
import { HomeOpenSource } from "features/home/HomeOpenSource";
import { HomePageContent } from "features/home/HomePageContent";
import { HomeSelectedWork } from "features/home/HomeSelectedWork";
import { CONTACT_SECTION_HEADING } from "data/contact";
import {
  HOME_OPEN_SOURCE_HEADING,
  HOME_OPEN_SOURCE_IN_REVIEW_LABEL,
  HOME_SECTION_INDEX_LABEL,
  HOME_SECTIONS,
  HOMEPAGE_CASE_STUDIES_HEADING,
} from "data/homepage";
import { MAINTAINED_REPOSITORIES } from "data/contributionSources";
import { OPEN_SOURCE_UPSTREAM_PROJECTS } from "data/openSourcePage";
import { buildContributionViews, CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { upstreamSummary, upstreamViews } from "utils/homepage";
import { installMatchMedia, installObservers } from "utils/motion/testEnvironment";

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

beforeEach(() => {
  installMatchMedia(false);
  installObservers();
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const post: WritingPost = {
  slug: "a-post",
  title: "A post",
  date: "2026-06-29",
  excerpt: "A published post.",
};

describe("HomePageContent", () => {
  it("renders the sections in order, each named in the section index", () => {
    const { container } = render(<HomePageContent writingFeatured={post} writingRecent={[]} />);

    const index = screen.getByRole("navigation", { name: HOME_SECTION_INDEX_LABEL });
    const links = within(index).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      HOME_SECTIONS.map((section) => `#${section.id}`)
    );
    const ids = HOME_SECTIONS.map((section) => section.id);
    const rendered = Array.from(container.querySelectorAll("main section[id], main [id]"))
      .map((element) => element.id)
      .filter((id) => (ids as string[]).includes(id));
    expect(rendered).toEqual(ids);
  });

  it("leaves the playground labs to their own pages", () => {
    const { container } = render(<HomePageContent writingFeatured={post} writingRecent={[]} />);

    expect(container.querySelector("#playground")).toBeNull();
    expect(container.querySelector('main a[href^="/playground"]')).toBeNull();
  });

  it("leaves the work history to the resume", () => {
    const { container } = render(<HomePageContent writingFeatured={post} writingRecent={[]} />);

    expect(container.querySelector("#experience")).toBeNull();
    const index = screen.getByRole("navigation", { name: HOME_SECTION_INDEX_LABEL });
    expect(within(index).queryByRole("link", { name: /experience/i })).toBeNull();
  });

  it("has one contact block", () => {
    const { container } = render(<HomePageContent writingFeatured={null} writingRecent={[]} />);

    expect(container.querySelectorAll("#contact")).toHaveLength(1);
    expect(container.querySelector("#lets-talk")).toBeNull();
    expect(screen.getAllByRole("heading", { name: CONTACT_SECTION_HEADING })).toHaveLength(1);
  });

  it("drops the writing section and its index entry when nothing is published", () => {
    const { container } = render(<HomePageContent writingFeatured={null} writingRecent={[]} />);

    expect(container.querySelector("#writing")).toBeNull();
    const index = screen.getByRole("navigation", { name: HOME_SECTION_INDEX_LABEL });
    expect(within(index).queryByRole("link", { name: /writing/i })).toBeNull();
  });
});

describe("HomeSelectedWork", () => {
  it("lists the five selected projects in order, each labelled and linked to its case study", () => {
    render(<HomeSelectedWork />);

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      HOMEPAGE_CASE_STUDIES_HEADING
    );
    const links = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => within(heading).getByRole("link").getAttribute("href"));
    expect(links).toEqual([
      "/portfolio/alwaysgeeky",
      "/portfolio/emplifi",
      "/portfolio/ledgerguard",
      "/portfolio/tallyfolio",
      "/portfolio/ci-kit",
    ]);
    const kinds = screen
      .getAllByRole("listitem")
      .map((row) => within(row).getByText(/^(Independent product|Employment|Open source)$/));
    expect(kinds.map((kind) => kind.textContent)).toEqual([
      "Employment",
      "Employment",
      "Independent product",
      "Independent product",
      "Open source",
    ]);
  });

  it("gives every row a problem, a contribution, what made it hard, an outcome and its evidence", () => {
    render(<HomeSelectedWork />);

    for (const row of screen.getAllByRole("listitem")) {
      expect(
        within(row)
          .getAllByRole("term")
          .map((term) => term.textContent)
      ).toEqual(["Problem", "My part", "What made it hard", "Outcome", "Evidence"]);
      expect(row).not.toHaveTextContent(/\d+%/);
    }
  });

  it("dates the ci-kit evidence from the snapshot's latest release", () => {
    render(<HomeSelectedWork />);

    const release = CONTRIBUTION_SNAPSHOT.repositories.find(
      (repository) => repository.nameWithOwner === "alipajand/ci-kit"
    )!.latestRelease!;
    expect(screen.getByText(new RegExp(`latest release ${release.tag}`))).toBeInTheDocument();
  });
});

describe("HomeOpenSource", () => {
  it("states when the status was fetched and labels each upstream item with its real status", () => {
    render(<HomeOpenSource />);

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(HOME_OPEN_SOURCE_HEADING);
    expect(screen.getByText(/as of/i)).toBeInTheDocument();

    const views = buildContributionViews(CONTRIBUTION_SNAPSHOT);
    for (const link of screen.getAllByRole("link", { name: /^#\d+/ })) {
      const number = Number(link.textContent!.match(/#(\d+)/)![1]);
      const view = views.find((candidate) => candidate.number === number)!;
      expect(link.closest("li")).toHaveTextContent(new RegExp(view.statusLabel, "i"));
    }
  });

  it("gives an entry only to projects that merged my work, and still links the open ones", () => {
    render(<HomeOpenSource />);

    const views = buildContributionViews(CONTRIBUTION_SNAPSHOT);
    const mergedIn = (repository: string) =>
      views.some((view) => view.repository === repository && view.status === "merged");
    const upstream = screen.getByRole("list", { name: /^upstream/i });
    const titles = within(upstream)
      .getAllByRole("heading", { level: 4 })
      .map((heading) => heading.textContent);
    for (const project of OPEN_SOURCE_UPSTREAM_PROJECTS) {
      if (mergedIn(project.repository)) expect(titles).toContain(project.title);
      else expect(titles).not.toContain(project.title);
    }

    const { inReview } = upstreamSummary(views);
    expect(titles).not.toContain(HOME_OPEN_SOURCE_IN_REVIEW_LABEL);
    if (inReview.length > 0) {
      expect(
        screen.getByRole("heading", { level: 4, name: HOME_OPEN_SOURCE_IN_REVIEW_LABEL })
      ).toBeInTheDocument();
    }
    for (const pull of inReview) {
      const name = `${pull.repositoryLabel} #${pull.number}`;
      expect(within(upstream).queryByRole("link", { name })).toBeNull();
      expect(screen.getByRole("link", { name })).toHaveAttribute(
        "href",
        `/open-source#${pull.anchor}`
      );
    }
  });

  it("names the release that shipped each featured pull request", () => {
    render(<HomeOpenSource />);

    const views = buildContributionViews(CONTRIBUTION_SNAPSHOT);
    for (const { pull } of upstreamViews(views).flatMap((project) => project.featured)) {
      const entry = screen
        .getByRole("link", { name: new RegExp(`^#${pull.number} `) })
        .closest("li");
      if (pull.release) expect(entry).toHaveTextContent(`Released in ${pull.release.tag}`);
      else expect(entry).not.toHaveTextContent("Released in");
    }
  });

  it("lists each maintained repository and links to the full open-source history", () => {
    render(<HomeOpenSource />);

    const maintained = screen.getByRole("list", { name: "Maintained" });
    expect(
      within(maintained)
        .getAllByRole("heading", { level: 4 })
        .map((heading) => heading.textContent)
    ).toEqual(MAINTAINED_REPOSITORIES.map((repository) => repository.split("/")[1]));
    expect(within(maintained).getByRole("link", { name: /ci-kit/ })).toHaveAttribute(
      "href",
      "/portfolio/ci-kit"
    );
    expect(screen.getByRole("link", { name: /explore all open-source work/i })).toHaveAttribute(
      "href",
      "/open-source"
    );
  });
});
