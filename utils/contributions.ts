import { UPSTREAM_REPOSITORIES, type UpstreamRepository } from "data/contributionSources";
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
} from "data/openSourcePage";
import {
  CONTRIBUTION_STATUSES,
  type ContributionKind,
  type ContributionSnapshot,
  type ContributionStatus,
  contributionKey,
  parseContributionSnapshot,
  type SnapshotContribution,
} from "utils/contributionSnapshot";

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

/** The in-page anchor of a contribution, e.g. `c-career-ops-8038`. */
export const contributionAnchor = ({
  repository,
  number,
}: Pick<SnapshotContribution, "repository" | "number">): string =>
  `c-${repository
    .split("/")[1]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}-${number}`;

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
 * Join GitHub's facts (snapshot) with the hand-written context (curated records), newest first.
 * A curated record must match the snapshot's kind; one with no snapshot entry is not shown,
 * because its status could not be verified.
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

export interface ContributionFilters {
  repository: string | null;
  type: ContributionType | null;
  status: ContributionStatus | null;
  query: string;
}

export const EMPTY_FILTERS: ContributionFilters = {
  repository: null,
  type: null,
  status: null,
  query: "",
};

const FILTER_PARAMS = { repository: "repo", type: "type", status: "status", query: "q" } as const;

const oneOf = <T extends string>(values: readonly T[], value: string | null): T | null =>
  value !== null && (values as readonly string[]).includes(value) ? (value as T) : null;

/** Read filters from a query string; unknown or invalid values are ignored, never trusted. */
export const parseFilters = (search: string): ContributionFilters => {
  const params = new URLSearchParams(search);
  return {
    repository: oneOf(UPSTREAM_REPOSITORIES, params.get(FILTER_PARAMS.repository)),
    type: oneOf(CONTRIBUTION_TYPES, params.get(FILTER_PARAMS.type)),
    status: oneOf(CONTRIBUTION_STATUSES, params.get(FILTER_PARAMS.status)),
    query: (params.get(FILTER_PARAMS.query) ?? "").slice(0, 100),
  };
};

/**
 * Write filters into a query string, keeping any unrelated parameters. Empty filters are left
 * out, so the unfiltered page keeps its plain URL.
 */
export const serializeFilters = (filters: ContributionFilters, existing = ""): string => {
  const params = new URLSearchParams(existing);
  const values: Record<keyof ContributionFilters, string | null> = {
    repository: filters.repository,
    type: filters.type,
    status: filters.status,
    query: filters.query.trim() || null,
  };
  (Object.keys(FILTER_PARAMS) as (keyof ContributionFilters)[]).forEach((key) => {
    const value = values[key];
    if (value) params.set(FILTER_PARAMS[key], value);
    else params.delete(FILTER_PARAMS[key]);
  });
  const query = params.toString();
  return query ? `?${query}` : "";
};

export const hasActiveFilters = (filters: ContributionFilters): boolean =>
  Boolean(filters.repository || filters.type || filters.status || filters.query.trim());

/** What the filter needs from one entry: its facets and its searchable text. */
export interface FilterableContribution {
  repository: string;
  type: string | null;
  status: string;
  text: string;
}

const normalize = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

/** Every search word must appear somewhere in the entry; facets must match exactly. */
export const matchesFilters = (
  contribution: FilterableContribution,
  filters: ContributionFilters
): boolean => {
  if (filters.repository && contribution.repository !== filters.repository) return false;
  if (filters.type && contribution.type !== filters.type) return false;
  if (filters.status && contribution.status !== filters.status) return false;
  const words = normalize(filters.query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = normalize(contribution.text);
  return words.every((word) => text.includes(word));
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
export const filterOptions = (views: readonly ContributionView[]) => ({
  repositories: UPSTREAM_REPOSITORIES.filter((repository) =>
    views.some((view) => view.repository === repository)
  ).map((repository) => ({ value: repository, label: repositoryLabel(repository) })),
  types: CONTRIBUTION_TYPES.filter((type) => views.some((view) => view.type === type)).map(
    (type) => ({ value: type, label: CONTRIBUTION_TYPE_LABELS[type] })
  ),
});
