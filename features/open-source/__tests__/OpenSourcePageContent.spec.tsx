import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";

import OpenSourcePage, { metadata } from "../../../app/open-source/page";
import { OpenSourceActivity } from "features/open-source/OpenSourceActivity";
import { OpenSourcePageContent } from "features/open-source/OpenSourcePageContent";
import { CURATED_CONTRIBUTIONS } from "data/contributions";
import { HOME_OPEN_SOURCE_LEDE } from "data/homepage";
import {
  OPEN_SOURCE_ACTIVITY_HEADING,
  OPEN_SOURCE_ACTIVITY_LEDE,
  OPEN_SOURCE_ACTIVITY_TABLE_SUMMARY,
  OPEN_SOURCE_ARTICLES_LABEL,
  OPEN_SOURCE_CONTRIBUTION_SUMMARY_LABEL,
  OPEN_SOURCE_CTA_CONTACT_HREF,
  OPEN_SOURCE_CTA_CONTACT_LABEL,
  OPEN_SOURCE_CTA_PRIMARY_HREF,
  OPEN_SOURCE_CTA_PRIMARY_LABEL,
  OPEN_SOURCE_CTA_SECONDARY_HREF,
  OPEN_SOURCE_CTA_SECONDARY_LABEL,
  OPEN_SOURCE_EXTERNAL_REFERENCES_LABEL,
  OPEN_SOURCE_HEADER_HEADING,
  OPEN_SOURCE_HEADER_INTRO,
  OPEN_SOURCE_HERO_PROJECTS_CTA_LABEL,
  OPEN_SOURCE_INSTALL_NOTE,
  OPEN_SOURCE_META_DESCRIPTION,
  OPEN_SOURCE_META_TITLE,
  OPEN_SOURCE_PROJECTS,
  OPEN_SOURCE_PROJECTS_HEADING,
  OPEN_SOURCE_PROJECTS_INDEX_ARIA_LABEL,
  OPEN_SOURCE_RELEASE_LABEL,
  OPEN_SOURCE_SHARED_PRINCIPLES,
  OPEN_SOURCE_SHARED_PRINCIPLES_HEADING,
  OPEN_SOURCE_TECHNOLOGY_BADGES,
  OPEN_SOURCE_TECHNOLOGY_HEADING,
  OPEN_SOURCE_TIMELINE_HEADING,
  OPEN_SOURCE_TIMELINE_ID,
  OPEN_SOURCE_UPSTREAM_HEADING,
  OPEN_SOURCE_UPSTREAM_PROJECTS,
  OPEN_SOURCE_UPSTREAM_SHOWN,
  openSourceCopiedAnnouncement,
  openSourceCopyAriaLabel,
  openSourceInstallAriaLabel,
  openSourceProjectSlug,
  openSourceCaseStudyAriaLabel,
  openSourceRepositoryAriaLabel,
  openSourceRouteReadout,
  openSourceSelectedAnnouncement,
  openSourceResultCount,
  openSourceUpstreamListLabel,
  openSourceUpstreamViewAllAriaLabel,
} from "data/openSourcePage";
import { CANONICAL_URL } from "data/site";
import { type ContributionSnapshot, contributionKey } from "utils/contributionSnapshot";
import { buildContributionViews, CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { installMatchMedia, installObservers } from "utils/motion/testEnvironment";

jest.mock("marked", () =>
  jest.requireActual(
    jest
      .requireActual<typeof import("path")>("path")
      .join(process.cwd(), "node_modules/marked/lib/marked.umd.js")
  )
);

beforeEach(() => {
  installMatchMedia(false);
  installObservers();
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  jest.restoreAllMocks();
});

const ALL_ARTICLE_HREFS: ReadonlySet<string> = new Set(
  [...OPEN_SOURCE_PROJECTS, ...OPEN_SOURCE_UPSTREAM_PROJECTS]
    .flatMap((project) => project.articles ?? [])
    .map((post) => post.href)
);

const renderPage = (
  publishedArticleHrefs: ReadonlySet<string> = ALL_ARTICLE_HREFS,
  snapshot: ContributionSnapshot = CONTRIBUTION_SNAPSHOT
) =>
  render(
    <OpenSourcePageContent snapshot={snapshot} publishedArticleHrefs={publishedArticleHrefs} />
  );

const VIEWS = buildContributionViews(CONTRIBUTION_SNAPSHOT);

const article = (title: string) =>
  document.getElementById(openSourceProjectSlug(title)) as HTMLElement;

describe("OpenSourcePageContent", () => {
  it("should own the main landmark with a single page title", () => {
    renderPage();

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(main).toHaveAttribute("tabindex", "-1");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: OPEN_SOURCE_HEADER_HEADING })
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: OPEN_SOURCE_HEADER_HEADING })).toBeInTheDocument();
  });

  it("should link the hero to the projects and the GitHub profile", () => {
    renderPage();

    const hero = screen.getByRole("region", { name: OPEN_SOURCE_HEADER_HEADING });
    expect(
      within(hero).getByRole("link", { name: OPEN_SOURCE_HERO_PROJECTS_CTA_LABEL })
    ).toHaveAttribute("href", "#projects");
    expect(within(hero).getByRole("link", { name: OPEN_SOURCE_CTA_PRIMARY_LABEL })).toHaveAttribute(
      "href",
      OPEN_SOURCE_CTA_PRIMARY_HREF
    );
    expect(document.getElementById("projects")).not.toBeNull();
  });

  it("should render every project with its release, format, repository and install command", () => {
    renderPage();

    OPEN_SOURCE_PROJECTS.forEach((project) => {
      const entry = article(project.title);
      expect(entry).toHaveAccessibleName(project.title);
      expect(
        within(entry).getByRole("heading", { level: 3, name: project.title })
      ).toBeInTheDocument();
      expect(within(entry).getByText(project.summary)).toBeInTheDocument();
      expect(within(entry).getByText(project.format)).toBeInTheDocument();
      const release = within(entry).getByText(project.releasedOn, { exact: false });
      expect(release.textContent).toBe(
        project.version ? `v${project.version} · ${project.releasedOn}` : project.releasedOn
      );
      expect(
        within(entry).getByRole("link", { name: openSourceRepositoryAriaLabel(project.title) })
      ).toHaveAttribute("href", project.repositoryUrl);
      const install = within(entry).getByLabelText(openSourceInstallAriaLabel(project.title));
      expect(install.textContent).toBe(project.install);
      expect(install).toHaveAttribute("tabindex", "0");
      project.testedCapabilities.forEach((item) => {
        expect(within(entry).getByText(item)).toBeInTheDocument();
      });
      expect(within(entry).getByText(project.contribution)).toBeInTheDocument();
      project.articles?.forEach((post) => {
        expect(within(entry).getByRole("link", { name: post.title })).toHaveAttribute(
          "href",
          post.href
        );
      });
    });
  });

  it("should link only related articles that are published", () => {
    const careerOps = OPEN_SOURCE_UPSTREAM_PROJECTS.find(
      (project) => project.title === "career-ops"
    );
    const doctor = OPEN_SOURCE_PROJECTS.find(
      (project) => project.title === "Agent Readiness Doctor"
    );
    const [careerOpsPost] = careerOps?.articles ?? [];
    const [doctorPost] = doctor?.articles ?? [];
    renderPage(
      new Set(Array.from(ALL_ARTICLE_HREFS).filter((href) => href !== careerOpsPost.href))
    );

    const entry = article("career-ops");
    expect(within(entry).queryByRole("link", { name: careerOpsPost.title })).toBeNull();
    expect(within(entry).queryByText(OPEN_SOURCE_ARTICLES_LABEL)).toBeNull();
    expect(
      within(article("Agent Readiness Doctor")).getByRole("link", { name: doctorPost.title })
    ).toHaveAttribute("href", doctorPost.href);
  });

  it("should keep the bot listing date without inventing a release version", () => {
    renderPage();

    const doctor = article("Agent Readiness Doctor");
    expect(within(doctor).getByText("Added to the Library · October 12, 2026")).toBeInTheDocument();
    expect(within(doctor).queryByRole("button")).not.toBeInTheDocument();
    expect(
      within(doctor).getByRole("link", {
        name: "Keeping repository instructions useful with Agent Readiness Doctor",
      })
    ).toHaveAttribute("href", "/writing/agent-readiness-doctor");
  });

  it("should show career-ops as an organization membership, not a release", () => {
    renderPage();

    const careerOps = article("career-ops");
    expect(within(careerOps).getByText("Role")).toBeInTheDocument();
    expect(within(careerOps).queryByText(OPEN_SOURCE_RELEASE_LABEL)).not.toBeInTheDocument();
    expect(
      within(careerOps).getByText("Organization member · first merge November 23, 2026")
    ).toBeInTheDocument();
    expect(
      within(careerOps).getByRole("link", { name: "View my pull requests to career-ops on GitHub" })
    ).toHaveAttribute(
      "href",
      "https://github.com/career-ops-hq/career-ops/pulls?q=is%3Apr+author%3Aalipajand"
    );
  });

  it("should feature both merged Archify pull requests in one card, with their issue and release", () => {
    renderPage();

    const entry = article("Archify");
    expect(
      within(entry).getByText("Pull request author · first merge December 18, 2026")
    ).toBeInTheDocument();
    const view = VIEWS.find((item) => contributionKey(item) === "tt-a1i/archify#1825");
    expect(view?.status).toBe("merged");

    const highlight = within(entry).getByRole("region", {
      name: "Restoring missing dependencies in TypeScript monorepos",
    });
    expect(highlight).toHaveTextContent("Merged");
    for (const label of ["Problem", "Implementation", "Outcome", "Technical areas"]) {
      expect(within(highlight).getByText(label)).toBeInTheDocument();
    }
    expect(within(highlight).getByText("TypeScript Compiler API")).toBeInTheDocument();
    expect(
      within(highlight).getByRole("link", { name: "Open Archify pull request #1825 on GitHub" })
    ).toHaveAttribute("href", view?.url);
    expect(within(highlight).getByRole("link", { name: /issue #1776/ })).toHaveAttribute(
      "href",
      "https://github.com/tt-a1i/archify/issues/1776"
    );
    expect(within(highlight).getByRole("link", { name: /v3\.4\.0/ })).toHaveAttribute(
      "href",
      "https://github.com/tt-a1i/archify/releases/tag/v3.4.0"
    );

    const diagnostics = within(entry).getByRole("region", {
      name: "Making workflow diagram routing errors actionable",
    });
    expect(diagnostics).toHaveTextContent("Merged");
    for (const [name, href] of [
      ["Open Archify pull request #2165 on GitHub", "https://github.com/tt-a1i/archify/pull/2165"],
      [/issue #821/, "https://github.com/tt-a1i/archify/issues/821"],
      [/v3\.5\.0/, "https://github.com/tt-a1i/archify/releases/tag/v3.5.0"],
    ] as const) {
      expect(within(diagnostics).getByRole("link", { name })).toHaveAttribute("href", href);
    }

    const card = within(entry).getByRole("img", { name: /^Archify contributor card/ });
    expect(card.getAttribute("src")).toContain("archify-pr-1825.webp");
    expect(card).toHaveAttribute("width", "1200");
    expect(card).toHaveAttribute("height", "630");
    expect(card).toHaveAttribute("loading", "lazy");
    expect(card.closest("a")).toHaveAttribute("href", view?.url);
    expect(within(entry).getByText(/GitHub Actions bot/)).toHaveTextContent(
      "it is not a maintainer endorsement"
    );

    const list = within(entry).getByRole("list", { name: openSourceUpstreamListLabel("Archify") });
    expect(within(list).getByRole("link", { name: /#2165/ }).closest("li")).toHaveTextContent(
      "Merged"
    );
    expect(
      within(entry).getByRole("link", { name: "View my pull requests to Archify on GitHub" })
    ).toHaveAttribute(
      "href",
      "https://github.com/tt-a1i/archify/pulls?q=is%3Apr+author%3Aalipajand"
    );
  });

  it("should feature the merged Storybook pull request first, with its issue and release", () => {
    renderPage();

    const entry = article("Storybook");
    const highlight = within(entry).getByRole("region", {
      name: "Preserving shared Storybook preview configurations",
    });
    expect(highlight).toHaveTextContent("Merged");
    for (const [name, href] of [
      [
        "Open Storybook pull request #38048 on GitHub",
        "https://github.com/storybookjs/storybook/pull/38048",
      ],
      [/issue #38034/, "https://github.com/storybookjs/storybook/issues/38034"],
      [/v11\.1\.2/, "https://github.com/storybookjs/storybook/releases/tag/v11.1.2"],
    ] as const) {
      expect(within(highlight).getByRole("link", { name })).toHaveAttribute("href", href);
    }
    expect(within(entry).queryByRole("img")).toBeNull();
    expect(
      entry.compareDocumentPosition(article("Archify")) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it.each([
    {
      title: "Storybook",
      number: 38048,
      linkName: "View my pull requests to Storybook on GitHub",
      href: "https://github.com/storybookjs/storybook/pulls?q=is%3Apr+author%3Aalipajand",
    },
    {
      title: "Meshery",
      number: 26118,
      linkName: "View my pull requests to Meshery on GitHub",
      href: "https://github.com/meshery/meshery/pulls?q=is%3Apr+author%3Aalipajand",
    },
    {
      title: "Next.js",
      number: 102902,
      linkName: "View my pull requests to Next.js on GitHub",
      href: "https://github.com/vercel/next.js/pulls?q=is%3Apr+author%3Aalipajand",
    },
    {
      title: "Supabase",
      number: 55817,
      linkName: "View my pull requests to Supabase on GitHub",
      href: "https://github.com/supabase/supabase/pulls?q=is%3Apr+author%3Aalipajand",
    },
    {
      title: "Vercel AI SDK",
      number: 25862,
      linkName: "View my pull requests to the Vercel AI SDK on GitHub",
      href: "https://github.com/vercel/ai/pulls?q=is%3Apr+author%3Aalipajand",
    },
  ])(
    "should list the $title pull requests with their GitHub status and link to all of them",
    ({ title, number, linkName, href }) => {
      renderPage();

      const entry = article(title);
      expect(within(entry).getByText("Role")).toBeInTheDocument();
      expect(
        within(entry).getByText(/^Pull request author · (first pull request|merged)/)
      ).toBeInTheDocument();
      const list = within(entry).getByRole("list", { name: openSourceUpstreamListLabel(title) });
      const view = VIEWS.find((item) => item.number === number);
      const link = within(list).getByRole("link", { name: new RegExp(`#${number}`) });
      expect(link).toHaveAttribute("href", view?.url);
      expect(document.getElementById(view?.anchor ?? "")).not.toBeNull();
      expect(link.closest("li")).toHaveTextContent(view?.statusLabel ?? "");
      expect(within(entry).getByRole("link", { name: linkName })).toHaveAttribute("href", href);
    }
  );

  it("should list the merged next-intl pull request and link to all of them", () => {
    renderPage();

    const entry = article("next-intl");
    expect(
      within(entry).getByText("Pull request author · merged December 22, 2026")
    ).toBeInTheDocument();
    const list = within(entry).getByRole("list", {
      name: openSourceUpstreamListLabel("next-intl"),
    });
    const link = within(list).getByRole("link", { name: /#2620/ });
    expect(link).toHaveAttribute("href", "https://github.com/amannn/next-intl/pull/2620");
    expect(link.closest("li")).toHaveTextContent("Merged");
    expect(
      within(entry).getByRole("link", { name: "View my pull requests to next-intl on GitHub" })
    ).toHaveAttribute(
      "href",
      "https://github.com/amannn/next-intl/pulls?q=is%3Apr+author%3Aalipajand"
    );
  });

  it("opens upstream and external links in separate tabs without sharing the opener or referrer", () => {
    const { container } = renderPage();
    // "View all" stays on the page: it jumps to the timeline.
    const links = container.querySelectorAll(
      `main a[href^="https://"], #upstream a:not([href$="#${OPEN_SOURCE_TIMELINE_ID}"])`
    );
    for (const link of links) {
      expect(link.getAttribute("href")).not.toMatch(/^#/);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link.getAttribute("rel")?.split(/\s+/)).toEqual(
        expect.arrayContaining(["nofollow", "noopener", "noreferrer"])
      );
    }
  });

  describe("an upstream card with more items than it shows", () => {
    const repository = "career-ops-hq/career-ops";
    const all = VIEWS.filter((view) => view.repository === repository);
    const viewAll = () =>
      within(article("career-ops")).getByRole("link", {
        name: openSourceUpstreamViewAllAriaLabel("career-ops", all.length),
      });
    const scrollIntoView = jest.fn();

    beforeEach(() => {
      Element.prototype.scrollIntoView = scrollIntoView;
    });

    afterEach(() => {
      scrollIntoView.mockClear();
      window.history.replaceState(null, "", "/");
    });

    it("should list only the newest items and link to the rest in the timeline", () => {
      renderPage();

      expect(all.length).toBeGreaterThan(OPEN_SOURCE_UPSTREAM_SHOWN);
      const list = within(article("career-ops")).getByRole("list", {
        name: openSourceUpstreamListLabel("career-ops"),
      });
      expect(
        within(list)
          .getAllByRole("link")
          .map((link) => link.getAttribute("href"))
      ).toEqual(all.slice(0, OPEN_SOURCE_UPSTREAM_SHOWN).map((view) => view.url));
      expect(viewAll()).toHaveTextContent(`View all ${all.length}`);
      expect(viewAll()).toHaveAttribute(
        "href",
        `?repo=career-ops-hq%2Fcareer-ops#${OPEN_SOURCE_TIMELINE_ID}`
      );
      expect(viewAll()).not.toHaveAttribute("target");
    });

    it("should filter the timeline to that repository, scroll there smoothly and move focus", () => {
      renderPage();

      fireEvent.click(viewAll());

      expect(window.location.search).toBe("?repo=career-ops-hq%2Fcareer-ops");
      expect(window.location.hash).toBe(`#${OPEN_SOURCE_TIMELINE_ID}`);
      const timeline = screen.getByRole("region", { name: OPEN_SOURCE_TIMELINE_HEADING });
      expect(timeline).toHaveFocus();
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth", block: "start" });
      expect(scrollIntoView.mock.contexts[0]).toBe(timeline);
      expect(within(timeline).getByRole("status")).toHaveTextContent(
        openSourceResultCount(all.length, VIEWS.length)
      );
    });

    it("should jump without animation when reduced motion is requested", () => {
      installMatchMedia(true);
      renderPage();

      fireEvent.click(viewAll());

      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "auto", block: "start" });
    });

    describe("when Back is pressed", () => {
      const back = () =>
        act(() => {
          window.history.replaceState(null, "", "/");
          window.dispatchEvent(new PopStateEvent("popstate"));
        });
      let scrollTo: jest.SpyInstance;

      beforeEach(() => {
        jest.useFakeTimers();
        window.history.replaceState(null, "", "/");
        scrollTo = jest.spyOn(window, "scrollTo").mockImplementation(() => {});
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      it("should return to the card while the page may still be scrolling", () => {
        renderPage();

        fireEvent.click(viewAll());
        back();

        expect(scrollTo).toHaveBeenCalledWith({ top: window.scrollY, behavior: "instant" });
      });

      it("should leave the place to the browser once a scroll can no longer be running", () => {
        renderPage();

        fireEvent.click(viewAll());
        act(() => {
          jest.advanceTimersByTime(3000);
        });
        back();

        expect(scrollTo).not.toHaveBeenCalled();
      });
    });

    it("should leave a modified click to the browser", () => {
      renderPage();
      // jsdom cannot follow the link; only the handler's own choice is under test.
      const followed = jest.fn((event: Event) => event.preventDefault());
      viewAll().addEventListener("click", followed);

      fireEvent.click(viewAll(), { metaKey: true });

      expect(followed).toHaveBeenCalledTimes(1);

      expect(scrollIntoView).not.toHaveBeenCalled();
      expect(window.location.search).toBe("");
    });

    it("should not offer the link on a card that already shows everything", () => {
      renderPage();

      expect(within(article("Storybook")).queryByRole("link", { name: /^View all/ })).toBeNull();
    });
  });

  it("should leave a timeline-only project out of the upstream cards and keep its work in the timeline", () => {
    renderPage();

    const hidden = OPEN_SOURCE_UPSTREAM_PROJECTS.filter((project) => project.timelineOnly);
    expect(hidden.map((project) => project.title)).toEqual(["GitBot Library"]);
    expect(article("GitBot Library")).toBeNull();
    const timeline = screen.getByRole("region", { name: OPEN_SOURCE_TIMELINE_HEADING });
    expect(
      timeline.querySelector('a[href="https://github.com/gitbot-hq/Library/pull/99"]')
    ).not.toBeNull();
  });

  it("limits upstream cards to items opened since 2026 and keeps the full timeline", () => {
    const item = CONTRIBUTION_SNAPSHOT.contributions[0];
    const contributions = [
      { repository: "career-ops-hq/career-ops", createdAt: "2025-12-31T23:59:59Z" },
      { repository: "career-ops-hq/career-ops", createdAt: "2026-01-01T00:00:00Z" },
      { repository: "career-ops-hq/career-ops", createdAt: "2027-01-01T00:00:00Z" },
      { repository: "vercel/next.js", createdAt: "2025-12-31T23:59:59Z" },
    ].map(({ repository, createdAt }, number) => ({
      ...item,
      repository,
      createdAt,
      number: number + 1,
      kind: "issue" as const,
      url: `https://github.com/${repository}/issues/${number + 1}`,
    }));
    renderPage(ALL_ARTICLE_HREFS, { ...CONTRIBUTION_SNAPSHOT, contributions });

    const list = within(article("career-ops")).getByRole("list", {
      name: openSourceUpstreamListLabel("career-ops"),
    });
    expect(
      within(list)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href"))
    ).toEqual([contributions[2].url, contributions[1].url]);
    expect(article("Next.js")).toBeNull();
    const timeline = screen.getByRole("region", { name: OPEN_SOURCE_TIMELINE_HEADING });
    expect(within(timeline).getAllByRole("link")).toHaveLength(contributions.length);
  });

  it("should show ci-kit as a versioned release of my own", () => {
    renderPage();

    const ciKit = article("ci-kit");
    expect(within(ciKit).getByText(OPEN_SOURCE_RELEASE_LABEL)).toBeInTheDocument();
    expect(within(ciKit).getByText("v2.2.0")).toBeInTheDocument();
    expect(
      within(ciKit).getByText(/December 20, 2026 · first release November 20, 2026$/)
    ).toBeInTheDocument();
    expect(within(ciKit).getByText(/^Six GitHub Actions and a CLI/)).toBeInTheDocument();
    expect(
      within(ciKit).getByRole("link", { name: openSourceRepositoryAriaLabel("ci-kit") })
    ).toHaveAttribute("href", "https://github.com/alipajand/ci-kit");
    expect(
      within(ciKit).getByRole("link", { name: openSourceCaseStudyAriaLabel("ci-kit") })
    ).toHaveAttribute("href", "/portfolio/ci-kit");
  });

  it("should list an external reference only on the project it belongs to", () => {
    renderPage();

    const withReferences = [...OPEN_SOURCE_PROJECTS, ...OPEN_SOURCE_UPSTREAM_PROJECTS].filter(
      (project) => project.externalReferences?.length
    );
    expect(withReferences.map((project) => project.title)).toEqual([
      "agent-readiness-action",
      "Storybook",
      "Archify",
      "career-ops",
      "next-intl",
      "Meshery",
      "Next.js",
      "Supabase",
      "Vercel AI SDK",
    ]);

    const action = article("agent-readiness-action");
    const list = within(action).getByRole("list", { name: OPEN_SOURCE_EXTERNAL_REFERENCES_LABEL });
    expect(within(list).getByText("Selected for the XERJ Corpus Hub")).toBeInTheDocument();
    expect(
      within(list).getByText(
        "Agent Readiness integration work was selected as an attributed open-source reference for AI-assisted software development."
      )
    ).toBeInTheDocument();
    const link = within(list).getByRole("link", {
      name: "View contributor profile on the XERJ Corpus Hub",
    });
    expect(link).toHaveAttribute("href", "https://hub.xerj.org/contributors/alipajand");
    expect(link).toHaveTextContent("View contributor profile");

    OPEN_SOURCE_PROJECTS.filter((project) => !project.externalReferences?.length).forEach(
      (project) => {
        expect(
          within(article(project.title)).queryByText(OPEN_SOURCE_EXTERNAL_REFERENCES_LABEL)
        ).not.toBeInTheDocument();
      }
    );
  });

  it("should index every project with an in-page link to its entry", () => {
    renderPage();

    const index = screen.getByRole("navigation", { name: OPEN_SOURCE_PROJECTS_INDEX_ARIA_LABEL });
    const links = within(index).getAllByRole("link");
    expect(links).toHaveLength(OPEN_SOURCE_PROJECTS.length);
    links.forEach((link, position) => {
      const target = link.getAttribute("href")?.slice(1) ?? "";
      expect(document.getElementById(target)).toBe(article(OPEN_SOURCE_PROJECTS[position].title));
    });
    expect(within(index).getByText("Library")).toBeInTheDocument();
    expect(screen.getByText(OPEN_SOURCE_INSTALL_NOTE)).toBeInTheDocument();
  });

  it("should render the section headings in the artifact order", () => {
    renderPage();

    expect(
      screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)
    ).toEqual([
      OPEN_SOURCE_PROJECTS_HEADING,
      OPEN_SOURCE_SHARED_PRINCIPLES_HEADING,
      OPEN_SOURCE_UPSTREAM_HEADING,
      OPEN_SOURCE_TIMELINE_HEADING,
      OPEN_SOURCE_TECHNOLOGY_HEADING,
      "Explore the repositories",
    ]);
  });

  it("should render the working principles and every technology badge", () => {
    renderPage();

    OPEN_SOURCE_SHARED_PRINCIPLES.forEach((principle) => {
      expect(screen.getByRole("heading", { level: 3, name: principle.title })).toBeInTheDocument();
      expect(screen.getByText(principle.body)).toBeInTheDocument();
    });
    const badges = screen.getByRole("list", { name: OPEN_SOURCE_TECHNOLOGY_HEADING });
    expect(
      within(badges)
        .getAllByRole("listitem")
        .map((item) => item.textContent)
    ).toEqual(
      OPEN_SOURCE_TECHNOLOGY_BADGES.map(
        (badge, index) => `${String(index + 1).padStart(2, "0")}${badge}`
      )
    );
  });

  it("should chart activity from the snapshot only, with the numbers in a table", () => {
    render(
      <OpenSourceActivity
        contributions={CONTRIBUTION_SNAPSHOT.contributions}
        fetchedAt={CONTRIBUTION_SNAPSHOT.fetchedAt}
      />
    );

    const section = screen.getByRole("region", { name: OPEN_SOURCE_ACTIVITY_HEADING });
    expect(within(section).getByText(OPEN_SOURCE_ACTIVITY_LEDE)).toBeInTheDocument();
    expect(within(section).getByText("Measured")).toBeInTheDocument();
    const figure = within(section).getByRole("figure");
    expect(figure).toHaveAccessibleName(/^Pull requests and issues opened per month/);
    expect(within(section).getByText(OPEN_SOURCE_ACTIVITY_TABLE_SUMMARY)).toBeInTheDocument();
    const table = within(section).getByRole("table");
    const activeMonths = new Set(
      CONTRIBUTION_SNAPSHOT.contributions.map(({ createdAt }) => createdAt.slice(0, 7))
    );
    expect(figure.querySelectorAll("ol > li")).toHaveLength(activeMonths.size);
    const totals = within(table)
      .getAllByRole("row")
      .slice(1)
      .map((row) =>
        within(row)
          .getAllByRole("cell")
          .map((cell) => Number(cell.textContent))
      );
    const [merged, open, closed, total] = [0, 1, 2, 3].map((column) =>
      totals.reduce((sum, row) => sum + row[column], 0)
    );
    const count = (status: string) =>
      CONTRIBUTION_SNAPSHOT.contributions.filter((item) => item.status === status).length;
    expect({ merged, open, closed, total }).toEqual({
      merged: count("merged"),
      open: count("open"),
      closed: count("closed"),
      total: CONTRIBUTION_SNAPSHOT.contributions.length,
    });
    expect(section.textContent).not.toMatch(/\bcommits?\b/i);
  });

  it("should list every snapshot contribution in the timeline with its status, link and summary", () => {
    renderPage();

    const timeline = screen.getByRole("region", { name: OPEN_SOURCE_TIMELINE_HEADING });
    const entries = timeline.querySelectorAll("[data-contribution]");
    expect(entries).toHaveLength(CONTRIBUTION_SNAPSHOT.contributions.length);
    VIEWS.forEach((view) => {
      const entry = document.getElementById(view.anchor) as HTMLElement;
      expect(entry).toHaveAttribute("data-status", view.status);
      const heading = within(entry).getByRole("heading", { level: 4 });
      expect(within(heading).getByRole("link")).toHaveAttribute("href", view.url);
      expect(entry).toHaveTextContent(view.statusLabel);
      expect(entry).toHaveTextContent(view.dateLine);
    });
    const summaries = within(timeline).getAllByText(OPEN_SOURCE_CONTRIBUTION_SUMMARY_LABEL);
    expect(summaries).toHaveLength(CURATED_CONTRIBUTIONS.length);
    expect(summaries[0].closest("details")).not.toHaveAttribute("open");
    expect(within(timeline).getByText(/^Status from GitHub as of /)).toHaveAttribute(
      "datetime",
      CONTRIBUTION_SNAPSHOT.fetchedAt
    );
  });

  it("should never call an open or closed pull request merged", () => {
    renderPage();

    VIEWS.filter((view) => view.status !== "merged").forEach((view) => {
      const entry = document.getElementById(view.anchor) as HTMLElement;
      expect(entry.querySelector("[data-status]")?.textContent).not.toBe("Merged");
      expect(entry).not.toHaveTextContent(/· merged /);
    });
  });

  it("should close with the repository, writing and contact links", () => {
    renderPage();

    const cta = screen.getByRole("region", { name: "Explore the repositories" });
    expect(within(cta).getByRole("link", { name: OPEN_SOURCE_CTA_PRIMARY_LABEL })).toHaveAttribute(
      "href",
      OPEN_SOURCE_CTA_PRIMARY_HREF
    );
    expect(
      within(cta).getByRole("link", { name: new RegExp(OPEN_SOURCE_CTA_SECONDARY_LABEL) })
    ).toHaveAttribute("href", OPEN_SOURCE_CTA_SECONDARY_HREF);
    expect(
      within(cta).getByRole("link", { name: new RegExp(OPEN_SOURCE_CTA_CONTACT_LABEL) })
    ).toHaveAttribute("href", OPEN_SOURCE_CTA_CONTACT_HREF);
  });

  it("should keep the decorative display line, tickers and diagram out of the accessibility tree", () => {
    const { container } = renderPage();

    const hidden = Array.from(container.querySelectorAll("main > [aria-hidden='true']"));
    expect(hidden).toHaveLength(3);
    expect(container.querySelector("canvas")?.closest("[aria-hidden='true']")).not.toBeNull();
    expect(screen.getByText(openSourceRouteReadout(0))).toBeInTheDocument();
  });
});

describe("OpenSourcePageContent copy buttons", () => {
  const mcp = OPEN_SOURCE_PROJECTS[0];

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should copy the install command and announce it", async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    renderPage();

    const button = screen.getByRole("button", { name: openSourceCopyAriaLabel(mcp.title) });
    button.focus();
    expect(button).toHaveFocus();
    await act(async () => {
      fireEvent.click(button);
    });

    expect(writeText).toHaveBeenCalledWith(mcp.install);
    expect(button).toHaveTextContent("Copied");
    expect(screen.getByText(openSourceCopiedAnnouncement(mcp.title))).toHaveAttribute(
      "role",
      "status"
    );
  });

  it("should select the command when the clipboard refuses, then reset the label", async () => {
    jest.useFakeTimers();
    Object.assign(navigator, {
      clipboard: { writeText: jest.fn().mockRejectedValue(new Error()) },
    });
    renderPage();

    const button = screen.getByRole("button", { name: openSourceCopyAriaLabel(mcp.title) });
    await act(async () => {
      fireEvent.click(button);
    });

    expect(button).toHaveTextContent("Selected");
    expect(screen.getByText(openSourceSelectedAnnouncement(mcp.title))).toBeInTheDocument();
    expect(window.getSelection()?.toString()).toBe(mcp.install);
    act(() => {
      jest.advanceTimersByTime(1600);
    });
    expect(button).toHaveTextContent("Copy");
  });

  it("should fall back to selecting when the clipboard API is missing", () => {
    Object.assign(navigator, { clipboard: undefined });
    renderPage();

    const button = screen.getByRole("button", { name: openSourceCopyAriaLabel(mcp.title) });
    fireEvent.click(button);
    expect(button).toHaveTextContent("Selected");
  });
});

describe("OpenSourcePageContent with reduced motion", () => {
  it("should render the still state with nothing lit or hidden", () => {
    installMatchMedia(true);
    const { container } = renderPage();

    expect(container.querySelectorAll("[data-on]")).toHaveLength(0);
    expect(container.querySelectorAll("[data-off]")).toHaveLength(0);
    expect(container.querySelectorAll("[aria-current]")).toHaveLength(0);
  });
});

describe("app/open-source/page", () => {
  it("should keep the canonical metadata", () => {
    expect(metadata.title).toEqual({ absolute: OPEN_SOURCE_META_TITLE });
    expect(metadata.description).toBe(OPEN_SOURCE_META_DESCRIPTION);
    expect(metadata.alternates?.canonical).toBe(`${CANONICAL_URL}/open-source`);
    expect(metadata.openGraph).toEqual(
      expect.objectContaining({ url: `${CANONICAL_URL}/open-source` })
    );
  });

  it("should render the collection and breadcrumb structured data with the page", () => {
    const { container } = render(OpenSourcePage() as ReactElement);

    const blocks = Array.from(container.querySelectorAll('script[type="application/ld+json"]')).map(
      (script) => JSON.parse(script.textContent ?? "{}")
    );
    const types = blocks.map((block) => block["@type"]);
    expect(types).toEqual(expect.arrayContaining(["CollectionPage", "BreadcrumbList"]));
    expect(JSON.stringify(blocks)).toContain(OPEN_SOURCE_PROJECTS[0].repositoryUrl);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("should not claim to contribute to an upstream project until a pull request is merged there", () => {
    for (const project of OPEN_SOURCE_UPSTREAM_PROJECTS) {
      const merged = CONTRIBUTION_SNAPSHOT.contributions.some(
        (item) => item.repository === project.repository && item.status === "merged"
      );
      if (merged) continue;
      expect(project.role).not.toMatch(/contributor|merge/i);
      expect(project.summary).not.toMatch(/\bI contribute/);
      for (const lede of [OPEN_SOURCE_HEADER_INTRO, HOME_OPEN_SOURCE_LEDE]) {
        const claims = lede.split(/,\s*/).filter((clause) => /\bcontribute/.test(clause));
        expect(claims.join(", ")).not.toContain(project.title);
      }
    }
  });

  it("should claim authorship only of my own projects and mention upstream ones separately", () => {
    const { container } = render(OpenSourcePage() as ReactElement);
    const collection = Array.from(container.querySelectorAll('script[type="application/ld+json"]'))
      .map((script) => JSON.parse(script.textContent ?? "{}"))
      .find((block) => block["@type"] === "CollectionPage");

    const authored = collection.mainEntity.itemListElement.map(
      (entry: { item: Record<string, unknown> }) => entry.item
    );
    expect(collection.mainEntity.numberOfItems).toBe(OPEN_SOURCE_PROJECTS.length);
    expect(authored.map((item: { codeRepository: string }) => item.codeRepository)).toEqual(
      OPEN_SOURCE_PROJECTS.map((project) => project.repositoryUrl)
    );
    const upstreamRoots = OPEN_SOURCE_UPSTREAM_PROJECTS.map(
      (project) => `https://github.com/${project.repository}`
    );
    authored.forEach((item: { codeRepository: string; author: unknown }) => {
      expect(upstreamRoots).not.toContain(item.codeRepository);
      expect(item.author).toBeDefined();
    });
    expect(JSON.stringify(authored)).not.toMatch(/vercel|storybookjs|career-ops-hq/);
    const named = (name: string) => authored.find((item: { name: string }) => item.name === name);
    expect(named("ci-kit")).toMatchObject({
      programmingLanguage: "JavaScript",
      softwareVersion: "2.2.0",
    });
    expect(named("Agent Readiness skill and plugins")).not.toHaveProperty("programmingLanguage");

    expect(collection.mentions).toEqual(
      OPEN_SOURCE_UPSTREAM_PROJECTS.map((project) =>
        expect.objectContaining({
          "@type": "SoftwareSourceCode",
          name: project.title,
          codeRepository: `https://github.com/${project.repository}`,
        })
      )
    );
    collection.mentions.forEach((mention: Record<string, unknown>) => {
      expect(mention).not.toHaveProperty("author");
    });
  });

  it.each([
    ["before", "2026-10-28T16:00:00Z", false],
    ["after", "2026-11-29T12:00:00Z", true],
  ])("should link the career-ops article only %s its publication date", (_when, now, linked) => {
    jest.useFakeTimers({ now: new Date(now), doNotFake: ["setTimeout", "queueMicrotask"] });
    try {
      render(OpenSourcePage() as ReactElement);
    } finally {
      jest.useRealTimers();
    }

    const careerOps = OPEN_SOURCE_UPSTREAM_PROJECTS.find(
      (project) => project.title === "career-ops"
    );
    const [post] = careerOps?.articles ?? [];
    const link = within(article("career-ops")).queryByRole("link", { name: post.title });
    expect(Boolean(link)).toBe(linked);
  });
});
