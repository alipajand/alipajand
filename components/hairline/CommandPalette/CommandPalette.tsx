"use client";

import { useRouter } from "next/navigation";
import { type KeyboardEvent, useEffect, useId, useMemo, useState } from "react";

import styles from "components/hairline/CommandPalette/CommandPalette.module.css";
import { Dialog } from "components/hairline/Dialog/Dialog";
import { LiveRegion } from "components/hairline/LiveRegion/LiveRegion";
import {
  SEARCH_DIALOG_TITLE,
  SEARCH_EMPTY_HINT,
  SEARCH_GROUP_LABELS,
  SEARCH_GROUP_LIMIT,
  SEARCH_HINTS,
  SEARCH_INDEX_PATH,
  SEARCH_INPUT_LABEL,
  SEARCH_INPUT_PLACEHOLDER,
  SEARCH_LOAD_FAILED,
  SEARCH_LOADING,
  SEARCH_RESULTS_LABEL,
  searchEmptyTitle,
  searchResultCount,
} from "data/search";
import { trackLinkOpened } from "utils/analytics";
import {
  highlightSegments,
  type SearchEntry,
  type SearchResultGroup,
  searchEntries,
  toSearchEntries,
} from "utils/searchRank";
import { readRecentSearches, rememberRecentSearch } from "utils/searchRecent";
import { isApplePlatform, isSearchKey } from "utils/searchShortcut";

let indexRequest: Promise<SearchEntry[]> | null = null;

/** Fetches the index once per page load; a failed request is forgotten so opening again retries. */
export const loadSearchIndex = (): Promise<SearchEntry[]> => {
  indexRequest ??= fetch(SEARCH_INDEX_PATH)
    .then((response) => {
      if (!response.ok) throw new Error(`Search index answered ${response.status}`);
      return response.json() as Promise<unknown>;
    })
    .then(toSearchEntries)
    .catch((error: unknown) => {
      indexRequest = null;
      throw error;
    });
  return indexRequest;
};

/** With no query: what the reader opened recently, then every top-level page. */
const startingGroups = (
  entries: readonly SearchEntry[],
  recentHrefs: readonly string[]
): SearchResultGroup[] => {
  const byHref = new Map(entries.map((entry) => [entry.href, entry]));
  const recent = recentHrefs
    .map((href) => byHref.get(href))
    .filter((entry): entry is SearchEntry => entry !== undefined);
  const pages = entries.filter((entry) => entry.group === "pages");
  return [
    ...(recent.length ? [{ group: "recent" as const, entries: recent }] : []),
    { group: "pages", entries: pages },
  ];
};

/** A static file, not a route: the router can't render it. */
const isFile = (href: string): boolean => /\.[a-z0-9]+$/i.test(href.split(/[?#]/)[0]);

const Highlighted = ({ text, query }: { text: string; query: string }) =>
  highlightSegments(text, query).map((segment, index) =>
    segment.match ? <mark key={index}>{segment.text}</mark> : segment.text
  );

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export const CommandPalette = ({ open, onClose }: CommandPaletteProps) => {
  const router = useRouter();
  const id = useId();
  const listboxId = `${id}-results`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const [entries, setEntries] = useState<SearchEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [recent, setRecent] = useState(readRecentSearches);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!open) return;
    let current = true;
    loadSearchIndex().then(
      (loaded) => current && setEntries(loaded),
      () => current && setFailed(true)
    );
    return () => {
      current = false;
    };
  }, [open]);

  // Ranking a few hundred entries takes well under a millisecond, so results render with the
  // keystroke; deferring them let a busy main thread leave the list a query behind the field.
  const trimmed = query.trim();
  const groups = useMemo(() => {
    if (!entries) return [];
    return trimmed
      ? searchEntries(entries, trimmed, SEARCH_GROUP_LIMIT)
      : startingGroups(entries, recent);
  }, [entries, trimmed, recent]);
  const offsets = groups.map((_, index) =>
    groups.slice(0, index).reduce((total, group) => total + group.entries.length, 0)
  );
  const options = groups.flatMap((group) => group.entries);
  const count = options.length;
  const activeIndex = Math.min(active, Math.max(count - 1, 0));

  useEffect(() => {
    if (count)
      document
        .getElementById(`${id}-option-${activeIndex}`)
        ?.scrollIntoView?.({ block: "nearest" });
  }, [id, activeIndex, count]);

  const status = failed
    ? SEARCH_LOAD_FAILED
    : !entries
      ? SEARCH_LOADING
      : trimmed && !count
        ? `${searchEmptyTitle(trimmed)}. ${SEARCH_EMPTY_HINT}`
        : trimmed
          ? searchResultCount(count)
          : "";

  const close = () => {
    setQuery("");
    setActive(0);
    setFailed(false);
    onClose();
  };

  const choose = (entry: SearchEntry) => {
    rememberRecentSearch(entry.href);
    setRecent(readRecentSearches());
    close();
    trackLinkOpened(entry.href);
    if (isFile(entry.href)) window.location.assign(entry.href);
    else router.push(entry.href);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isSearchKey(event.nativeEvent, isApplePlatform(navigator.platform))) {
      event.preventDefault();
      close();
      return;
    }
    if (event.nativeEvent.isComposing || !count) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((activeIndex + step + count) % count);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(options[activeIndex]);
    }
  };

  return (
    <Dialog open={open} onClose={close} title={SEARCH_DIALOG_TITLE} className={styles.palette}>
      <div className={styles.field}>
        <input
          ref={(input) => {
            // showModal() focuses the first autofocus descendant; React's autoFocus prop never
            // reaches the DOM, so the attribute is set directly.
            input?.setAttribute("autofocus", "");
          }}
          className={styles.input}
          type="text"
          role="combobox"
          aria-label={SEARCH_INPUT_LABEL}
          aria-expanded={count > 0}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={count ? optionId(activeIndex) : undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          placeholder={SEARCH_INPUT_PLACEHOLDER}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
        />
      </div>

      {count ? (
        <div
          id={listboxId}
          className={styles.results}
          role="listbox"
          aria-label={SEARCH_RESULTS_LABEL}
        >
          {groups.map(({ group, entries: groupEntries }, groupIndex) => (
            <ul
              key={group}
              role="group"
              aria-labelledby={`${id}-${group}`}
              className={styles.group}
            >
              <li role="presentation" id={`${id}-${group}`} className={styles.groupLabel}>
                {SEARCH_GROUP_LABELS[group]}
              </li>
              {groupEntries.map((entry, entryIndex) => {
                const index = offsets[groupIndex] + entryIndex;
                return (
                  <li
                    key={`${group}-${entry.href}`}
                    id={optionId(index)}
                    role="option"
                    aria-selected={index === activeIndex}
                    className={styles.option}
                    onPointerMove={() => {
                      if (index !== activeIndex) setActive(index);
                    }}
                    onClick={() => choose(entry)}
                  >
                    <span className={styles.title}>
                      <Highlighted text={entry.title} query={trimmed} />
                    </span>
                    {entry.detail ? (
                      <span className={styles.detail}>
                        <Highlighted text={entry.detail} query={trimmed} />
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      ) : null}

      {status && !count ? (
        <div className={styles.empty} aria-hidden="true">
          {failed || !entries ? (
            <p>{status}</p>
          ) : (
            <>
              <p className={styles.emptyTitle}>{searchEmptyTitle(trimmed)}</p>
              <p>{SEARCH_EMPTY_HINT}</p>
            </>
          )}
        </div>
      ) : null}

      <LiveRegion visuallyHidden>{status}</LiveRegion>

      <ul className={styles.hints} aria-hidden="true">
        {SEARCH_HINTS.map((hint) => (
          <li key={hint.keys}>
            <kbd>{hint.keys}</kbd> {hint.label}
          </li>
        ))}
      </ul>
    </Dialog>
  );
};
