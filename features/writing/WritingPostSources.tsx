import styles from "features/writing/WritingPostEndMatter.module.css";
import { WRITING_SOURCES_HEADING } from "data/writing";
import type { PostSource } from "utils/posts";

const hostOf = (url: string): string => new URL(url).host.replace(/^www\./, "");

export const WritingPostSources = ({ sources }: { sources: readonly PostSource[] }) =>
  sources.length === 0 ? null : (
    <section className={styles.section} aria-labelledby="sources-title">
      <div className={styles.head}>
        <h2 id="sources-title" className={styles.title}>
          {WRITING_SOURCES_HEADING}
        </h2>
      </div>
      <ol className={`${styles.list} ${styles.sources}`}>
        {sources.map((source, index) => (
          <li key={index}>
            <div>
              <a className={styles.link} href={source.url}>
                {source.title}
              </a>
              <span className={styles.host}>{hostOf(source.url)}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
