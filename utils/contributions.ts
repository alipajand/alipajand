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
  type OpenSourceUpstreamProject,
} from "data/openSourcePage";
import {
  type ContributionKind,
  type ContributionSnapshot,
  type ContributionStatus,
  contributionKey,
  parseContributionSnapshot,
  type SnapshotContribution,
} from "utils/contributionSnapshot";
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
  contribution: Pick<SnapshotContribution, "createdAt" | "mergedAt" | "closedAt" | "status">
): string => {
  const parts = [
    `${OPEN_SOURCE_DATE_LABELS.opened} ${formatContributionDate(contribution.createdAt)}`,
  ];
  if (contribution.status === "merged" && contribution.mergedAt) {
    parts.push(
      `${OPEN_SOURCE_DATE_LABELS.merged} ${formatContributionDate(contribution.mergedAt)}`
    );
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
        dateLine: dateLine(contribution),
        month: monthKey(contribution.createdAt),
        curated: record,
        type: record?.type ?? null,
        typeLabel: record ? CONTRIBUTION_TYPE_LABELS[record.type] : null,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.number - a.number);
};

/**
 * The pull request a project's highlight features. Throws unless the snapshot lists it as merged,
 * so the build fails before an open or closed pull request can be presented as shipped.
 */
export const highlightContribution = (
  project: Pick<OpenSourceUpstreamProject, "repository" | "highlight">,
  views: readonly ContributionView[]
): ContributionView | null => {
  if (!project.highlight) return null;
  const { number } = project.highlight;
  const view = views.find(
    (entry) =>
      entry.repository === project.repository && entry.number === number && entry.kind === "pr"
  );
  if (!view) {
    throw new Error(
      `Open source: ${project.repository}#${number} is featured but not in the snapshot`
    );
  }
  if (view.status !== "merged") {
    throw new Error(
      `Open source: ${project.repository}#${number} is featured but GitHub lists it as ${view.statusLabel}`
    );
  }
  return view;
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
