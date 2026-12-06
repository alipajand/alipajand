import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { STREAMING_SECTION } from "data/performanceLab/lab";
import {
  STREAMING_CONTEXT,
  STREAMING_EXPERIMENT,
  STREAMING_INPUTS,
} from "data/performanceLab/streaming";
import { LAB_NO_SCRIPT } from "data/playground";
import styles from "features/playground/performance/Performance.module.css";
import { PerformanceIsland } from "features/playground/performance/PerformanceIsland";
import {
  StreamingInputsList,
  StreamingView,
} from "features/playground/performance/streaming/StreamingView";
import { CONTRIBUTION_SNAPSHOT, formatSnapshotTime, statusLabel } from "utils/contributions";

const DEFAULT_INPUTS = {
  chunks: STREAMING_INPUTS.chunks.initial,
  bytesPerChunk: STREAMING_INPUTS.bytesPerChunk.initial,
};

/** The status comes from the committed contributions snapshot, never from copy. */
const pullRequestStatus = () => {
  const pullRequest = CONTRIBUTION_SNAPSHOT.contributions.find(
    (contribution) =>
      contribution.repository === STREAMING_CONTEXT.repository &&
      contribution.number === STREAMING_CONTEXT.number
  );
  return pullRequest
    ? STREAMING_CONTEXT.status(
        statusLabel(pullRequest),
        formatSnapshotTime(CONTRIBUTION_SNAPSHOT.fetchedAt)
      )
    : null;
};

export const StreamingSection = () => {
  const status = pullRequestStatus();
  return (
    <LabSection
      id={STREAMING_SECTION.id}
      title={STREAMING_SECTION.title}
      lede={STREAMING_SECTION.lede}
    >
      <Experiment
        id={STREAMING_EXPERIMENT.id}
        title={STREAMING_EXPERIMENT.title}
        evidence="simulated"
        evidenceSource={STREAMING_EXPERIMENT.evidenceSource}
        summary={STREAMING_EXPERIMENT.summary}
        notes={STREAMING_EXPERIMENT.notes}
      >
        <PerformanceIsland island="streaming">
          <div className={styles.stack}>
            <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
            <StreamingInputsList inputs={DEFAULT_INPUTS} />
            <StreamingView inputs={DEFAULT_INPUTS} log={false} />
          </div>
        </PerformanceIsland>
      </Experiment>
      <div className={styles.context}>
        <h3 className={styles.modelTitle}>{STREAMING_CONTEXT.title}</h3>
        <p>{STREAMING_CONTEXT.body}</p>
        {status ? <p className={styles.note}>{status}</p> : null}
        <ul className={styles.linkList}>
          <li>
            <a href={STREAMING_CONTEXT.issue.href}>{STREAMING_CONTEXT.issue.label}</a>
          </li>
          <li>
            <a href={STREAMING_CONTEXT.pullRequest.href}>{STREAMING_CONTEXT.pullRequest.label}</a>
          </li>
        </ul>
      </div>
    </LabSection>
  );
};
