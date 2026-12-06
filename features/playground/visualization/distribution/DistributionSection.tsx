import { LabSection } from "components/lab/LabLayout";
import {
  HEATMAP_EXPERIMENT,
  HEATMAP_SEED,
  HISTOGRAM_EXPERIMENT,
  SCATTER_COUNT,
  SCATTER_EXPERIMENT,
  SCATTER_NOISE_VALUES,
  SCATTER_SEED,
} from "data/visualizationLab/distribution";
import { DISTRIBUTION_SECTION, SIMULATED_SOURCE } from "data/visualizationLab/lab";
import {
  HEATMAP_DEFAULTS,
  heatmapModel,
  HeatmapView,
} from "features/playground/visualization/distribution/HeatmapView";
import {
  HISTOGRAM_DEFAULTS,
  HistogramView,
} from "features/playground/visualization/distribution/HistogramView";
import {
  SCATTER_DEFAULTS,
  ScatterView,
} from "features/playground/visualization/distribution/ScatterView";
import {
  binCount,
  createLatencies,
  createScatter,
  histogram,
  histogramFrame,
  scatterFrame,
  summarize,
} from "features/playground/visualization/model/distribution";
import { createHourlyErrors } from "features/playground/visualization/model/heatmap";
import { DEFAULT_WIDTH } from "features/playground/visualization/viz/constants";
import { ExperimentFrame } from "features/playground/visualization/viz/ExperimentFrame";

export const DistributionSection = () => {
  const latencies = createLatencies(HISTOGRAM_DEFAULTS.seed, Number(HISTOGRAM_DEFAULTS.size));
  const { bins, excluded } = histogram(
    latencies,
    binCount(latencies, HISTOGRAM_DEFAULTS.rule, HISTOGRAM_DEFAULTS.fixed),
    HISTOGRAM_DEFAULTS.scale
  );
  const points = createScatter(
    SCATTER_SEED,
    SCATTER_COUNT,
    SCATTER_NOISE_VALUES[SCATTER_DEFAULTS.noise],
    SCATTER_DEFAULTS.outliers
  );
  return (
    <LabSection
      id={DISTRIBUTION_SECTION.id}
      title={DISTRIBUTION_SECTION.title}
      lede={DISTRIBUTION_SECTION.lede}
    >
      <ExperimentFrame
        copy={HISTOGRAM_EXPERIMENT}
        evidence="simulated"
        evidenceSource={SIMULATED_SOURCE}
        island="histogram"
      >
        <HistogramView
          bins={bins}
          excluded={excluded}
          summary={summarize(latencies)}
          settings={HISTOGRAM_DEFAULTS}
          frame={histogramFrame(bins)}
          width={DEFAULT_WIDTH}
        />
      </ExperimentFrame>
      <ExperimentFrame
        copy={SCATTER_EXPERIMENT}
        evidence="simulated"
        evidenceSource={SIMULATED_SOURCE}
        island="scatter"
      >
        <ScatterView
          points={points}
          settings={SCATTER_DEFAULTS}
          frame={scatterFrame(points, SCATTER_DEFAULTS.fit)}
          width={DEFAULT_WIDTH}
        />
      </ExperimentFrame>
      <ExperimentFrame
        copy={HEATMAP_EXPERIMENT}
        evidence="simulated"
        evidenceSource={SIMULATED_SOURCE}
        island="heatmap"
      >
        <HeatmapView
          model={heatmapModel(createHourlyErrors(HEATMAP_SEED), HEATMAP_DEFAULTS)}
          settings={HEATMAP_DEFAULTS}
        />
      </ExperimentFrame>
    </LabSection>
  );
};
