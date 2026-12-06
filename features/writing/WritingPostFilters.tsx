"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { Chev } from "components/hairline/Icons/Icons";
import { TextField } from "components/hairline/TextField/TextField";
import styles from "features/writing/WritingIndexPosts.module.css";
import {
  matchesWritingFilters,
  parseWritingFilters,
  serializeWritingFilters,
  type TopicLane,
  type WritingFilters,
  type WritingListPost,
} from "features/writing/writingModel";
import {
  WRITING_FEATURED_LABEL,
  WRITING_INDEX_EMPTY_MESSAGE,
  WRITING_NO_MATCHES_MESSAGE,
  WRITING_FILTER_ALL,
  WRITING_FILTER_GROUP_LABEL,
  WRITING_FILTER_LABEL,
  WRITING_FILTERS_LABEL,
  WRITING_READ_ARTICLE,
  WRITING_SEARCH_LABEL,
  WRITING_SEARCH_PLACEHOLDER,
  writingReadingTime,
  writingShownCount,
} from "data/writing";
import { formatDate } from "utils/date";
import {
  readLocationSearch,
  readServerLocationSearch,
  replaceLocationSearch,
  subscribeToLocationSearch,
} from "utils/locationSearch";

interface WritingPostFiltersProps {
  posts: readonly WritingListPost[];
  lanes: readonly TopicLane[];
}

/**
 * Search and topic filters for the index, kept in the URL so a filtered list can be shared.
 * The server renders every post; the controls need JavaScript and are hidden without it.
 */
export const WritingPostFilters = ({ posts, lanes }: WritingPostFiltersProps) => {
  const search = useSyncExternalStore(
    subscribeToLocationSearch,
    readLocationSearch,
    readServerLocationSearch
  );
  const filters = parseWritingFilters(search, lanes);
  const [draftQuery, setDraftQuery] = useState<string | null>(null);
  const query = draftQuery ?? filters.query;
  const shown = posts.filter((post) => matchesWritingFilters(post, { ...filters, query }));
  const chips = [{ key: "all", label: WRITING_FILTER_ALL, count: posts.length }, ...lanes];

  const update = (next: Partial<WritingFilters>) =>
    replaceLocationSearch(
      serializeWritingFilters({ ...filters, query, ...next }, window.location.search)
    );

  return (
    <>
      <form
        role="search"
        aria-label={WRITING_FILTERS_LABEL}
        className={styles.controls}
        onSubmit={(event) => event.preventDefault()}
      >
        <TextField
          label={WRITING_SEARCH_LABEL}
          className={styles.search}
          size="sm"
          type="search"
          value={query}
          placeholder={WRITING_SEARCH_PLACEHOLDER}
          autoComplete="off"
          spellCheck={false}
          maxLength={100}
          onChange={(event) => {
            setDraftQuery(event.target.value);
            update({ query: event.target.value });
          }}
        />
        <div className={styles.filters} role="group" aria-label={WRITING_FILTER_GROUP_LABEL}>
          <span className={styles.label}>{WRITING_FILTER_LABEL}</span>
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              className={styles.chip}
              aria-pressed={filters.topic === chip.key}
              onClick={() => update({ topic: chip.key })}
            >
              {chip.label}
              <span>{chip.count}</span>
            </button>
          ))}
          <span className={styles.count} role="status">
            {writingShownCount(shown.length, posts.length)}
          </span>
        </div>
      </form>
      <ul className={styles.posts}>
        {shown.length === 0 ? (
          <li>
            <p className={styles.empty}>
              {posts.length === 0 ? WRITING_INDEX_EMPTY_MESSAGE : WRITING_NO_MATCHES_MESSAGE}
            </p>
          </li>
        ) : (
          shown.map((post) => (
            <li key={post.slug}>
              <article>
                <Link className={styles.post} href={`/writing/${post.slug}`}>
                  <span className={styles.when}>
                    <time className={styles.date} dateTime={post.date}>
                      {formatDate(post.date)}
                    </time>
                    <span className={styles.date}>{writingReadingTime(post.readingMinutes)}</span>
                  </span>
                  <div className={styles.main}>
                    {post.featured ? (
                      <span className={styles.mono}>{WRITING_FEATURED_LABEL}</span>
                    ) : null}
                    <h3>{post.title}</h3>
                    <p>{post.excerpt}</p>
                    {post.tags.length > 0 ? (
                      <span className={styles.tagline}>{post.tags.join(" · ")}</span>
                    ) : null}
                  </div>
                  <span className={styles.go}>
                    {WRITING_READ_ARTICLE}
                    <Chev />
                  </span>
                </Link>
              </article>
            </li>
          ))
        )}
      </ul>
    </>
  );
};
