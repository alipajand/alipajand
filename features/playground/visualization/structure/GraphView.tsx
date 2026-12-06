import type { ReactNode, Ref } from "react";

import {
  GRAPH_COPY,
  GRAPH_EXPERIMENT,
  GRAPH_GROUP_LABELS,
  GRAPH_GROUP_SHORT,
  GRAPH_GROUPS,
  type GraphGroup,
} from "data/visualizationLab/structure";
import {
  type Graph,
  type GraphNode,
  type LayerCheck,
  neighbours,
  type Positions,
} from "features/playground/visualization/model/graph";
import styles from "features/playground/visualization/Visualization.module.css";
import {
  ChartFigure,
  ChartTable,
  Marker,
  Plot,
  seriesClass,
} from "features/playground/visualization/viz/figure";
import { chartSeriesStyle } from "utils/theme/palette";

export const GRAPH_HEIGHT = 540;
export const GRAPH_TOP = 28;
export const NODE_RADIUS = 5;
const ID = GRAPH_EXPERIMENT.id;

export const groupIndex = (group: string) => GRAPH_GROUPS.indexOf(group as GraphGroup);

export const forceOptions = (width: number, groups: readonly string[]) => ({
  width,
  height: GRAPH_HEIGHT - GRAPH_TOP,
  groups,
  radius: NODE_RADIUS + 1,
});

export const shortName = (id: string) => {
  const name = id.split("/").at(-1) ?? id;
  return name.replace(/\.(tsx?|css)$/, "");
};

export const moduleText = (graph: Graph, node: GraphNode): string => {
  const links = neighbours(graph, node.id);
  return GRAPH_COPY.option(
    node.id,
    GRAPH_GROUP_LABELS[node.group as GraphGroup],
    links.imports.length,
    links.importedBy.length
  );
};

export const graphSummary = (graph: Graph, groups: number): string => {
  const counts = new Map<string, number>();
  for (const edge of graph.edges) counts.set(edge.target, (counts.get(edge.target) ?? 0) + 1);
  const [hub, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  return GRAPH_COPY.summary(graph.nodes.length, graph.edges.length, groups, {
    label: hub,
    count,
  });
};

export const orderedModules = (graph: Graph) =>
  [...graph.nodes].sort(
    (a, b) => groupIndex(a.group) - groupIndex(b.group) || a.id.localeCompare(b.id)
  );

interface GraphViewProps {
  graph: Graph;
  groups: readonly GraphGroup[];
  positions: Positions;
  width: number;
  checks: readonly LayerCheck[];
  selected?: string | null;
  controls?: ReactNode;
  explorer?: ReactNode;
  tableActions?: ReactNode;
  plotRef?: Ref<HTMLDivElement>;
}

export const GraphView = ({
  graph,
  groups,
  positions,
  width,
  checks,
  selected = null,
  controls,
  explorer,
  tableActions,
  plotRef,
}: GraphViewProps) => {
  const links = selected ? neighbours(graph, selected) : null;
  const related = new Set(links ? [selected!, ...links.imports, ...links.importedBy] : []);
  const at = (id: string) => positions[id] ?? { x: width / 2, y: GRAPH_HEIGHT / 2 };

  return (
    <div className={styles.stack}>
      {controls}
      <ChartFigure
        id={ID}
        title={GRAPH_EXPERIMENT.title}
        summary={graphSummary(graph, groups.length)}
        meta={GRAPH_COPY.meta}
        legend={
          <ul className={styles.legend} aria-label={GRAPH_COPY.layers}>
            {groups.map((group) => (
              <li key={group}>
                <svg
                  className={styles.swatch}
                  viewBox="0 0 28 14"
                  aria-hidden="true"
                  focusable="false"
                >
                  <g className={seriesClass(groupIndex(group))}>
                    <Marker
                      shape={chartSeriesStyle(groupIndex(group)).marker}
                      x={14}
                      y={7}
                      size={4}
                      className={styles.seriesMarker}
                    />
                  </g>
                </svg>
                {GRAPH_GROUP_LABELS[group]}
              </li>
            ))}
          </ul>
        }
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={GRAPH_COPY.tableCaption}
            columns={GRAPH_COPY.headers.map((header) => ({ header }))}
            rows={orderedModules(graph).map((node) => [
              node.id,
              GRAPH_GROUP_LABELS[node.group as GraphGroup],
              neighbours(graph, node.id).imports.join(", ") || "",
            ])}
          />
        }
        tableActions={tableActions}
      >
        <div className={styles.split}>
          <div ref={plotRef} className={styles.alternative}>
            <Plot id={ID} width={width} height={GRAPH_HEIGHT}>
              <g className={styles.axis} aria-hidden="true">
                {/* Below about 60px a column cannot hold its name; the legend still names each layer. */}
                {(width / Math.max(1, groups.length) < 60 ? [] : groups).map((group, index) => (
                  <text
                    key={group}
                    className={styles.axisLabel}
                    x={((index + 0.5) / groups.length) * width}
                    y={14}
                    textAnchor="middle"
                  >
                    {GRAPH_GROUP_SHORT[group]}
                  </text>
                ))}
              </g>
              <g transform={`translate(0,${GRAPH_TOP})`}>
                {graph.edges.map((edge) => {
                  const source = at(edge.source);
                  const target = at(edge.target);
                  const active =
                    selected !== null && (edge.source === selected || edge.target === selected);
                  return (
                    <line
                      key={`${edge.source}>${edge.target}`}
                      className={
                        active
                          ? styles.stroke
                          : `${styles.strokeMuted} ${selected ? styles.dimmed : styles.faint}`
                      }
                      x1={source.x}
                      y1={source.y}
                      x2={target.x}
                      y2={target.y}
                    />
                  );
                })}
                {graph.nodes.map((node) => {
                  const point = at(node.id);
                  const index = groupIndex(node.group);
                  return (
                    <g
                      key={node.id}
                      className={`${seriesClass(index)} ${selected && !related.has(node.id) ? styles.dimmed : ""}`}
                    >
                      <Marker
                        shape={chartSeriesStyle(index).marker}
                        x={point.x}
                        y={point.y}
                        size={node.id === selected ? NODE_RADIUS + 2 : NODE_RADIUS}
                        className={
                          node.group === "d3" || node.group === "shared" || node.group === "copy"
                            ? styles.seriesOutline
                            : styles.seriesMarker
                        }
                      />
                      {related.has(node.id) ? (
                        <text
                          className={styles.graphLabel}
                          x={point.x + (point.x > width - 120 ? -9 : 9)}
                          y={point.y}
                          dy="0.32em"
                          textAnchor={point.x > width - 120 ? "end" : "start"}
                        >
                          {shortName(node.id)}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </g>
            </Plot>
          </div>
          {explorer}
        </div>
        <section className={styles.reference} aria-labelledby={`${ID}-checks`}>
          <h4 id={`${ID}-checks`} className={styles.evidenceTitle}>
            {GRAPH_COPY.checks}
          </h4>
          <ul className={styles.list}>
            {checks.map((check) => (
              <li key={check.rule}>
                {GRAPH_COPY.rules[check.rule]}:{" "}
                {check.offenders.length
                  ? `${GRAPH_COPY.fail} ${check.offenders.join(", ")}`
                  : GRAPH_COPY.pass}
              </li>
            ))}
          </ul>
        </section>
      </ChartFigure>
    </div>
  );
};
