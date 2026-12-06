import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { RESILIENCE_SECTION } from "data/architectureLab/lab";
import {
  CONFLICT_COPY,
  CONFLICT_EXPERIMENT,
  DELETION_EXPERIMENT,
  DELETION_ITEMS,
  DELETION_OPTIONS,
  OFFLINE_EXPERIMENT,
  OFFLINE_ITEMS,
  SUBMIT_DEFAULTS,
  SUBMIT_EXPERIMENT,
} from "data/architectureLab/resilience";
import { LAB_NO_SCRIPT } from "data/playground";
import styles from "features/playground/architecture/Architecture.module.css";
import { LabIsland } from "features/playground/architecture/LabIsland";
import { createDeletions } from "features/playground/architecture/model/deletion";
import { scriptedConflict } from "features/playground/architecture/resilience/conflict";
import { ConflictView } from "features/playground/architecture/resilience/ConflictView";
import { DeletionView } from "features/playground/architecture/resilience/DeletionView";
import { OfflineView } from "features/playground/architecture/resilience/OfflineView";
import { lostReplyOutbox } from "features/playground/architecture/resilience/outbox";
import { submitTraces } from "features/playground/architecture/resilience/submit";
import { SubmitView } from "features/playground/architecture/resilience/SubmitView";

const offlineDefault = () => {
  const outbox = lostReplyOutbox(true, OFFLINE_ITEMS[0]);
  outbox.advance(2000);
  return outbox.snapshot();
};

export const ResilienceSection = () => (
  <LabSection
    id={RESILIENCE_SECTION.id}
    title={RESILIENCE_SECTION.title}
    lede={RESILIENCE_SECTION.lede}
  >
    <Experiment
      id={DELETION_EXPERIMENT.id}
      title={DELETION_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={DELETION_EXPERIMENT.evidenceSource}
      summary={DELETION_EXPERIMENT.summary}
      notes={DELETION_EXPERIMENT.notes}
    >
      <LabIsland island="deletion">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <DeletionView snapshot={createDeletions(DELETION_ITEMS, DELETION_OPTIONS).snapshot()} />
      </LabIsland>
    </Experiment>
    <Experiment
      id={SUBMIT_EXPERIMENT.id}
      title={SUBMIT_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={SUBMIT_EXPERIMENT.evidenceSource}
      summary={SUBMIT_EXPERIMENT.summary}
      notes={SUBMIT_EXPERIMENT.notes}
    >
      <LabIsland island="submit">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <SubmitView traces={submitTraces(SUBMIT_DEFAULTS)} time={Number.POSITIVE_INFINITY} />
      </LabIsland>
    </Experiment>
    <Experiment
      id={CONFLICT_EXPERIMENT.id}
      title={CONFLICT_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={CONFLICT_EXPERIMENT.evidenceSource}
      summary={CONFLICT_EXPERIMENT.summary}
      notes={CONFLICT_EXPERIMENT.notes}
    >
      <LabIsland island="conflict">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <p className={styles.description}>{CONFLICT_COPY.scripted}</p>
        <ConflictView world={scriptedConflict("if-match")} />
      </LabIsland>
    </Experiment>
    <Experiment
      id={OFFLINE_EXPERIMENT.id}
      title={OFFLINE_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={OFFLINE_EXPERIMENT.evidenceSource}
      summary={OFFLINE_EXPERIMENT.summary}
      notes={OFFLINE_EXPERIMENT.notes}
    >
      <LabIsland island="offline">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <OfflineView snapshot={offlineDefault()} />
      </LabIsland>
    </Experiment>
  </LabSection>
);
