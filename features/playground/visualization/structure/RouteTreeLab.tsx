"use client";

import { useMemo, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { announce } from "components/lab/announcer";
import { TREE_COPY, TREE_LAYOUT_LABELS } from "data/visualizationLab/structure";
import {
  TREE_LAYOUTS,
  type TreeDatum,
  type TreeLayout,
} from "features/playground/visualization/model/hierarchy";
import { interpolateMarks } from "features/playground/visualization/model/transition";
import {
  allPaths,
  initialCollapsed,
  placeRoutes,
  routeText,
  RouteTreeView,
  type TreeMark,
  treeMarks,
  urlOf,
} from "features/playground/visualization/structure/RouteTreeView";
import styles from "features/playground/visualization/Visualization.module.css";
import { useChartWidth, useTransition } from "features/playground/visualization/viz/hooks";
import { CsvActions } from "features/playground/visualization/viz/interactive";
import { TreeExplorer } from "features/playground/visualization/viz/TreeExplorer";

/** New nodes grow out of their parent; removed nodes fold back into it. */
const interpolateTree = (from: readonly TreeMark[], to: readonly TreeMark[]) => {
  const before = new Map(from.map((mark) => [mark.key, mark]));
  const after = new Map(to.map((mark) => [mark.key, mark]));
  const anchor = (mark: TreeMark, list: Map<string, TreeMark>) => {
    let key = mark.parent;
    while (key !== null) {
      const found = list.get(key);
      if (found) return found;
      key = key.includes("/") ? key.slice(0, key.lastIndexOf("/")) : key === "" ? null : "";
    }
    return mark;
  };
  return interpolateMarks(from, to, {
    enter: (mark) => {
      const origin = anchor(mark, before);
      return { ...mark, x: origin.x, y: origin.y, opacity: 0 };
    },
    exit: (mark) => {
      const target = anchor(mark, after);
      return { ...mark, x: target.x, y: target.y, opacity: 0 };
    },
  });
};

const RouteTreeLab = ({ tree }: { tree: TreeDatum }) => {
  const plotRef = useRef<HTMLDivElement>(null);
  const width = useChartWidth(plotRef);
  const [layout, setLayout] = useState<TreeLayout>("tidy");
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => initialCollapsed(tree));
  const [active, setActive] = useState("");
  const placed = useMemo(() => placeRoutes(tree, collapsed, layout), [tree, collapsed, layout]);
  const marks = useTransition(
    useMemo(() => treeMarks(placed.nodes), [placed]),
    interpolateTree
  );
  const folders = allPaths(tree)
    .filter((node) => node.children?.length)
    .map((node) => node.path);

  const expand = (keys: readonly string[]) =>
    setCollapsed((current) => {
      const next = new Set(current);
      keys.forEach((key) => next.delete(key));
      return next;
    });
  const collapse = (key: string) => setCollapsed((current) => new Set(current).add(key));

  return (
    <RouteTreeView
      tree={tree}
      layout={layout}
      marks={marks}
      width={width}
      selected={active}
      plotRef={plotRef}
      onNode={(node) => {
        setActive(node.key);
        if (node.hasChildren && node.expanded) collapse(node.key);
        else if (node.hasChildren) expand([node.key]);
      }}
      controls={
        <div className={styles.controlRow}>
          <SegmentedControl
            legend={TREE_COPY.layout}
            name="route-tree-layout"
            value={layout}
            options={TREE_LAYOUTS.map((value) => ({ value, label: TREE_LAYOUT_LABELS[value] }))}
            onChange={(next) => {
              setLayout(next);
              announce(TREE_LAYOUT_LABELS[next]);
            }}
          />
          <div className={styles.buttonRow}>
            <Button size="sm" onClick={() => setCollapsed(new Set())}>
              {TREE_COPY.expandAll}
            </Button>
            <Button
              size="sm"
              variant="quiet"
              onClick={() => {
                setCollapsed(new Set(folders.filter((key) => key !== "")));
                setActive("");
              }}
            >
              {TREE_COPY.collapseAll}
            </Button>
          </div>
        </div>
      }
      explorer={
        <TreeExplorer
          label={TREE_COPY.tree}
          nodes={placed.nodes}
          active={placed.nodes.some((node) => node.key === active) ? active : ""}
          onActive={setActive}
          onExpand={expand}
          onCollapse={collapse}
          render={(node) => routeText(tree, node)}
        />
      }
      tableActions={
        <CsvActions
          header={TREE_COPY.csvHeader}
          rows={allPaths(tree).map((node) => [
            node.path === "" ? "/" : urlOf(node.path),
            node.path === "" ? 0 : node.path.split("/").length,
          ])}
          filename={TREE_COPY.fileName}
        />
      }
    />
  );
};

export default RouteTreeLab;
