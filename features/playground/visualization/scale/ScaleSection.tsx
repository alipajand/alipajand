import { LabSection } from "components/lab/LabLayout";
import { SCALE_SECTION, SIMULATED_SOURCE } from "data/visualizationLab/lab";
import { CLOUD_EXPERIMENT, CLOUD_SEED, CLOUD_COPY } from "data/visualizationLab/scale";
import {
  clusterSummary,
  createPointCloud,
  densityGrid,
} from "features/playground/visualization/model/pointCloud";
import {
  CLOUD_DEFAULTS,
  CloudView,
  DensityGrid,
  GRID_COLUMNS,
  GRID_ROWS,
} from "features/playground/visualization/scale/CloudView";
import styles from "features/playground/visualization/Visualization.module.css";
import { DEFAULT_WIDTH } from "features/playground/visualization/viz/constants";
import { ExperimentFrame } from "features/playground/visualization/viz/ExperimentFrame";

export const ScaleSection = () => {
  const cloud = createPointCloud(CLOUD_SEED, Number(CLOUD_DEFAULTS.size));
  return (
    <LabSection id={SCALE_SECTION.id} title={SCALE_SECTION.title} lede={SCALE_SECTION.lede}>
      <ExperimentFrame
        copy={CLOUD_EXPERIMENT}
        evidence="simulated"
        evidenceSource={SIMULATED_SOURCE}
        island="cloud"
      >
        <CloudView total={cloud.size} clusters={clusterSummary(cloud)}>
          <p className={styles.mute}>{CLOUD_COPY.density}</p>
          <DensityGrid grid={densityGrid(cloud, GRID_COLUMNS, GRID_ROWS)} width={DEFAULT_WIDTH} />
        </CloudView>
      </ExperimentFrame>
    </LabSection>
  );
};
