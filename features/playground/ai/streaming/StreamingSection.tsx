import { LinkButton } from "components/hairline/Button/Button";
import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { SCRIPTED_SOURCE, STREAMING_SECTION } from "data/aiLab/lab";
import { STREAM_EXPERIMENT, STRUCTURED_EXPERIMENT } from "data/aiLab/streaming";
import { LAB_NO_SCRIPT } from "data/playground";
import { AiIsland } from "features/playground/ai/AiIsland";
import styles from "features/playground/ai/Ai.module.css";
import { finishedStream, StreamView } from "features/playground/ai/streaming/StreamView";
import {
  finishedStructured,
  StructuredView,
} from "features/playground/ai/streaming/StructuredView";

export const StreamingSection = () => (
  <LabSection
    id={STREAMING_SECTION.id}
    title={STREAMING_SECTION.title}
    lede={STREAMING_SECTION.lede}
  >
    <Experiment
      id={STREAM_EXPERIMENT.id}
      title={STREAM_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={SCRIPTED_SOURCE}
      summary={STREAM_EXPERIMENT.summary}
      notes={STREAM_EXPERIMENT.notes}
    >
      <AiIsland island="stream">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <StreamView snapshot={finishedStream()} reduced={false} />
      </AiIsland>
    </Experiment>
    <Experiment
      id={STRUCTURED_EXPERIMENT.id}
      title={STRUCTURED_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={SCRIPTED_SOURCE}
      summary={STRUCTURED_EXPERIMENT.summary}
      notes={STRUCTURED_EXPERIMENT.notes}
    >
      <AiIsland island="structured">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <StructuredView message={finishedStructured("valid")} />
      </AiIsland>
    </Experiment>
    <div className={styles.tight}>
      <p className={styles.text}>{STREAMING_SECTION.payloadNote}</p>
      <div>
        <LinkButton href={STREAMING_SECTION.payloadLink.href} size="sm">
          {STREAMING_SECTION.payloadLink.label}
        </LinkButton>
      </div>
    </div>
  </LabSection>
);
