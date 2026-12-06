"use client";

import { useMemo, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { announce } from "components/lab/announcer";
import { TILING_LABELS, TREEMAP_COPY, TREEMAP_DEPTHS } from "data/visualizationLab/composition";
import {
  focusName,
  itemText,
  TREEMAP_DEFAULTS,
  TREEMAP_HEIGHT,
  type TreemapMark,
  treemapRows,
  type TreemapSettings,
  treemapSummary,
  TreemapView,
} from "features/playground/visualization/composition/TreemapView";
import {
  ancestry,
  findNode,
  placeTree,
  TILINGS,
  type TreeDatum,
  treemapLayout,
} from "features/playground/visualization/model/hierarchy";
import { interpolateMarks } from "features/playground/visualization/model/transition";
import styles from "features/playground/visualization/Visualization.module.css";
import { useChartWidth, useTransition } from "features/playground/visualization/viz/hooks";
import { CsvActions } from "features/playground/visualization/viz/interactive";
import { TreeExplorer } from "features/playground/visualization/viz/TreeExplorer";

const folders = (node: TreeDatum): string[] =>
  node.children?.length ? [node.path, ...node.children.flatMap(folders)] : [];

const interpolateCells = (from: readonly TreemapMark[], to: readonly TreemapMark[]) =>
  interpolateMarks(from, to, {
    enter: (cell) => ({ ...cell, opacity: 0 }),
    exit: (cell) => ({ ...cell, opacity: 0 }),
  });

const TreemapLab = ({ tree }: { tree: TreeDatum }) => {
  const plotRef = useRef<HTMLDivElement>(null);
  const width = useChartWidth(plotRef);
  const [settings, setSettings] = useState<TreemapSettings>(TREEMAP_DEFAULTS);
  const subtree = findNode(tree, settings.focus) ?? tree;
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(
    () => new Set(folders(tree).filter((path) => path !== ""))
  );
  const [active, setActive] = useState(settings.focus);

  const layout = useMemo(
    () =>
      treemapLayout(
        tree,
        settings.focus,
        Number(settings.depth),
        settings.tiling,
        width,
        TREEMAP_HEIGHT
      ),
    [tree, settings, width]
  );
  const target = useMemo(
    () => layout.cells.map((cell): TreemapMark => ({ ...cell, opacity: 1 })),
    [layout]
  );
  const cells = useTransition(target, interpolateCells);
  const nodes = useMemo(
    () => placeTree(subtree, collapsed, "indented", { row: 1, column: 1, indent: 1 }).nodes,
    [subtree, collapsed]
  );

  const zoom = (focus: string) => {
    const node = findNode(tree, focus);
    if (!node?.children?.length) return;
    setSettings({ ...settings, focus });
    setActive(focus);
    setCollapsed((current) => {
      const next = new Set(current);
      next.delete(focus);
      return next;
    });
    announce(TREEMAP_COPY.announce(focusName(focus), treemapSummary(tree, focus)));
  };
  const parent = ancestry(settings.focus).at(-2);

  return (
    <TreemapView
      tree={tree}
      settings={settings}
      cells={cells}
      width={width}
      aspect={layout.aspect}
      selected={active}
      plotRef={plotRef}
      onCell={(cell) => (cell.folder ? zoom(cell.key) : setActive(cell.key))}
      controls={
        <>
          <div className={styles.controlRow}>
            <SegmentedControl
              legend={TREEMAP_COPY.depth}
              name="treemap-depth"
              value={settings.depth}
              options={TREEMAP_DEPTHS.map((value) => ({
                value,
                label: TREEMAP_COPY.depthLabels[value],
              }))}
              onChange={(depth) => setSettings({ ...settings, depth })}
            />
            <SegmentedControl
              legend={TREEMAP_COPY.tiling}
              name="treemap-tiling"
              value={settings.tiling}
              options={TILINGS.map((value) => ({ value, label: TILING_LABELS[value] }))}
              onChange={(tiling) => {
                setSettings({ ...settings, tiling });
                const next = treemapLayout(
                  tree,
                  settings.focus,
                  Number(settings.depth),
                  tiling,
                  width,
                  TREEMAP_HEIGHT
                );
                announce(`${TILING_LABELS[tiling]}. ${TREEMAP_COPY.aspect(next.aspect)}`);
              }}
            />
          </div>
          <div className={styles.buttonRow}>
            <p className={styles.status}>
              {TREEMAP_COPY.focus}: {focusName(settings.focus)}
            </p>
            <Button
              size="sm"
              disabled={parent === undefined}
              onClick={() => parent !== undefined && zoom(parent)}
            >
              {TREEMAP_COPY.up}
            </Button>
          </div>
        </>
      }
      explorer={
        <TreeExplorer
          label={TREEMAP_COPY.tree}
          nodes={nodes}
          active={nodes.some((node) => node.key === active) ? active : settings.focus}
          onActive={setActive}
          onExpand={(keys) =>
            setCollapsed((current) => {
              const next = new Set(current);
              keys.forEach((key) => next.delete(key));
              return next;
            })
          }
          onCollapse={(key) => setCollapsed((current) => new Set(current).add(key))}
          onActivate={(node) => {
            if (node.hasChildren && node.key !== settings.focus) zoom(node.key);
            else setActive(node.key);
          }}
          render={(node) => itemText(tree, node.key, settings.focus)}
        />
      }
      tableActions={
        <CsvActions
          header={TREEMAP_COPY.csvHeader}
          rows={treemapRows(tree, settings.focus).map((row) => [
            row.path,
            row.lines,
            Math.round(row.share * 10_000) / 10_000,
            row.files,
          ])}
          filename={TREEMAP_COPY.fileName}
        />
      }
    />
  );
};

export default TreemapLab;
