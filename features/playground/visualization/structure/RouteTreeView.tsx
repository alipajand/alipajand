import type { ReactNode, Ref } from "react";

import { TREE_COPY, TREE_EXPERIMENT, TREE_LAYOUT_LABELS } from "data/visualizationLab/structure";
import {
  type PlacedNode,
  placeTree,
  type TreeDatum,
  type TreeLayout,
} from "features/playground/visualization/model/hierarchy";
import { curvePath, elbowPath } from "features/playground/visualization/model/paths";
import styles from "features/playground/visualization/Visualization.module.css";
import { ChartFigure, ChartTable, Plot } from "features/playground/visualization/viz/figure";

const ID = TREE_EXPERIMENT.id;
const MARGIN = { top: 16, right: 16, bottom: 16, left: 16 };
const SPACING = { row: 24, column: 130, indent: 26 };

export interface TreeMark extends PlacedNode {
  opacity: number;
}

const descendants = (node: TreeDatum): TreeDatum[] =>
  (node.children ?? []).flatMap((child) => [child, ...descendants(child)]);

export const allPaths = (tree: TreeDatum) => [tree, ...descendants(tree)];

/** Branches below the top level start closed, so the first view is the site's sections. */
export const initialCollapsed = (tree: TreeDatum): Set<string> =>
  new Set(
    descendants(tree)
      .filter((node) => node.children?.length && node.path.includes("/"))
      .map((node) => node.path)
  );

export const urlOf = (path: string) => `/${path}`;

export const placeRoutes = (tree: TreeDatum, collapsed: ReadonlySet<string>, layout: TreeLayout) =>
  placeTree(tree, collapsed, layout, SPACING);

export const treeMarks = (nodes: readonly PlacedNode[]): TreeMark[] =>
  nodes.map((node) => ({ ...node, opacity: 1 }));

export const routeText = (tree: TreeDatum, node: PlacedNode): string => {
  const datum = allPaths(tree).find((entry) => entry.path === node.key);
  return TREE_COPY.item(
    node.key === "" ? TREE_COPY.root : urlOf(node.key),
    node.key === "" ? undefined : datum?.label,
    datum ? descendants(datum).length : 0
  );
};

export const routeSummary = (tree: TreeDatum): string => {
  const all = descendants(tree);
  return TREE_COPY.summary(
    all.length + 1,
    tree.children?.length ?? 0,
    Math.max(0, ...all.map((node) => node.path.split("/").length))
  );
};

const label = (node: PlacedNode) => (node.key === "" ? TREE_COPY.root : node.name);

interface RouteTreeViewProps {
  tree: TreeDatum;
  layout: TreeLayout;
  marks: readonly TreeMark[];
  width: number;
  selected?: string | null;
  onNode?: (node: PlacedNode) => void;
  controls?: ReactNode;
  explorer?: ReactNode;
  tableActions?: ReactNode;
  plotRef?: Ref<HTMLDivElement>;
}

export const RouteTreeView = ({
  tree,
  layout,
  marks,
  width,
  selected = null,
  onNode,
  controls,
  explorer,
  tableActions,
  plotRef,
}: RouteTreeViewProps) => {
  const byKey = new Map(marks.map((mark) => [mark.key, mark]));
  const height = Math.max(120, ...marks.map((mark) => mark.y)) + MARGIN.top + MARGIN.bottom + 8;
  const all = allPaths(tree);

  return (
    <div className={styles.stack}>
      {controls}
      <ChartFigure
        id={ID}
        title={`${TREE_EXPERIMENT.title}: ${TREE_LAYOUT_LABELS[layout].toLowerCase()}`}
        summary={routeSummary(tree)}
        meta={TREE_COPY.meta}
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={TREE_COPY.tableCaption}
            columns={TREE_COPY.headers.map((header, index) => ({ header, numeric: index === 1 }))}
            rows={all.map((node) => [
              node.path === "" ? "/" : urlOf(node.path),
              node.path === "" ? 0 : node.path.split("/").length,
            ])}
          />
        }
        tableActions={tableActions}
      >
        <div className={styles.split}>
          <div ref={plotRef} className={styles.alternative}>
            <Plot id={ID} width={width} height={height}>
              <g transform={`translate(${MARGIN.left},${MARGIN.top + 4})`}>
                {marks.map((mark) => {
                  const parent = mark.parent === null ? undefined : byKey.get(mark.parent);
                  if (!parent) return null;
                  return (
                    <path
                      key={`link-${mark.key}`}
                      className={styles.strokeMuted}
                      opacity={mark.opacity}
                      d={
                        layout === "indented"
                          ? elbowPath(parent.x, parent.y, mark.x, mark.y)
                          : curvePath(parent.x, parent.y, mark.x, mark.y)
                      }
                    />
                  );
                })}
                {marks.map((mark) => (
                  <g
                    key={mark.key}
                    opacity={mark.opacity}
                    onClick={onNode ? () => onNode(mark) : undefined}
                    style={onNode && mark.hasChildren ? { cursor: "pointer" } : undefined}
                  >
                    <circle
                      className={`${mark.hasChildren && !mark.expanded ? styles.mark : styles.markHollow} ${mark.key === selected ? styles.selected : ""}`}
                      cx={mark.x}
                      cy={mark.y}
                      r={mark.key === selected ? 6 : 4.5}
                    />
                    <text className={styles.graphLabel} x={mark.x + 9} y={mark.y} dy="0.32em">
                      {label(mark)}
                      {mark.hidden ? ` (+${mark.hidden})` : ""}
                    </text>
                  </g>
                ))}
              </g>
            </Plot>
          </div>
          {explorer}
        </div>
      </ChartFigure>
    </div>
  );
};
