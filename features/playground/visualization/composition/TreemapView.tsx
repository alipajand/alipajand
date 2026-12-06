import type { ReactNode, Ref } from "react";

import {
  TILING_LABELS,
  TREEMAP_COPY,
  TREEMAP_EXPERIMENT,
  type TreemapDepth,
} from "data/visualizationLab/composition";
import { formatNumber, formatPercent } from "data/visualizationLab/lab";
import {
  ancestry,
  findNode,
  type Tiling,
  totalCount,
  totalValue,
  type TreeDatum,
  type TreemapCell,
} from "features/playground/visualization/model/hierarchy";
import styles from "features/playground/visualization/Visualization.module.css";
import { ChartFigure, ChartTable, Plot } from "features/playground/visualization/viz/figure";

export const TREEMAP_HEIGHT = 420;
const ID = TREEMAP_EXPERIMENT.id;
const CHAR = 6.7;

export interface TreemapSettings {
  focus: string;
  depth: TreemapDepth;
  tiling: Tiling;
}

export const TREEMAP_DEFAULTS: TreemapSettings = { focus: "", depth: "2", tiling: "squarify" };

export interface TreemapMark extends TreemapCell {
  opacity: number;
}

const leaves = (node: TreeDatum): TreeDatum[] =>
  node.children?.length ? node.children.flatMap(leaves) : [node];

export const focusName = (path: string) =>
  [TREEMAP_COPY.root, ...path.split("/").filter(Boolean)].join(" / ");

export const treemapSummary = (tree: TreeDatum, focus: string): string => {
  const node = findNode(tree, focus) ?? tree;
  const total = totalValue(node);
  const largest = [...(node.children ?? [])]
    .map((child) => ({ name: child.name, share: total ? totalValue(child) / total : 0 }))
    .sort((a, b) => b.share - a.share)
    .slice(0, 3);
  return TREEMAP_COPY.summary(focusName(focus), total, totalCount(node), largest);
};

export const treemapRows = (tree: TreeDatum, focus: string) => {
  const node = findNode(tree, focus) ?? tree;
  const total = totalValue(node);
  return leaves(node)
    .map((leaf) => ({
      path: leaf.path,
      lines: leaf.value ?? 0,
      share: total ? (leaf.value ?? 0) / total : 0,
      files: leaf.count ?? 0,
    }))
    .sort((a, b) => b.lines - a.lines);
};

export const itemText = (tree: TreeDatum, key: string, focus: string): string => {
  const node = findNode(tree, key) ?? tree;
  const name = key === "" ? TREEMAP_COPY.root : node.name;
  const lines = totalValue(node);
  if (key === focus) return TREEMAP_COPY.rootItem(name, lines, totalCount(node));
  const parent = findNode(tree, ancestry(key).at(-2) ?? "") ?? tree;
  const parentLines = totalValue(parent);
  return TREEMAP_COPY.item(name, lines, parentLines ? lines / parentLines : 1, totalCount(node));
};

const fit = (text: string, width: number) => {
  const room = Math.floor((width - 8) / CHAR);
  if (room < 3) return "";
  return text.length <= room ? text : `${text.slice(0, room - 1)}…`;
};

interface TreemapViewProps {
  tree: TreeDatum;
  settings: TreemapSettings;
  cells: readonly TreemapMark[];
  width: number;
  aspect: number | null;
  selected?: string | null;
  onCell?: (cell: TreemapCell) => void;
  controls?: ReactNode;
  explorer?: ReactNode;
  tableActions?: ReactNode;
  plotRef?: Ref<HTMLDivElement>;
}

export const TreemapView = ({
  tree,
  settings,
  cells,
  width,
  aspect,
  selected = null,
  onCell,
  controls,
  explorer,
  tableActions,
  plotRef,
}: TreemapViewProps) => {
  const depth = Number(settings.depth);
  const rows = treemapRows(tree, settings.focus);
  const highlighted =
    selected === null
      ? null
      : (ancestry(selected)
          .reverse()
          .find((path) => cells.some((cell) => cell.key === path)) ?? null);

  return (
    <div className={styles.stack}>
      {controls}
      <ChartFigure
        id={ID}
        title={`${TREEMAP_EXPERIMENT.title}: ${focusName(settings.focus)}`}
        summary={treemapSummary(tree, settings.focus)}
        meta={TREEMAP_COPY.meta}
        table={
          <ChartTable
            id={`${ID}-table`}
            caption={TREEMAP_COPY.tableCaption(focusName(settings.focus))}
            columns={TREEMAP_COPY.headers.map((header, index) => ({ header, numeric: index > 0 }))}
            rows={rows.map((row) => [
              row.path,
              formatNumber(row.lines),
              formatPercent(row.share, 1),
              formatNumber(row.files),
            ])}
          />
        }
        tableActions={tableActions}
      >
        <p className={styles.status}>
          {TILING_LABELS[settings.tiling]}. {TREEMAP_COPY.aspect(aspect)}
        </p>
        <div className={styles.split}>
          <div ref={plotRef} className={styles.alternative}>
            <Plot id={ID} width={width} height={TREEMAP_HEIGHT}>
              {cells.map((cell) => {
                const w = cell.x1 - cell.x0;
                const h = cell.y1 - cell.y0;
                if (w <= 0 || h <= 0) return null;
                const group = cell.folder && cell.depth < depth;
                const name = fit(cell.name, w);
                const lines = fit(formatNumber(cell.value), w);
                return (
                  <g
                    key={cell.key}
                    opacity={cell.opacity}
                    onClick={onCell ? () => onCell(cell) : undefined}
                    style={onCell ? { cursor: cell.folder ? "zoom-in" : "pointer" } : undefined}
                  >
                    <rect
                      className={`${group ? styles.groupFrame : styles.cell} ${cell.key === highlighted ? styles.selected : ""}`}
                      x={cell.x0}
                      y={cell.y0}
                      width={w}
                      height={h}
                    />
                    {group ? (
                      h > 14 && name ? (
                        <text className={styles.cellLabel} x={cell.x0 + 4} y={cell.y0 + 13}>
                          {name}
                        </text>
                      ) : null
                    ) : h > 16 && name ? (
                      <text className={styles.cellLabel} x={cell.x0 + 4} y={cell.y0 + 14}>
                        {name}
                        {h > 30 && lines ? (
                          <tspan x={cell.x0 + 4} dy={14}>
                            {lines}
                          </tspan>
                        ) : null}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </Plot>
          </div>
          {explorer}
        </div>
      </ChartFigure>
    </div>
  );
};
