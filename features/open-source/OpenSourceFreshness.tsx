import { openSourceFreshnessLabel } from "data/openSourcePage";
import styles from "features/open-source/OpenSourceContributions.module.css";
import { formatSnapshotTime } from "utils/contributions";

interface OpenSourceFreshnessProps {
  fetchedAt: string;
}

/** When GitHub was last read: every status on the page is as of this moment. */
export const OpenSourceFreshness = ({ fetchedAt }: OpenSourceFreshnessProps) => (
  <p className={styles.freshness}>
    <time dateTime={fetchedAt}>{openSourceFreshnessLabel(formatSnapshotTime(fetchedAt))}</time>
  </p>
);
