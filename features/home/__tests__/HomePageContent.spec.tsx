import { render, screen, within } from "@testing-library/react";

import type { WritingPost } from "components/Writing/WritingPost";
import { HomeOpenSource } from "features/home/HomeOpenSource";
import { HomePageContent } from "features/home/HomePageContent";
import { HomeSelectedWork } from "features/home/HomeSelectedWork";
import {
  HOME_OPEN_SOURCE_HEADING,
  HOME_PLAYGROUND_ALL_LABS,
  HOME_PLAYGROUND_CTA,
  HOME_PLAYGROUND_HEADING,
  HOME_SECTION_INDEX_LABEL,
  HOME_SECTIONS,
  HOMEPAGE_CASE_STUDIES_HEADING,
} from "data/homepage";
import { buildContributionViews, CONTRIBUTION_SNAPSHOT } from "utils/contributions";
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

  it("places the playground between open source and the principles", () => {
    const ids = HOME_SECTIONS.map((section) => section.id);
    expect(ids.slice(ids.indexOf("open-source-work"), ids.indexOf("principles") + 1)).toEqual([
      "open-source-work",
      "playground",
      "principles",
    ]);
  });

  it("links the playground preview to the design-system lab and the playground index", () => {
    render(<HomePageContent writingFeatured={null} writingRecent={[]} />);

    const section = screen.getByRole("region", { name: HOME_PLAYGROUND_HEADING });
    expect(within(section).getByRole("link", { name: HOME_PLAYGROUND_CTA.label })).toHaveAttribute(
      "href",
      "/playground/design-system"
    );
    expect(
      within(section).getByRole("link", { name: HOME_PLAYGROUND_ALL_LABS.label })
    ).toHaveAttribute("href", "/playground");
    expect(
      within(section).getByText(/^5 labs · \d+ components · 6 compositions$/)
    ).toBeInTheDocument();
  });

  it("has one contact block", () => {
    const { container } = render(<HomePageContent writingFeatured={null} writingRecent={[]} />);

    expect(container.querySelectorAll("#contact")).toHaveLength(1);
    expect(container.querySelector("#lets-talk")).toBeNull();
    expect(screen.getAllByRole("heading", { name: /open to new work/i })).toHaveLength(1);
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
      "/portfolio/ledgerguard",
      "/portfolio/alwaysgeeky",
      "/portfolio/emplifi",
      "/portfolio/ci-kit",
      "/portfolio/tallyfolio",
    ]);
    const kinds = screen
      .getAllByRole("listitem")
      .map((row) => within(row).getByText(/^(Independent product|Employment|Open source)$/));
    expect(kinds.map((kind) => kind.textContent)).toEqual([
      "Independent product",
      "Employment",
      "Employment",
      "Open source",
      "Independent product",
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

  it("links every maintained tool and the full open-source page", () => {
    render(<HomeOpenSource />);

    const maintained = screen.getByRole("list", { name: "Maintained" });
    expect(within(maintained).getAllByRole("heading", { level: 4 })).toHaveLength(5);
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
