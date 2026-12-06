import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { LIST_SECTION, MODEL_SOURCE } from "data/performanceLab/lab";
import { LIST_EXPERIMENT } from "data/performanceLab/lists";
import { LAB_NO_SCRIPT } from "data/playground";
import { ListModelTable, ListPreview } from "features/playground/performance/lists/ListView";
import styles from "features/playground/performance/Performance.module.css";
import { PerformanceIsland } from "features/playground/performance/PerformanceIsland";

export const ListSection = () => (
  <LabSection id={LIST_SECTION.id} title={LIST_SECTION.title} lede={LIST_SECTION.lede}>
    <Experiment
      id={LIST_EXPERIMENT.id}
      title={LIST_EXPERIMENT.title}
      evidence="measured"
      evidenceSource={LIST_EXPERIMENT.evidenceSource}
      summary={LIST_EXPERIMENT.summary}
      notes={LIST_EXPERIMENT.notes}
    >
      <div className={styles.stack}>
        <PerformanceIsland island="lists">
          <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
          <ListPreview />
        </PerformanceIsland>
        <div className={styles.modelBlock}>
          <EvidenceBadge kind="simulated" source={MODEL_SOURCE} />
          <ListModelTable />
        </div>
      </div>
    </Experiment>
  </LabSection>
);
