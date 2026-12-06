import { UPSTREAM_REPOSITORIES } from "data/contributionSources";
import { CONTRIBUTION_TYPES, type ContributionType } from "data/contributions";
import { CONTRIBUTION_STATUSES, type ContributionStatus } from "utils/contributionSnapshot";
import { matchesAllWords } from "utils/searchText";

/*
 * Kept apart from utils/contributions, which validates the committed snapshot when it loads: the
 * filter controls run in the browser and need none of that data.
 */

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

/** Every search word must appear somewhere in the entry; facets must match exactly. */
export const matchesFilters = (
  contribution: FilterableContribution,
  filters: ContributionFilters
): boolean => {
  if (filters.repository && contribution.repository !== filters.repository) return false;
  if (filters.type && contribution.type !== filters.type) return false;
  if (filters.status && contribution.status !== filters.status) return false;
  return matchesAllWords(contribution.text, filters.query);
};
