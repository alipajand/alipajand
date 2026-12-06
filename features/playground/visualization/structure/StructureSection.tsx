import { LabSection } from "components/lab/LabLayout";
import { BUILD_SOURCE, STRUCTURE_SECTION } from "data/visualizationLab/lab";
import {
  GRAPH_EXPERIMENT,
  GRAPH_GROUPS,
  SANKEY_EXPERIMENT,
  TREE_EXPERIMENT,
} from "data/visualizationLab/structure";
import { OPEN_SOURCE_KIND_LABELS, OPEN_SOURCE_STATUS_LABELS } from "data/openSourcePage";
import { expandGraph, settledLayout } from "features/playground/visualization/model/graph";
import { sankeyFrame } from "features/playground/visualization/model/sankey";
import { labGraph } from "features/playground/visualization/source/labGraph";
import { routeTree } from "features/playground/visualization/source/routes";
import { forceOptions, GraphView } from "features/playground/visualization/structure/GraphView";
import {
  initialCollapsed,
  placeRoutes,
  RouteTreeView,
  treeMarks,
} from "features/playground/visualization/structure/RouteTreeView";
import {
  type SankeyData,
  sankeyFor,
  SankeyView,
} from "features/playground/visualization/structure/SankeyView";
import { DEFAULT_WIDTH } from "features/playground/visualization/viz/constants";
import { ExperimentFrame } from "features/playground/visualization/viz/ExperimentFrame";
import { CONTRIBUTION_SNAPSHOT, formatSnapshotTime, repositoryLabel } from "utils/contributions";

const sankeyData = (): SankeyData => ({
  items: CONTRIBUTION_SNAPSHOT.contributions.map((contribution) => ({
    repository: repositoryLabel(contribution.repository),
    kind: OPEN_SOURCE_KIND_LABELS[contribution.kind],
    status: OPEN_SOURCE_STATUS_LABELS[contribution.status],
  })),
  fetched: formatSnapshotTime(CONTRIBUTION_SNAPSHOT.fetchedAt),
});

export const StructureSection = () => {
  const contributions = sankeyData();
  const { graph: compact, checks } = labGraph();
  const graph = expandGraph(compact);
  const groups = GRAPH_GROUPS.filter((group) => compact.groups.includes(group));
  const tree = routeTree();
  const placed = placeRoutes(tree, initialCollapsed(tree), "tidy");
  return (
    <LabSection
      id={STRUCTURE_SECTION.id}
      title={STRUCTURE_SECTION.title}
      lede={STRUCTURE_SECTION.lede}
    >
      <ExperimentFrame
        copy={SANKEY_EXPERIMENT}
        evidence="reported"
        evidenceSource={`the contribution snapshot of ${contributions.fetched}`}
        island="sankey"
        props={{ data: contributions }}
      >
        <SankeyView
          data={contributions}
          mode="kind"
          frame={sankeyFrame(sankeyFor(contributions.items, "kind", DEFAULT_WIDTH))}
          width={DEFAULT_WIDTH}
        />
      </ExperimentFrame>
      <ExperimentFrame
        copy={GRAPH_EXPERIMENT}
        evidence="measured"
        evidenceSource={BUILD_SOURCE}
        island="graph"
        props={{ graph: compact, checks }}
      >
        <GraphView
          graph={graph}
          groups={groups}
          positions={settledLayout(graph, forceOptions(DEFAULT_WIDTH, groups))}
          width={DEFAULT_WIDTH}
          checks={checks}
        />
      </ExperimentFrame>
      <ExperimentFrame
        copy={TREE_EXPERIMENT}
        evidence="measured"
        evidenceSource={BUILD_SOURCE}
        island="routeTree"
        props={{ tree }}
      >
        <RouteTreeView
          tree={tree}
          layout="tidy"
          marks={treeMarks(placed.nodes)}
          width={DEFAULT_WIDTH}
        />
      </ExperimentFrame>
    </LabSection>
  );
};
