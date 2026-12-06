import Link from "next/link";

import { LabSection } from "components/lab/LabLayout";
import {
  PROVENANCE_ITEMS,
  PROVENANCE_SECTION,
  PROVENANCE_STREAMING,
  PROVENANCE_WRITING,
} from "data/aiLab/lab";
import styles from "features/playground/ai/Ai.module.css";
import { CONTRIBUTION_SNAPSHOT, formatSnapshotTime, statusLabel } from "utils/contributions";

const isExternal = (href: string) => href.startsWith("https://");

const ItemLink = ({ href, label }: { href: string; label: string }) =>
  isExternal(href) ? <a href={href}>{label}</a> : <Link href={href}>{label}</Link>;

export interface WritingLink {
  slug: string;
  title: string;
}

/** Writing is passed in by the route, which knows which posts are published at build time. */
export const ProvenanceSection = ({ writing }: { writing: readonly WritingLink[] }) => {
  const contribution = CONTRIBUTION_SNAPSHOT.contributions.find(
    (entry) =>
      entry.repository === PROVENANCE_STREAMING.repository &&
      entry.number === PROVENANCE_STREAMING.number
  );
  return (
    <LabSection
      id={PROVENANCE_SECTION.id}
      title={PROVENANCE_SECTION.title}
      lede={PROVENANCE_SECTION.lede}
    >
      <ul className={styles.provenance}>
        {PROVENANCE_ITEMS.map((item) => (
          <li key={item.title}>
            <h3 className={styles.provenanceTitle}>{item.title}</h3>
            <p className={styles.text}>{item.body}</p>
            <p className={styles.text}>
              <ItemLink href={item.link.href} label={item.link.label} />
            </p>
          </li>
        ))}
        <li>
          <h3 className={styles.provenanceTitle}>{PROVENANCE_STREAMING.title}</h3>
          <p className={styles.text}>{PROVENANCE_STREAMING.body}</p>
          {contribution ? (
            <p className={styles.mute}>
              {PROVENANCE_STREAMING.status(
                statusLabel(contribution),
                formatSnapshotTime(CONTRIBUTION_SNAPSHOT.fetchedAt)
              )}
            </p>
          ) : null}
          <ul className={styles.links}>
            {PROVENANCE_STREAMING.links.map((link) => (
              <li key={link.href}>
                <ItemLink href={link.href} label={link.label} />
              </li>
            ))}
          </ul>
        </li>
        {writing.length ? (
          <li>
            <h3 className={styles.provenanceTitle}>{PROVENANCE_WRITING.title}</h3>
            <ul className={styles.links}>
              {writing.map((post) => (
                <li key={post.slug}>
                  <Link href={`/writing/${post.slug}`}>{post.title}</Link>
                </li>
              ))}
            </ul>
          </li>
        ) : null}
      </ul>
    </LabSection>
  );
};
