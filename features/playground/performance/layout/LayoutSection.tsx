import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { LAYOUT_SECTION, MODEL_SOURCE } from "data/performanceLab/lab";
import {
  ANIMATION_BOX_COUNTS,
  ANIMATION_EXPERIMENT,
  THRASH_COUNTS,
  THRASH_EXPERIMENT,
} from "data/performanceLab/layout";
import { LAB_NO_SCRIPT } from "data/playground";
import {
  AnimationStage,
  ForcedLayoutTable,
  OperationOrder,
  ThrashBars,
} from "features/playground/performance/layout/LayoutView";
import styles from "features/playground/performance/Performance.module.css";
import { PerformanceIsland } from "features/playground/performance/PerformanceIsland";

export const LayoutSection = () => (
  <LabSection id={LAYOUT_SECTION.id} title={LAYOUT_SECTION.title} lede={LAYOUT_SECTION.lede}>
    <Experiment
      id={ANIMATION_EXPERIMENT.id}
      title={ANIMATION_EXPERIMENT.title}
      evidence="measured"
      evidenceSource={ANIMATION_EXPERIMENT.evidenceSource}
      summary={ANIMATION_EXPERIMENT.summary}
      notes={ANIMATION_EXPERIMENT.notes}
    >
      <PerformanceIsland island="animation">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <div className={styles.stage}>
          <AnimationStage boxes={ANIMATION_BOX_COUNTS[1]} />
        </div>
      </PerformanceIsland>
    </Experiment>
    <Experiment
      id={THRASH_EXPERIMENT.id}
      title={THRASH_EXPERIMENT.title}
      evidence="measured"
      evidenceSource={THRASH_EXPERIMENT.evidenceSource}
      summary={THRASH_EXPERIMENT.summary}
      notes={THRASH_EXPERIMENT.notes}
    >
      <div className={styles.stack}>
        <PerformanceIsland island="thrash">
          <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
          <ThrashBars count={THRASH_COUNTS[1]} contained={false} />
        </PerformanceIsland>
        <div className={styles.modelBlock}>
          <EvidenceBadge kind="simulated" source={MODEL_SOURCE} />
          <OperationOrder />
          <ForcedLayoutTable />
        </div>
      </div>
    </Experiment>
  </LabSection>
);
