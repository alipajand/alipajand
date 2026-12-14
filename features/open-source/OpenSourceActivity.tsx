import type { CSSProperties } from "react";

import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { SectionHead } from "components/hairline/SectionHead/SectionHead";
import {
  OPEN_SOURCE_ACTIVITY_EVIDENCE_SOURCE,
  OPEN_SOURCE_ACTIVITY_HEADING,
  OPEN_SOURCE_ACTIVITY_ID,
  OPEN_SOURCE_ACTIVITY_LEDE,
  OPEN_SOURCE_ACTIVITY_SERIES_LABELS,
  OPEN_SOURCE_ACTIVITY_TABLE_HEADERS,
  OPEN_SOURCE_ACTIVITY_TABLE_REGION_LABEL,
  OPEN_SOURCE_ACTIVITY_TABLE_SUMMARY,
  openSourceActivityCaption,
  openSourceActivityRowLabel,
} from "data/openSourcePage";
import styles from "features/open-source/OpenSourceActivity.module.css";
import { CONTRIBUTION_STATUSES, type SnapshotContribution } from "utils/contributionSnapshot";
import { formatContributionDate, formatMonth, monthlyActivity } from "utils/contributions";

interface OpenSourceActivityProps {
  contributions: readonly SnapshotContribution[];
  fetchedAt: string;
}

/**
 * Pull requests and issues opened per month, stacked by current status. Built only from the
 * committed snapshot: every bar is a count of real entries in the timeline. Each row states its
 * numbers in text, and the same numbers are in a table.
 */
export const OpenSourceActivity = ({ contributions, fetchedAt }: OpenSourceActivityProps) => {
  const months = monthlyActivity(contributions);
  if (months.length === 0) return null;
  const titleId = `${OPEN_SOURCE_ACTIVITY_ID}-title`;
  const captionId = `${OPEN_SOURCE_ACTIVITY_ID}-caption`;
  const activeMonths = months.filter((month) => month.total > 0);
  const max = Math.max(...activeMonths.map((month) => month.total));
  const caption = openSourceActivityCaption(
    months[0].label,
    months[months.length - 1].label,
    formatContributionDate(fetchedAt)
  );

  return (
    <section id={OPEN_SOURCE_ACTIVITY_ID} aria-labelledby={titleId} className={styles.section}>
      <SectionHead
        title={OPEN_SOURCE_ACTIVITY_HEADING}
        titleId={titleId}
        lede={OPEN_SOURCE_ACTIVITY_LEDE}
      />
      <figure className={styles.figure} aria-labelledby={captionId}>
        <figcaption className={styles.caption}>
          <EvidenceBadge kind="measured" source={OPEN_SOURCE_ACTIVITY_EVIDENCE_SOURCE} />
          <span id={captionId}>{caption}</span>
        </figcaption>
        <ul className={styles.legend} aria-hidden="true">
          {CONTRIBUTION_STATUSES.map((status) => (
            <li key={status}>
              <i className={styles.swatch} data-series={status} />
              {OPEN_SOURCE_ACTIVITY_SERIES_LABELS[status]}
            </li>
          ))}
        </ul>
        <ol className={styles.rows}>
          {activeMonths.map((month) => (
            <li key={month.month} className={styles.row}>
              <span className={styles.month} aria-hidden="true">
                {formatMonth(month.month, "short")}
              </span>
              <span
                className={styles.bar}
                style={{ "--share": month.total / max } as CSSProperties}
                aria-hidden="true"
              >
                {CONTRIBUTION_STATUSES.filter((status) => month[status] > 0).map((status) => (
                  <i
                    key={status}
                    className={styles.segment}
                    data-series={status}
                    style={{ flexGrow: month[status] }}
                  />
                ))}
              </span>
              <span className={styles.total}>
                <span className={styles.srOnly}>
                  {openSourceActivityRowLabel(month.label, month)}
                </span>
                <span aria-hidden="true">
                  <b>{month.total}</b>
                  {CONTRIBUTION_STATUSES.filter((status) => month[status] > 0)
                    .map(
                      (status) =>
                        ` · ${month[status]} ${OPEN_SOURCE_ACTIVITY_SERIES_LABELS[status].toLowerCase()}`
                    )
                    .join("")}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </figure>
      <Disclosure summary={OPEN_SOURCE_ACTIVITY_TABLE_SUMMARY} className={styles.tableDisclosure}>
        {/* On narrow screens the table scrolls sideways, so keyboard users can focus it. */}
        <div
          className={styles.tableScroll}
          role="region"
          tabIndex={0}
          aria-label={OPEN_SOURCE_ACTIVITY_TABLE_REGION_LABEL}
        >
          <table className={styles.table}>
            <caption className={styles.srOnly}>{caption}</caption>
            <thead>
              <tr>
                {Object.values(OPEN_SOURCE_ACTIVITY_TABLE_HEADERS).map((header) => (
                  <th key={header} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((month) => (
                <tr key={month.month}>
                  <th scope="row">{month.label}</th>
                  <td>{month.merged}</td>
                  <td>{month.open}</td>
                  <td>{month.closed}</td>
                  <td>{month.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Disclosure>
    </section>
  );
};
