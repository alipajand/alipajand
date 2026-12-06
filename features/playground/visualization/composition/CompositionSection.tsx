import { LabSection } from "components/lab/LabLayout";
import {
  STACK_EXPERIMENT,
  TREEMAP_EXPERIMENT,
  WATERFALL_EXPERIMENT,
} from "data/visualizationLab/composition";
import { BUILD_SOURCE, COMPOSITION_SECTION, SIMULATED_SOURCE } from "data/visualizationLab/lab";
import { CASH_FLOW_DATA } from "data/visualizationLab/time";
import {
  expenseRows,
  STACK_DEFAULTS,
  StackView,
} from "features/playground/visualization/composition/StackView";
import {
  TREEMAP_DEFAULTS,
  TREEMAP_HEIGHT,
  TreemapView,
} from "features/playground/visualization/composition/TreemapView";
import {
  latestQuarter,
  quarterSteps,
  WaterfallView,
} from "features/playground/visualization/composition/WaterfallView";
import {
  createCashFlow,
  EXPENSE_CATEGORIES,
  waterfallFrame,
} from "features/playground/visualization/model/cashFlow";
import { treemapLayout } from "features/playground/visualization/model/hierarchy";
import { stackFrame } from "features/playground/visualization/model/stack";
import { sourceTree } from "features/playground/visualization/source/sourceTree";
import { DEFAULT_WIDTH } from "features/playground/visualization/viz/constants";
import { ExperimentFrame } from "features/playground/visualization/viz/ExperimentFrame";

export const CompositionSection = () => {
  const months = createCashFlow(CASH_FLOW_DATA.seed, CASH_FLOW_DATA.first, CASH_FLOW_DATA.months);
  const quarter = latestQuarter(months);
  const steps = quarterSteps(months, quarter);
  const tree = sourceTree();
  const layout = treemapLayout(
    tree,
    TREEMAP_DEFAULTS.focus,
    Number(TREEMAP_DEFAULTS.depth),
    TREEMAP_DEFAULTS.tiling,
    DEFAULT_WIDTH,
    TREEMAP_HEIGHT
  );
  return (
    <LabSection
      id={COMPOSITION_SECTION.id}
      title={COMPOSITION_SECTION.title}
      lede={COMPOSITION_SECTION.lede}
    >
      <ExperimentFrame
        copy={STACK_EXPERIMENT}
        evidence="simulated"
        evidenceSource={SIMULATED_SOURCE}
        island="stacked"
      >
        <StackView
          months={months}
          settings={STACK_DEFAULTS}
          frame={stackFrame(
            expenseRows(months),
            EXPENSE_CATEGORIES,
            STACK_DEFAULTS.visible,
            STACK_DEFAULTS.offset,
            STACK_DEFAULTS.order
          )}
          width={DEFAULT_WIDTH}
        />
      </ExperimentFrame>
      <ExperimentFrame
        copy={WATERFALL_EXPERIMENT}
        evidence="simulated"
        evidenceSource={SIMULATED_SOURCE}
        island="waterfall"
      >
        <WaterfallView
          steps={steps}
          quarter={quarter.key}
          frame={waterfallFrame(steps)}
          width={DEFAULT_WIDTH}
        />
      </ExperimentFrame>
      <ExperimentFrame
        copy={TREEMAP_EXPERIMENT}
        evidence="measured"
        evidenceSource={BUILD_SOURCE}
        island="treemap"
        props={{ tree }}
      >
        <TreemapView
          tree={tree}
          settings={TREEMAP_DEFAULTS}
          cells={layout.cells.map((cell) => ({ ...cell, opacity: 1 }))}
          width={DEFAULT_WIDTH}
          aspect={layout.aspect}
        />
      </ExperimentFrame>
    </LabSection>
  );
};
