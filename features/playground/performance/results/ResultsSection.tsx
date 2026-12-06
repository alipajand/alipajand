import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { RESULTS_SECTION } from "data/performanceLab/lab";
import { RESULTS_COPY, RESULTS_EXPERIMENT } from "data/performanceLab/results";
import styles from "features/playground/performance/Performance.module.css";
import { PerformanceIsland } from "features/playground/performance/PerformanceIsland";

export const ResultsSection = () => (
  <LabSection id={RESULTS_SECTION.id} title={RESULTS_SECTION.title} lede={RESULTS_SECTION.lede}>
    <Experiment
      id={RESULTS_EXPERIMENT.id}
      title={RESULTS_EXPERIMENT.title}
      evidence="measured"
      evidenceSource={RESULTS_EXPERIMENT.evidenceSource}
      summary={RESULTS_EXPERIMENT.summary}
      notes={RESULTS_EXPERIMENT.notes}
    >
      <PerformanceIsland island="results">
        <LabNoScript>{RESULTS_COPY.noJs}</LabNoScript>
        <p className={styles.placeholder}>{RESULTS_COPY.empty}</p>
      </PerformanceIsland>
    </Experiment>
  </LabSection>
);
