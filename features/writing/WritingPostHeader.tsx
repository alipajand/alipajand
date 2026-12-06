import styles from "features/writing/WritingPostHeader.module.css";
import { titleFitStyle } from "features/writing/titleFit";
import {
  WRITING_ARTICLE_PUBLISHED,
  WRITING_ARTICLE_READING,
  WRITING_ARTICLE_TOPICS,
  WRITING_ARTICLE_UPDATED,
  writingReadingTime,
} from "data/writing";
import { formatShortDate } from "utils/date";

interface WritingPostHeaderProps {
  titleId: string;
  title: string;
  excerpt: string;
  date: string;
  updated?: string;
  readingMinutes: number;
  tags: readonly string[];
}

export const WritingPostHeader = ({
  titleId,
  title,
  excerpt,
  date,
  updated,
  readingMinutes,
  tags,
}: WritingPostHeaderProps) => (
  <header className={styles.head}>
    <div className={styles.meta}>
      <dl>
        <div>
          <dt>{WRITING_ARTICLE_PUBLISHED}</dt>
          <dd>
            <time dateTime={date}>{formatShortDate(date)}</time>
          </dd>
        </div>
        {updated && updated !== date ? (
          <div>
            <dt>{WRITING_ARTICLE_UPDATED}</dt>
            <dd>
              <time dateTime={updated}>{formatShortDate(updated)}</time>
            </dd>
          </div>
        ) : null}
        <div>
          <dt>{WRITING_ARTICLE_READING}</dt>
          <dd>{writingReadingTime(readingMinutes)}</dd>
        </div>
        {tags.length > 0 ? (
          <div>
            <dt>{WRITING_ARTICLE_TOPICS}</dt>
            <dd>
              <ul className={styles.tags}>
                {tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            </dd>
          </div>
        ) : null}
      </dl>
    </div>
    <div className={styles.titleCell}>
      <h1 id={titleId} className={styles.title} style={titleFitStyle(title, "reader")}>
        {title}
      </h1>
      <p className={styles.lede}>{excerpt}</p>
    </div>
  </header>
);
