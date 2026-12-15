import { openSourceFreshnessLabel } from "data/openSourcePage";
import styles from "features/open-source/OpenSourceContributions.module.css";
import { formatSnapshotTime } from "utils/contributions";

interface OpenSourceFreshnessProps {
  fetchedAt: string;
}

export const OpenSourceFreshness = ({ fetchedAt }: OpenSourceFreshnessProps) => (
  <p className={styles.freshness}>
    <time dateTime={fetchedAt}>{openSourceFreshnessLabel(formatSnapshotTime(fetchedAt))}</time>
  </p>
);
