import { Badge } from "components/hairline/Badge/Badge";
import styles from "features/open-source/OpenSourceContributions.module.css";
import type { ContributionStatus } from "utils/contributionSnapshot";

interface ContributionStatusBadgeProps {
  status: ContributionStatus;
  label: string;
}

/**
 * GitHub's status of a pull request or issue. The word is always shown, and each status has its
 * own mark shape (filled, hollow, struck), so the state never depends on colour.
 */
export const ContributionStatusBadge = ({ status, label }: ContributionStatusBadgeProps) => (
  <Badge
    variant={status === "merged" ? "solid" : "outline"}
    className={styles.status}
    data-status={status}
  >
    <span className={styles.statusMark} data-status={status} aria-hidden="true" />
    {label}
  </Badge>
);
