import {
  CURATED_UPSTREAM_REPOSITORIES,
  LEGACY_ANCHOR_REPOSITORIES,
  type UpstreamRepository,
} from "data/contributionSources";
import {
  CONTRIBUTION_TYPE_LABELS,
  CONTRIBUTION_TYPES,
  type ContributionType,
  CURATED_CONTRIBUTIONS,
  type CuratedContribution,
} from "data/contributions";
import snapshotJson from "data/contributionsSnapshot.json";
import {
  OPEN_SOURCE_DATE_LABELS,
  OPEN_SOURCE_KIND_LABELS,
  OPEN_SOURCE_REPOSITORY_LABELS,
  OPEN_SOURCE_STATUS_LABELS,
  type OpenSourceUpstreamHighlight,
  type OpenSourceUpstreamProject,
  openSourceHeaderLede,
} from "data/openSourcePage";
import {
  type ContributionKind,
  type ContributionSnapshot,
  type ContributionStatus,
  contributionKey,
  parseContributionSnapshot,
  type SnapshotContribution,
  type SnapshotRelease,
} from "utils/contributionSnapshot";
import { formatDate } from "utils/date";
import { type ContributionFilters, matchesFilters } from "utils/contributionFilters";

/** The committed snapshot, validated. A malformed or non-public snapshot fails the build here. */
export const CONTRIBUTION_SNAPSHOT: ContributionSnapshot = parseContributionSnapshot(snapshotJson);

const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
};

/** "Dec 5, 2026", in UTC so the build machine's time zone never changes a date. */
export const formatContributionDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("en-US", DAY_FORMAT);

/** "Dec 5, 2026, 18:08 UTC": when the snapshot was taken. */
export const formatSnapshotTime = (iso: string): string => {
  const date = new Date(iso);
  const time = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
  return `${formatContributionDate(iso)}, ${time} UTC`;
};

/** "2026-11" for grouping; months are UTC. */
export const monthKey = (iso: string): string => iso.slice(0, 7);

export const formatMonth = (key: string, month: "long" | "short" = "long"): string =>
  new Date(`${key}-01T00:00:00Z`).toLocaleDateString("en-US", {
    month,
    year: "numeric",
    timeZone: "UTC",
  });

export const repositoryLabel = (repository: string): string =>
  OPEN_SOURCE_REPOSITORY_LABELS[repository as UpstreamRepository] ?? repository;

export const contributionAnchor = ({
  repository,
  number,
}: Pick<SnapshotContribution, "repository" | "number">): string =>
  // Preserve existing links. Discovered repositories can share a name and issue number.
  LEGACY_ANCHOR_REPOSITORIES.some((name) => name === repository)
    ? `c-${repository
        .split("/")[1]
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}-${number}`
    : `c-${repository.replace("/", ":")}-${number}`;

export const statusLabel = ({
  status,
  kind,
  draft,
}: Pick<SnapshotContribution, "status" | "kind" | "draft">): string => {
  if (status === "open")
    return draft ? OPEN_SOURCE_STATUS_LABELS.draft : OPEN_SOURCE_STATUS_LABELS.open;
  if (status === "merged") return OPEN_SOURCE_STATUS_LABELS.merged;
  return kind === "pr"
    ? OPEN_SOURCE_STATUS_LABELS.closedUnmerged
    : OPEN_SOURCE_STATUS_LABELS.closed;
};

export const dateLine = (
  contribution: Pick<
    SnapshotContribution,
    "createdAt" | "mergedAt" | "closedAt" | "status" | "release"
  >
): string => {
  const parts = [
    `${OPEN_SOURCE_DATE_LABELS.opened} ${formatContributionDate(contribution.createdAt)}`,
  ];
  if (contribution.status === "merged" && contribution.mergedAt) {
    parts.push(
      `${OPEN_SOURCE_DATE_LABELS.merged} ${formatContributionDate(contribution.mergedAt)}`
    );
    if (contribution.release) {
      parts.push(`${OPEN_SOURCE_DATE_LABELS.released} ${contribution.release.tag}`);
    }
  } else if (contribution.status === "closed" && contribution.closedAt) {
    parts.push(
      `${OPEN_SOURCE_DATE_LABELS.closed} ${formatContributionDate(contribution.closedAt)}`
    );
  }
  return parts.join(" · ");
};

export interface ContributionView {
  key: string;
  anchor: string;
  repository: string;
  repositoryLabel: string;
  number: number;
  kind: ContributionKind;
  kindLabel: string;
  title: string;
  url: string;
  status: ContributionStatus;
  statusLabel: string;
  draft: boolean;
  createdAt: string;
  mergedAt: string | null;
  /** Null until the project's own release notes name the pull request. */
  release: SnapshotRelease | null;
  dateLine: string;
  month: string;
  /** Null when no hand-written summary exists yet: the entry shows GitHub's facts only. */
  curated: CuratedContribution | null;
  type: ContributionType | null;
  typeLabel: string | null;
}

/**
 * Only show summaries matching a snapshot entry and its kind. The snapshot is the source of
 * verified status.
 */
export const buildContributionViews = (
  snapshot: ContributionSnapshot,
  curated: readonly CuratedContribution[] = CURATED_CONTRIBUTIONS
): ContributionView[] => {
  const byKey = new Map(curated.map((entry) => [contributionKey(entry), entry]));
  return snapshot.contributions
    .map((contribution): ContributionView => {
      const entry = byKey.get(contributionKey(contribution)) ?? null;
      const record = entry && entry.kind === contribution.kind ? entry : null;
      return {
        key: contributionKey(contribution),
        anchor: contributionAnchor(contribution),
        repository: contribution.repository,
        repositoryLabel: repositoryLabel(contribution.repository),
        number: contribution.number,
        kind: contribution.kind,
        kindLabel: OPEN_SOURCE_KIND_LABELS[contribution.kind],
        title: contribution.title,
        url: contribution.url,
        status: contribution.status,
        statusLabel: statusLabel(contribution),
        draft: contribution.draft,
        createdAt: contribution.createdAt,
        mergedAt: contribution.mergedAt,
        release: contribution.release ?? null,
        dateLine: dateLine(contribution),
        month: monthKey(contribution.createdAt),
        curated: record,
        type: record?.type ?? null,
        typeLabel: record ? CONTRIBUTION_TYPE_LABELS[record.type] : null,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.number - a.number);
};

export interface FeaturedPull {
  highlight: OpenSourceUpstreamHighlight;
  pull: ContributionView;
}

/**
 * The pull requests a project's highlights feature. Throws unless the snapshot lists each one as
 * merged, so the build fails before an open or closed pull request can be presented as shipped.
 */
export const featuredPulls = (
  project: Pick<OpenSourceUpstreamProject, "repository" | "highlights">,
  views: readonly ContributionView[]
): FeaturedPull[] => {
  const seen = new Set<number>();
  return (project.highlights ?? []).map((highlight) => {
    const name = `${project.repository}#${highlight.number}`;
    if (seen.has(highlight.number)) throw new Error(`Open source: ${name} is featured twice`);
    seen.add(highlight.number);
    const pull = views.find(
      (entry) =>
        entry.repository === project.repository &&
        entry.number === highlight.number &&
        entry.kind === "pr"
    );
    if (!pull) throw new Error(`Open source: ${name} is featured but not in the snapshot`);
    if (pull.status !== "merged") {
      throw new Error(
        `Open source: ${name} is featured but GitHub lists it as ${pull.statusLabel}`
      );
    }
    return { highlight, pull };
  });
};

/** The project's role with its first merge, or its first pull request while none has merged. */
export const upstreamRole = (
  project: Pick<OpenSourceUpstreamProject, "repository" | "role">,
  views: readonly Pick<ContributionView, "repository" | "kind" | "createdAt" | "mergedAt">[]
): string => {
  const pulls = views.filter(
    (view) => view.repository === project.repository && view.kind === "pr"
  );
  const merges = pulls.flatMap((pull) => (pull.mergedAt ? [pull.mergedAt] : [])).sort();
  const [opened] = pulls.map((pull) => pull.createdAt).sort();
  const day = (iso: string) => formatDate(iso.slice(0, 10));
  if (merges.length > 1) return `${project.role} · first merge ${day(merges[0])}`;
  if (merges.length === 1) return `${project.role} · merged ${day(merges[0])}`;
  return opened ? `${project.role} · first pull request ${day(opened)}` : project.role;
};

const IN_TEXT = new Intl.ListFormat("en-GB", { type: "conjunction" });

/**
 * The page's opening sentence on upstream work. A project counts as merged once one pull request
 * is, as in review while one is open, and is left out when every pull request was closed.
 */
export const upstreamLede = (
  projects: readonly Pick<OpenSourceUpstreamProject, "title" | "titleInText" | "repository">[],
  views: readonly Pick<ContributionView, "repository" | "kind" | "status">[]
): string => {
  const merged: string[] = [];
  const inReview: string[] = [];
  for (const project of projects) {
    const statuses = views
      .filter((view) => view.repository === project.repository && view.kind === "pr")
      .map((view) => view.status);
    const name = project.titleInText ?? project.title;
    if (statuses.includes("merged")) merged.push(name);
    else if (statuses.includes("open")) inReview.push(name);
  }
  return openSourceHeaderLede(IN_TEXT.format(merged), IN_TEXT.format(inReview));
};

/** Views grouped by the month they were opened, in the order given. */
export const groupByMonth = (views: readonly ContributionView[]) => {
  const groups: { month: string; label: string; items: ContributionView[] }[] = [];
  views.forEach((view) => {
    const last = groups[groups.length - 1];
    if (last?.month === view.month) last.items.push(view);
    else groups.push({ month: view.month, label: formatMonth(view.month), items: [view] });
  });
  return groups;
};

export interface ActivityMonth {
  month: string;
  label: string;
  merged: number;
  open: number;
  closed: number;
  total: number;
}

/**
 * Items opened per month, split by current status. Every month from the first to the last is
 * present, so a quiet month reads as zero rather than disappearing.
 */
export const monthlyActivity = (
  contributions: readonly Pick<SnapshotContribution, "createdAt" | "status">[]
): ActivityMonth[] => {
  if (contributions.length === 0) return [];
  const counts = new Map<string, Record<ContributionStatus, number>>();
  contributions.forEach(({ createdAt, status }) => {
    const key = monthKey(createdAt);
    const row = counts.get(key) ?? { merged: 0, open: 0, closed: 0 };
    row[status] += 1;
    counts.set(key, row);
  });
  const keys = Array.from(counts.keys()).sort();
  const months: ActivityMonth[] = [];
  const [firstYear, firstMonth] = keys[0].split("-").map(Number);
  const last = keys[keys.length - 1];
  for (let index = 0; ; index += 1) {
    const date = new Date(Date.UTC(firstYear, firstMonth - 1 + index, 1));
    const key = date.toISOString().slice(0, 7);
    const row = counts.get(key) ?? { merged: 0, open: 0, closed: 0 };
    months.push({
      month: key,
      label: formatMonth(key),
      ...row,
      total: row.merged + row.open + row.closed,
    });
    if (key === last) return months;
  }
};

/** The text a search runs over, for tests and server-side use; the browser reads the DOM. */
export const searchText = (view: ContributionView): string =>
  [
    view.repository,
    view.repositoryLabel,
    `#${view.number}`,
    view.kindLabel,
    view.title,
    view.statusLabel,
    view.typeLabel ?? "",
    view.curated?.category ?? "",
    view.curated?.domain ?? "",
    view.curated?.problem ?? "",
    view.curated?.summary ?? "",
    ...(view.curated?.evidence ?? []),
  ].join(" ");

export const filterContributions = (
  views: readonly ContributionView[],
  filters: ContributionFilters
): ContributionView[] =>
  views.filter((view) =>
    matchesFilters(
      { repository: view.repository, type: view.type, status: view.status, text: searchText(view) },
      filters
    )
  );

/** The repositories and types that actually occur, in display order, for the filter menus. */
export const filterOptions = (views: readonly ContributionView[]) => {
  const repositories = new Set(views.map((view) => view.repository));
  const ordered = new Set([...CURATED_UPSTREAM_REPOSITORIES, ...Array.from(repositories).sort()]);
  return {
    repositories: Array.from(ordered)
      .filter((name) => repositories.has(name))
      .map((repository) => ({
        value: repository,
        label: repositoryLabel(repository),
      })),
    types: CONTRIBUTION_TYPES.filter((type) => views.some((view) => view.type === type)).map(
      (type) => ({ value: type, label: CONTRIBUTION_TYPE_LABELS[type] })
    ),
  };
};
