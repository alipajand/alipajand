import type { ReactNode, Ref } from "react";

import {
  SANKEY_COPY,
  SANKEY_EXPERIMENT,
  type SankeyView as SankeyMode,
} from "data/visualizationLab/structure";
import { ribbonPath } from "features/playground/visualization/model/paths";
import {
  type FlowItem,
  itemFlows,
  nodeFlows,
  type SankeyFrame,
  type SankeyLayout,
  sankeyLayout,
} from "features/playground/visualization/model/sankey";
import styles from "features/playground/visualization/Visualization.module.css";
import {
  ChartFigure,
  ChartTable,
  type Margin,
  Plot,
} from "features/playground/visualization/viz/figure";

export const SANKEY_HEIGHT = 320;
export const SANKEY_MARGIN: Margin = { top: 24, right: 120, bottom: 10, left: 120 };
const ID = SANKEY_EXPERIMENT.id;

export interface SankeyData {
  items: FlowItem[];
  /** When the snapshot was taken, already formatted. */
  fetched: string;
}

export const nodeLabel = (id: string) => id.slice(id.indexOf(":") + 1);
export const nodeColumn = (id: string) =>
  id.slice(0, id.indexOf(":")) as keyof typeof SANKEY_COPY.columns;

export const sankeyFor = (
  items: readonly FlowItem[],
  mode: SankeyMode,
  width: number
): SankeyLayout => {
  const { nodes, flows } = itemFlows(items, mode === "direct");
  return sankeyLayout(nodes, flows, {
    width: width - SANKEY_MARGIN.left - SANKEY_MARGIN.right,
    height: SANKEY_HEIGHT - SANKEY_MARGIN.top - SANKEY_MARGIN.bottom,
    nodeWidth: 14,
    padding: 12,
  });
};

export const nodeText = (layout: SankeyLayout, id: string): string => {
  const node = layout.nodes.find((entry) => entry.id === id);
  if (!node) return "";
  const { incoming, outgoing } = nodeFlows(layout, id);
  return SANKEY_COPY.node(
    `${nodeLabel(id)} (${SANKEY_COPY.columns[nodeColumn(id)].toLowerCase()})`,
    node.value,
    incoming.map((link) => `${nodeLabel(link.source)} ${link.value}`),
    outgoing.map((link) => `${nodeLabel(link.target)} ${link.value}`)
  );
};

export const sankeySummary = (items: readonly FlowItem[]): string => {
  const byRepository = new Map<string, number>();
  for (const item of items)
    byRepository.set(item.repository, (byRepository.get(item.repository) ?? 0) + 1);
  const [label, value] = [...byRepository.entries()].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
  return SANKEY_COPY.summary(
    items.length,
    byRepository.size,
    items.filter((item) => item.status === "Merged").length,
    items.filter((item) => item.status === "Open").length,
    { label, value }
  );
};

export const sankeyRows = (items: readonly FlowItem[]) => {
  const counts = new Map<string, { item: FlowItem; count: number }>();
  for (const item of items) {
    const key = `${item.repository}|${item.kind}|${item.status}`;
    const entry = counts.get(key) ?? { item, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  }
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.item.repository.localeCompare(b.item.repository))
    .map(({ item, count }) => [item.repository, item.kind, item.status, count] as const);
};

interface SankeyViewProps {
  data: SankeyData;
  mode: SankeyMode;
  frame: SankeyFrame;
  width: number;
  selected?: string | null;
  controls?: ReactNode;
  explorer?: ReactNode;
  tableActions?: ReactNode;
  plotRef?: Ref<HTMLDivElement>;
}

export const SankeyView = ({
  data,
  mode,
  frame,
  width,
  selected = null,
  controls,
  explorer,
  tableActions,
  plotRef,
}: SankeyViewProps) => {
  const margin = SANKEY_MARGIN;
  const plotWidth = width - margin.left - margin.right;
  const columns =
    mode === "direct"
      ? (["repository", "status"] as const)
      : (["repository", "kind", "status"] as const);
  const step = columns.length > 1 ? (plotWidth - 14) / (columns.length - 1) : 0;
  const touches = (key: string) => selected !== null && key.split(">").includes(selected);

  return (
    <div className={styles.stack}>
      {controls}
      <ChartFigure
        id={ID}
        title={SANKEY_EXPERIMENT.title}
        summary={sankeySummary(data.items)}
        meta={SANKEY_COPY.meta(data.fetched)}
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={SANKEY_COPY.tableCaption}
            columns={SANKEY_COPY.headers.map((header, index) => ({ header, numeric: index === 3 }))}
            rows={sankeyRows(data.items)}
          />
        }
        tableActions={tableActions}
      >
        <div className={styles.split}>
          <div ref={plotRef} className={styles.alternative}>
            <Plot id={ID} width={width} height={SANKEY_HEIGHT}>
              <g transform={`translate(${margin.left},${margin.top})`}>
                <g className={styles.axis} aria-hidden="true">
                  {columns.map((column, index) => (
                    <text
                      key={column}
                      x={index * step + 7}
                      y={-10}
                      textAnchor={
                        index === 0 ? "start" : index === columns.length - 1 ? "end" : "middle"
                      }
                      className={styles.axisLabel}
                    >
                      {SANKEY_COPY.columns[column]}
                    </text>
                  ))}
                </g>
                {frame.links.map((link) => (
                  <path
                    key={link.key}
                    className={`${styles.ribbon} ${selected === null || touches(link.key) ? "" : styles.dimmed} ${touches(link.key) ? styles.ribbonActive : ""}`}
                    opacity={link.opacity}
                    d={ribbonPath(
                      link.x0,
                      link.x1,
                      link.sourceY,
                      link.targetY,
                      Math.max(1, link.width)
                    )}
                  />
                ))}
                {frame.nodes.map((node) => {
                  const first = node.x0 < 1;
                  return (
                    <g key={node.key} opacity={node.opacity}>
                      <rect
                        className={`${styles.mark} ${node.id === selected ? styles.selected : ""}`}
                        x={node.x0}
                        y={node.y0}
                        width={node.x1 - node.x0}
                        height={Math.max(1, node.y1 - node.y0)}
                      />
                      <text
                        className={styles.graphLabel}
                        x={first ? node.x0 - 6 : node.x1 + 6}
                        y={(node.y0 + node.y1) / 2}
                        dy="0.32em"
                        textAnchor={first ? "end" : "start"}
                      >
                        {nodeLabel(node.id)} {node.value}
                      </text>
                    </g>
                  );
                })}
              </g>
            </Plot>
          </div>
          {explorer}
        </div>
      </ChartFigure>
    </div>
  );
};
