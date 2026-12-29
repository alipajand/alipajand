import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  CURATED_UPSTREAM_REPOSITORIES,
  MAINTAINED_REPOSITORIES,
  type UpstreamRepository,
} from "data/contributionSources";
import { CURATED_CONTRIBUTIONS, type CuratedContribution } from "data/contributions";
import { HOME_OPEN_SOURCE_LEDE } from "data/homepage";
import { NOW_PULLS } from "data/now";
import {
  OPEN_SOURCE_HEADER_INTRO,
  OPEN_SOURCE_META_DESCRIPTION,
  OPEN_SOURCE_PROJECTS,
  OPEN_SOURCE_UPSTREAM_PROJECTS,
} from "data/openSourcePage";
import { HERO_PROOF_ROW } from "data/site";
import { type ContributionSnapshot, contributionKey } from "utils/contributionSnapshot";
import {
  EMPTY_FILTERS,
  hasActiveFilters,
  matchesFilters,
  parseFilters,
  serializeFilters,
} from "utils/contributionFilters";
import {
  buildContributionViews,
  CONTRIBUTION_SNAPSHOT,
  contributionAnchor,
  dateLine,
  featuredPulls,
  filterContributions,
  filterOptions,
  formatSnapshotTime,
  groupByMonth,
  monthlyActivity,
  statusLabel,
  upstreamLede,
  upstreamRole,
} from "utils/contributions";

const base = {
  draft: false,
  stateReason: null,
  updatedAt: "2026-11-02T00:00:00Z",
};

const SNAPSHOT: ContributionSnapshot = {
  schemaVersion: 1,
  login: "alipajand",
  fetchedAt: "2026-12-05T18:08:33.705Z",
  source: "test",
  repositories: [],
  contributions: [
    {
      ...base,
      repository: "vercel/next.js",
      number: 102902,
      kind: "pr",
      title: "Fix the router cache",
      url: "https://github.com/vercel/next.js/pull/102902",
      status: "open",
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-02T00:00:00Z",
      closedAt: null,
      mergedAt: null,
    },
    {
      ...base,
      repository: "career-ops-hq/career-ops",
      number: 8038,
      kind: "pr",
      title: "Add Kimi Code CLI support",
      url: "https://github.com/career-ops-hq/career-ops/pull/8038",
      status: "merged",
      createdAt: "2026-09-10T00:00:00Z",
      closedAt: "2026-12-01T00:00:00Z",
      mergedAt: "2026-12-01T00:00:00Z",
    },
    {
      ...base,
      repository: "career-ops-hq/career-ops",
      number: 7959,
      kind: "pr",
      title: "Cafe resume parser",
      url: "https://github.com/career-ops-hq/career-ops/pull/7959",
      status: "closed",
      createdAt: "2026-09-02T00:00:00Z",
      closedAt: "2026-09-05T00:00:00Z",
      mergedAt: null,
    },
    {
      ...base,
      repository: "career-ops-hq/career-ops",
      number: 7923,
      kind: "issue",
      title: "Investigate a scan",
      url: "https://github.com/career-ops-hq/career-ops/issues/7923",
      status: "closed",
      stateReason: "completed",
      createdAt: "2026-09-01T00:00:00Z",
      closedAt: "2026-09-03T00:00:00Z",
      mergedAt: null,
    },
  ],
};

const CURATED: CuratedContribution[] = [
  {
    repository: "career-ops-hq/career-ops",
    number: 8038,
    kind: "pr",
    type: "feature",
    category: "CLI integration",
    domain: "Agent tooling",
    problem: "Kimi users had no supported path.",
    summary: "Adds a Kimi provider.",
    evidence: ["Unit tests for the provider."],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 7923,
    kind: "pr",
    type: "investigation",
    category: "x",
    domain: "x",
    problem: "x",
    summary: "kind does not match the snapshot",
    evidence: [],
  },
];

describe("buildContributionViews", () => {
  const views = buildContributionViews(SNAPSHOT, CURATED);

  it("should list newest first", () => {
    expect(views.map((view) => view.number)).toEqual([102902, 8038, 7959, 7923]);
  });

  it("should join curated context only when the kind matches", () => {
    const [next, kimi, , issue] = views;
    expect(kimi.curated?.summary).toBe("Adds a Kimi provider.");
    expect(kimi.type).toBe("feature");
    expect(kimi.typeLabel).toBeTruthy();
    expect(next.curated).toBeNull();
    expect(next.typeLabel).toBeNull();
    expect(issue.curated).toBeNull();
  });

  it("should show an item with no record yet with GitHub's facts", () => {
    const item = SNAPSHOT.contributions[0];
    expect(CURATED.map(contributionKey)).not.toContain(contributionKey(item));
    expect(views.find((view) => view.key === contributionKey(item))).toMatchObject({
      curated: null,
      type: null,
      title: item.title,
      url: item.url,
      status: item.status,
      statusLabel: "Open",
    });
  });

  it("should carry GitHub's status, never a stronger one", () => {
    expect(views.map((view) => view.statusLabel)).toEqual([
      "Open",
      "Merged",
      "Closed, not merged",
      "Closed",
    ]);
  });

  it("should build stable anchors and labels", () => {
    expect(views[0]).toMatchObject({
      anchor: "c-next-js-102902",
      repositoryLabel: "Next.js",
      kindLabel: "Pull request",
      month: "2026-12",
      key: "vercel/next.js#102902",
    });
    expect(contributionAnchor({ repository: "gitbot-hq/Library", number: 99 })).toBe(
      "c-library-99"
    );
  });

  it("should show the merge or close date beside the opening date", () => {
    expect(views[0].dateLine).toBe("Opened Dec 1, 2026");
    expect(views[1].dateLine).toBe("Opened Sep 10, 2026 · merged Dec 1, 2026");
    expect(views[2].dateLine).toBe("Opened Sep 2, 2026 · closed Sep 5, 2026");
    expect(
      dateLine({
        createdAt: "2026-01-01T00:00:00Z",
        status: "merged",
        mergedAt: null,
        closedAt: null,
      })
    ).toBe("Opened Jan 1, 2026");
  });

  it("should label drafts as drafts", () => {
    expect(statusLabel({ status: "open", kind: "pr", draft: true })).toBe("Draft");
  });

  it("should group by the month an item was opened", () => {
    expect(groupByMonth(views).map((group) => [group.label, group.items.length])).toEqual([
      ["December 2026", 1],
      ["September 2026", 3],
    ]);
  });

  it("should format the snapshot time in UTC", () => {
    expect(formatSnapshotTime("2026-12-05T18:08:33.705Z")).toBe("Dec 5, 2026, 18:08 UTC");
  });
});

describe("monthlyActivity", () => {
  it("should count each month by status and keep quiet months as zero", () => {
    const months = monthlyActivity(SNAPSHOT.contributions);
    expect(
      months.map(({ month, merged, open, closed, total }) => [month, merged, open, closed, total])
    ).toEqual([
      ["2026-09", 1, 0, 2, 3],
      ["2026-10", 0, 0, 0, 0],
      ["2026-11", 0, 0, 0, 0],
      ["2026-12", 0, 1, 0, 1],
    ]);
    expect(months[0].label).toBe("September 2026");
  });

  it("should cross a year boundary and handle an empty list", () => {
    expect(
      monthlyActivity([
        { createdAt: "2025-12-31T23:59:59Z", status: "open" },
        { createdAt: "2026-01-01T00:00:00Z", status: "merged" },
      ]).map((month) => month.month)
    ).toEqual(["2025-12", "2026-01"]);
    expect(monthlyActivity([])).toEqual([]);
  });

  it("should add up to the snapshot's own status counts", () => {
    const months = monthlyActivity(CONTRIBUTION_SNAPSHOT.contributions);
    const sum = (key: "merged" | "open" | "closed") =>
      months.reduce((total, month) => total + month[key], 0);
    const count = (status: string) =>
      CONTRIBUTION_SNAPSHOT.contributions.filter((item) => item.status === status).length;
    expect([sum("merged"), sum("open"), sum("closed")]).toEqual([
      count("merged"),
      count("open"),
      count("closed"),
    ]);
  });
});

describe("filters", () => {
  it("should parse known values and ignore anything else", () => {
    expect(
      parseFilters("?repo=vercel/ai&type=feature&status=merged&q=router", ["vercel/ai"])
    ).toEqual({
      repository: "vercel/ai",
      type: "feature",
      status: "merged",
      query: "router",
    });
    expect(
      parseFilters("?repo=someone/private-app&type=hack&status=approved", ["vercel/ai"])
    ).toEqual(EMPTY_FILTERS);
    expect(parseFilters(`?q=${"x".repeat(300)}`, []).query).toHaveLength(100);
    expect(parseFilters("", [])).toEqual(EMPTY_FILTERS);
  });

  it("should serialize only active filters and keep unrelated parameters", () => {
    expect(serializeFilters(EMPTY_FILTERS)).toBe("");
    expect(serializeFilters({ ...EMPTY_FILTERS, query: "   " }, "?repo=vercel/ai")).toBe("");
    expect(
      serializeFilters(
        { ...EMPTY_FILTERS, status: "open", query: "cache fix" },
        "?utm=x&status=merged"
      )
    ).toBe("?utm=x&status=open&q=cache+fix");
    const filters = {
      repository: "vercel/next.js",
      type: "production-fix",
      status: "merged",
      query: "a",
    } as const;
    expect(parseFilters(serializeFilters(filters), [filters.repository])).toEqual(filters);
  });

  it("should know when any filter is active", () => {
    expect(hasActiveFilters(EMPTY_FILTERS)).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, query: "  " })).toBe(false);
    expect(hasActiveFilters({ ...EMPTY_FILTERS, status: "open" })).toBe(true);
  });

  it("should match facets exactly and every search word, ignoring case and accents", () => {
    const entry = {
      repository: "vercel/ai",
      type: "reproduction",
      status: "open",
      text: "Cafe Router cache",
    };
    expect(matchesFilters(entry, EMPTY_FILTERS)).toBe(true);
    expect(matchesFilters(entry, { ...EMPTY_FILTERS, query: "cafe ROUTER" })).toBe(true);
    expect(matchesFilters(entry, { ...EMPTY_FILTERS, query: "cafe merged" })).toBe(false);
    expect(matchesFilters(entry, { ...EMPTY_FILTERS, repository: "vercel/next.js" })).toBe(false);
    expect(matchesFilters(entry, { ...EMPTY_FILTERS, type: "feature" })).toBe(false);
    expect(matchesFilters(entry, { ...EMPTY_FILTERS, status: "merged" })).toBe(false);
  });

  it("should filter views by facets and curated text", () => {
    const views = buildContributionViews(SNAPSHOT, CURATED);
    const numbers = (filters: Partial<typeof EMPTY_FILTERS>) =>
      filterContributions(views, { ...EMPTY_FILTERS, ...filters }).map((view) => view.number);
    expect(numbers({ repository: "career-ops-hq/career-ops" })).toEqual([8038, 7959, 7923]);
    expect(numbers({ status: "closed" })).toEqual([7959, 7923]);
    expect(numbers({ type: "feature" })).toEqual([8038]);
    expect(numbers({ query: "kimi provider" })).toEqual([8038]);
    expect(numbers({ query: "#102902" })).toEqual([102902]);
    expect(numbers({ query: "resume" })).toEqual([7959]);
    expect(numbers({ query: "nothing matches this" })).toEqual([]);
  });

  it("includes newly discovered repositories in filters and distinguishes namesakes", () => {
    const views = buildContributionViews({
      ...SNAPSHOT,
      contributions: ["example/archify", "tt-a1i/archify"].map((repository) => ({
        ...SNAPSHOT.contributions[0],
        repository,
      })),
    });
    expect(views[0].anchor).not.toBe(views[1].anchor);
    const { repositories } = filterOptions(views);
    expect(repositories).toContainEqual({ value: "example/archify", label: "example/archify" });
    expect(repositories).toContainEqual({ value: "tt-a1i/archify", label: "Archify" });
    expect(contributionAnchor({ repository: "tt-a1i/archify", number: 1825 })).toBe(
      "c-tt-a1i:archify-1825"
    );
    const filters = parseFilters(
      "?repo=tt-a1i%2Farchify",
      repositories.map(({ value }) => value)
    );
    expect(filterContributions(views, filters).map(({ repository }) => repository)).toEqual([
      "tt-a1i/archify",
    ]);
  });

  it("should offer only the repositories and types that occur", () => {
    const options = filterOptions(buildContributionViews(SNAPSHOT, CURATED));
    expect(options.repositories).toEqual([
      { value: "vercel/next.js", label: "Next.js" },
      { value: "career-ops-hq/career-ops", label: "career-ops" },
    ]);
    expect(options.types.map((option) => option.value)).toEqual(["feature"]);
  });
});

describe("featuredPulls", () => {
  const views = buildContributionViews(SNAPSHOT, CURATED);
  const [example] = OPEN_SOURCE_UPSTREAM_PROJECTS.flatMap((entry) => entry.highlights ?? []);
  const featured = (repository: UpstreamRepository, ...numbers: number[]) => ({
    repository,
    highlights: numbers.map((number) => ({ ...example, number })),
  });
  const view = (status: "open" | "merged" | "closed") => ({ ...views[0], status });

  it("should return nothing for a project without highlights", () => {
    expect(featuredPulls({ repository: "vercel/next.js" }, views)).toEqual([]);
  });

  it("should refuse to feature an open pull request or one the snapshot lacks", () => {
    expect(() => featuredPulls(featured("vercel/next.js", 102902), views)).toThrow(
      /lists it as Open/
    );
    expect(() => featuredPulls(featured("vercel/next.js", 1), views)).toThrow(
      /not in the snapshot/
    );
  });

  it("should refuse a pull request closed without merging, and a duplicate", () => {
    const { repository, number } = views[0];
    const once = featured(repository as UpstreamRepository, number);
    const twice = featured(repository as UpstreamRepository, number, number);
    expect(() => featuredPulls(once, [view("closed")])).toThrow(/lists it as/);
    expect(featuredPulls(once, [view("merged")])).toHaveLength(1);
    expect(() => featuredPulls(twice, [view("merged")])).toThrow(/featured twice/);
  });
});

describe("upstreamRole", () => {
  const project = { repository: "vercel/ai" as const, role: "Pull request author" };
  const pull = (createdAt: string, mergedAt: string | null = null) => ({
    repository: "vercel/ai",
    kind: "pr" as const,
    createdAt,
    mergedAt,
  });
  const first = "2026-12-01T10:00:00Z";
  const second = "2026-12-03T10:00:00Z";

  it("should follow the snapshot from first pull request to first merge", () => {
    expect(upstreamRole(project, [pull(second), pull(first)])).toBe(
      "Pull request author · first pull request December 1, 2026"
    );
    expect(upstreamRole(project, [pull(second, second), pull(first)])).toBe(
      "Pull request author · merged December 3, 2026"
    );
    expect(upstreamRole(project, [pull(second, second), pull(first, "2026-12-05T10:00:00Z")])).toBe(
      "Pull request author · first merge December 3, 2026"
    );
    expect(upstreamRole(project, [])).toBe("Pull request author");
  });
});

describe("upstreamLede", () => {
  const projects = [
    { title: "Storybook", repository: "storybookjs/storybook" as const },
    { title: "Next.js", repository: "vercel/next.js" as const },
  ];
  const pull = (repository: string, status: "open" | "merged" | "closed") => ({
    repository,
    status,
    kind: "pr" as const,
  });

  it("should move a project from review to merged when its pull request merges", () => {
    const next = pull("vercel/next.js", "open");
    expect(upstreamLede(projects, [pull("storybookjs/storybook", "open"), next])).toMatch(
      /My pull requests are in review at Storybook and Next\.js\.$/
    );
    expect(upstreamLede(projects, [pull("storybookjs/storybook", "merged"), next])).toMatch(
      /My pull requests are merged in Storybook, and in review at Next\.js\.$/
    );
  });

  it("should leave out a project whose pull requests were all closed", () => {
    expect(upstreamLede(projects, [pull("storybookjs/storybook", "closed")])).not.toMatch(
      /Storybook|pull request/
    );
  });
});

describe("committed contribution data", () => {
  const snapshotKeys = CONTRIBUTION_SNAPSHOT.contributions.map(contributionKey);
  const curatedKeys = CURATED_CONTRIBUTIONS.map(contributionKey);

  // The weekly refresh adds new items before anyone writes their context, so a snapshot item
  // may have no record yet; a record must still point at an item the snapshot holds.
  it("should match every hand-written record to a snapshot item, once", () => {
    expect(curatedKeys.filter((key) => !snapshotKeys.includes(key))).toEqual([]);
    expect(new Set(curatedKeys).size).toBe(curatedKeys.length);
  });

  it("should still show snapshot items that have no record yet, with GitHub's facts", () => {
    const views = buildContributionViews(CONTRIBUTION_SNAPSHOT);
    expect(views.map((view) => view.key).sort()).toEqual([...snapshotKeys].sort());
    views
      .filter((view) => !curatedKeys.includes(view.key))
      .forEach((view) => {
        expect(view.curated).toBeNull();
        expect(view.title.trim()).not.toBe("");
        expect(view.url).toMatch(/^https:\/\/github\.com\//);
      });
  });

  it("should agree with the snapshot on each item's kind", () => {
    const kinds = new Map(
      CONTRIBUTION_SNAPSHOT.contributions.map((item) => [contributionKey(item), item.kind])
    );
    CURATED_CONTRIBUTIONS.forEach((entry) => {
      expect([contributionKey(entry), entry.kind]).toEqual([
        contributionKey(entry),
        kinds.get(contributionKey(entry)),
      ]);
    });
  });

  it("should write complete, status-neutral context for each item", () => {
    CURATED_CONTRIBUTIONS.forEach((entry) => {
      expect(entry.problem.trim()).not.toBe("");
      expect(entry.summary.trim()).not.toBe("");
      expect(entry.evidence.length).toBeGreaterThan(0);
      expect(CURATED_UPSTREAM_REPOSITORIES).toContain(entry.repository);
      // Status comes from the snapshot; the hand-written text must not claim one.
      expect(`${entry.problem} ${entry.summary} ${entry.evidence.join(" ")}`).not.toMatch(
        /\b(was|been|got) merged\b|\bmerged (on|in)\b/i
      );
    });
  });

  // The weekly refresh rewrites only the snapshot. Featured copy and its card live in
  // data/openSourcePage.ts and public/, so they survive it; this fails CI if one stops being merged.
  it("should feature only pull requests the snapshot lists as merged, with a local card", () => {
    const views = buildContributionViews(CONTRIBUTION_SNAPSHOT);
    const featured = OPEN_SOURCE_UPSTREAM_PROJECTS.filter((project) => project.highlights?.length);
    expect(featured.map((project) => project.repository)).toEqual([
      "storybookjs/storybook",
      "tt-a1i/archify",
      "amannn/next-intl",
      "career-ops-hq/career-ops",
    ]);
    for (const project of featured) {
      for (const { highlight, pull } of featuredPulls(project, views)) {
        expect(pull.status).toBe("merged");
        const image = highlight.image;
        if (image) {
          expect(image.src).toMatch(/^\/open-source-media\//);
          expect(readFileSync(join(process.cwd(), "public", image.src)).length).toBeGreaterThan(0);
          expect(image.alt.trim()).not.toBe("");
        }
      }
    }
  });

  // Status belongs to the snapshot. Copy that types it goes stale when a pull request merges.
  it("should not type a review status into upstream copy", () => {
    const copy = [
      OPEN_SOURCE_META_DESCRIPTION,
      OPEN_SOURCE_HEADER_INTRO,
      HOME_OPEN_SOURCE_LEDE,
      ...HERO_PROOF_ROW.map((proof) => proof.label),
      ...NOW_PULLS.map((entry) => entry.text),
      ...OPEN_SOURCE_UPSTREAM_PROJECTS.flatMap((project) => [
        project.summary,
        project.contribution,
        project.resumeLine ?? "",
        ...(project.highlights ?? []).flatMap((entry) => [
          entry.plainSummary,
          entry.problem,
          entry.implementation,
          entry.outcome,
        ]),
      ]),
    ];
    for (const line of copy) {
      expect(line).not.toMatch(
        /\b(under|awaiting) review\b|\bin review at\b|\b(are|is|still) in review\b|\bpull requests? in review\b|\bopen (ones|pull requests?)\b/i
      );
    }
  });

  it("should never call the Vercel AI SDK reproduction a fix", () => {
    const entry = CURATED_CONTRIBUTIONS.find((item) => contributionKey(item) === "vercel/ai#25862");
    expect(entry?.type).toBe("reproduction");
    const text = `${entry?.problem} ${entry?.summary} ${entry?.evidence.join(" ")}`;
    expect(text).not.toMatch(/\bfix(es|ed)\b/i);
    expect(text).toMatch(/proposes no fix/);
  });

  it("should show the release each maintained project's repository last published", () => {
    CONTRIBUTION_SNAPSHOT.repositories
      .filter((repository) => repository.latestRelease)
      .forEach((repository) => {
        const project = OPEN_SOURCE_PROJECTS.find(
          (entry) => entry.repositoryUrl === repository.url
        );
        if (project?.version) {
          expect([repository.nameWithOwner, `v${project.version}`]).toEqual([
            repository.nameWithOwner,
            repository.latestRelease?.tag,
          ]);
        }
      });
  });

  it("should link only to declared public upstream and maintained repositories", () => {
    const raw = readFileSync(join(process.cwd(), "data/contributionsSnapshot.json"), "utf8");
    const upstream = CONTRIBUTION_SNAPSHOT.repositories
      .filter((repo) => repo.role === "upstream")
      .map((repo) => repo.nameWithOwner);
    expect(new Set(upstream)).toEqual(
      new Set(CONTRIBUTION_SNAPSHOT.contributions.map((item) => item.repository))
    );
    const allowed = new Set<string>([...upstream, ...MAINTAINED_REPOSITORIES]);
    const named = [...raw.matchAll(/github\.com\/([^/"]+\/[^/"#]+)/g)].map((match) => match[1]);
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((name) => !allowed.has(name))).toEqual([]);
    expect(CONTRIBUTION_SNAPSHOT.repositories.every((entry) => entry.visibility === "public")).toBe(
      true
    );
  });
});
