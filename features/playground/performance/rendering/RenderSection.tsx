import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { MODEL_SOURCE, REACT_SECTION } from "data/performanceLab/lab";
import { RENDER_EXPERIMENT } from "data/performanceLab/rendering";
import { LAB_NO_SCRIPT } from "data/playground";
import styles from "features/playground/performance/Performance.module.css";
import { PerformanceIsland } from "features/playground/performance/PerformanceIsland";
import { PredictionTable, StaticBoard } from "features/playground/performance/rendering/RenderView";

export const RenderSection = () => (
  <LabSection id={REACT_SECTION.id} title={REACT_SECTION.title} lede={REACT_SECTION.lede}>
    <Experiment
      id={RENDER_EXPERIMENT.id}
      title={RENDER_EXPERIMENT.title}
      evidence="measured"
      evidenceSource={RENDER_EXPERIMENT.evidenceSource}
      summary={RENDER_EXPERIMENT.summary}
      notes={RENDER_EXPERIMENT.notes}
    >
      <div className={styles.stack}>
        <PerformanceIsland island="renders">
          <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
          <StaticBoard />
        </PerformanceIsland>
        <div className={styles.modelBlock}>
          <EvidenceBadge kind="simulated" source={MODEL_SOURCE} />
          <PredictionTable />
        </div>
      </div>
    </Experiment>
  </LabSection>
);
