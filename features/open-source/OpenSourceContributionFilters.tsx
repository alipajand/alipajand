"use client";

import { type ReactNode, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

import { Button } from "components/hairline/Button/Button";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import type { ContributionType } from "data/contributions";
import {
  OPEN_SOURCE_ACTIVITY_SERIES_LABELS,
  OPEN_SOURCE_FILTER_CLEAR_LABEL,
  OPEN_SOURCE_FILTER_EMPTY,
  OPEN_SOURCE_FILTER_REPOSITORY_ALL,
  OPEN_SOURCE_FILTER_REPOSITORY_LABEL,
  OPEN_SOURCE_FILTER_SEARCH_LABEL,
  OPEN_SOURCE_FILTER_SEARCH_PLACEHOLDER,
  OPEN_SOURCE_FILTER_STATUS_ALL,
  OPEN_SOURCE_FILTER_STATUS_LABEL,
  OPEN_SOURCE_FILTER_TYPE_ALL,
  OPEN_SOURCE_FILTER_TYPE_LABEL,
  OPEN_SOURCE_FILTERS_LABEL,
  openSourceResultCount,
} from "data/openSourcePage";
import styles from "features/open-source/OpenSourceContributions.module.css";
import { CONTRIBUTION_STATUSES, type ContributionStatus } from "utils/contributionSnapshot";
import {
  type ContributionFilters,
  EMPTY_FILTERS,
  hasActiveFilters,
  matchesFilters,
  parseFilters,
  serializeFilters,
} from "utils/contributions";

interface FilterOption<V extends string> {
  value: V;
  label: string;
}

interface OpenSourceContributionFiltersProps {
  repositories: readonly FilterOption<string>[];
  types: readonly FilterOption<ContributionType>[];
  total: number;
  /** The server-rendered list. It stays complete without JavaScript; filtering only hides entries. */
  children: ReactNode;
}

const URL_CHANGE_EVENT = "open-source:filters";

const subscribeToUrl = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  window.addEventListener(URL_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(URL_CHANGE_EVENT, onChange);
  };
};

const readSearch = () => window.location.search;
const readServerSearch = () => "";

/** Keep the filters in the address bar (replace, not push: filtering is not navigation). */
const writeFilters = (filters: ContributionFilters) => {
  const { pathname, search, hash } = window.location;
  window.history.replaceState(
    window.history.state,
    "",
    `${pathname}${serializeFilters(filters, search)}${hash}`
  );
  window.dispatchEvent(new Event(URL_CHANGE_EVENT));
};

type StatusChoice = ContributionStatus | "all";

const STATUS_OPTIONS: readonly FilterOption<StatusChoice>[] = [
  { value: "all", label: OPEN_SOURCE_FILTER_STATUS_ALL },
  ...CONTRIBUTION_STATUSES.map((status) => ({
    value: status,
    label: OPEN_SOURCE_ACTIVITY_SERIES_LABELS[status],
  })),
];

/** Shows or hides each entry and its month, and returns how many entries are shown. */
const applyToList = (list: HTMLElement, filters: ContributionFilters): number => {
  let shown = 0;
  list.querySelectorAll<HTMLElement>("[data-contribution]").forEach((entry) => {
    const match = matchesFilters(
      {
        repository: entry.dataset.repository ?? "",
        type: entry.dataset.type || null,
        status: entry.dataset.status ?? "",
        text: entry.textContent ?? "",
      },
      filters
    );
    entry.hidden = !match;
    if (match) shown += 1;
  });
  list.querySelectorAll<HTMLElement>("[data-month]").forEach((month) => {
    month.hidden = !month.querySelector("[data-contribution]:not([hidden])");
  });
  return shown;
};

/** A one-value store for the shown count, which lives in the DOM the list filters. */
const createCountStore = (initial: number) => {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next: number) => {
      if (next === value) return;
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};

/**
 * Filters for the contribution timeline: search, repository, type and status, kept in the URL.
 * The list itself is rendered on the server, so without JavaScript every entry is readable and
 * these controls are hidden; with it, entries that do not match are hidden and a polite live
 * region says how many remain.
 */
export const OpenSourceContributionFilters = ({
  repositories,
  types,
  total,
  children,
}: OpenSourceContributionFiltersProps) => {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const search = useSyncExternalStore(subscribeToUrl, readSearch, readServerSearch);
  const filters = parseFilters(search);
  const [draftQuery, setDraftQuery] = useState<string | null>(null);
  const query = draftQuery ?? filters.query;
  const [countStore] = useState(() => createCountStore(total));
  const shown = useSyncExternalStore(countStore.subscribe, countStore.get, () => total);
  const active = hasActiveFilters({ ...filters, query });

  const { repository, type, status } = filters;
  useEffect(() => {
    const list = listRef.current;
    if (list) countStore.set(applyToList(list, { repository, type, status, query }));
  }, [countStore, repository, type, status, query]);

  const update = (next: Partial<ContributionFilters>) =>
    writeFilters({ ...filters, query, ...next });

  const clear = () => {
    setDraftQuery("");
    writeFilters(EMPTY_FILTERS);
  };

  return (
    <>
      <div className={styles.filters}>
        <form
          role="search"
          aria-label={OPEN_SOURCE_FILTERS_LABEL}
          className={styles.form}
          onSubmit={(event) => event.preventDefault()}
        >
          <div className={`${styles.field} ${styles.search}`}>
            <label htmlFor={`${id}-q`}>{OPEN_SOURCE_FILTER_SEARCH_LABEL}</label>
            <input
              id={`${id}-q`}
              type="search"
              value={query}
              placeholder={OPEN_SOURCE_FILTER_SEARCH_PLACEHOLDER}
              autoComplete="off"
              spellCheck={false}
              maxLength={100}
              onChange={(event) => {
                setDraftQuery(event.target.value);
                update({ query: event.target.value });
              }}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor={`${id}-repo`}>{OPEN_SOURCE_FILTER_REPOSITORY_LABEL}</label>
            <select
              id={`${id}-repo`}
              value={repository ?? ""}
              onChange={(event) => update({ repository: event.target.value || null })}
            >
              <option value="">{OPEN_SOURCE_FILTER_REPOSITORY_ALL}</option>
              {repositories.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor={`${id}-type`}>{OPEN_SOURCE_FILTER_TYPE_LABEL}</label>
            <select
              id={`${id}-type`}
              value={type ?? ""}
              onChange={(event) =>
                update({
                  type: types.find((option) => option.value === event.target.value)?.value ?? null,
                })
              }
            >
              <option value="">{OPEN_SOURCE_FILTER_TYPE_ALL}</option>
              {types.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <SegmentedControl<StatusChoice>
            legend={OPEN_SOURCE_FILTER_STATUS_LABEL}
            name={`${id}-status`}
            options={STATUS_OPTIONS}
            value={status ?? "all"}
            onChange={(value) => update({ status: value === "all" ? null : value })}
            className={styles.statusFilter}
          />
          <Button variant="quiet" size="sm" disabled={!active} onClick={clear}>
            {OPEN_SOURCE_FILTER_CLEAR_LABEL}
          </Button>
        </form>
      </div>
      <p className={styles.count} role="status">
        {openSourceResultCount(shown, total)}
      </p>
      <div ref={listRef}>{children}</div>
      {shown === 0 ? (
        <div className={styles.empty}>
          <p>{OPEN_SOURCE_FILTER_EMPTY}</p>
          <Button size="sm" onClick={clear}>
            {OPEN_SOURCE_FILTER_CLEAR_LABEL}
          </Button>
        </div>
      ) : null}
    </>
  );
};
