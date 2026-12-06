"use client";

import { type KeyboardEvent, useEffect, useRef } from "react";

import { treeKey } from "features/playground/visualization/model/hierarchy";
import styles from "features/playground/visualization/Visualization.module.css";

export interface ExplorerNode {
  key: string;
  depth: number;
  parent: string | null;
  hasChildren: boolean;
  expanded: boolean;
}

interface TreeExplorerProps<N extends ExplorerNode> {
  label: string;
  /** The visible nodes in pre-order: what is open, top to bottom. */
  nodes: readonly N[];
  active: string;
  onActive: (key: string) => void;
  onExpand: (keys: readonly string[]) => void;
  onCollapse: (key: string) => void;
  /** Enter on an item, such as zooming a chart into it. Without it Enter toggles a folder. */
  onActivate?: (node: N) => void;
  render: (node: N) => string;
}

/**
 * A WAI-ARIA tree view over a hierarchy drawn elsewhere. Only the active item is in the tab
 * order; arrows move, open and close, Home and End jump, and * opens every sibling. The items
 * are a flat list with levels, set sizes and positions, so the drawing's order and the tree's
 * order are the same list.
 */
export const TreeExplorer = <N extends ExplorerNode>({
  label,
  nodes,
  active,
  onActive,
  onExpand,
  onCollapse,
  onActivate,
  render,
}: TreeExplorerProps<N>) => {
  const items = useRef(new Map<string, HTMLLIElement>());
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    items.current.get(active)?.focus();
  }, [active, nodes]);

  const siblings = (node: N) => nodes.filter((other) => other.parent === node.parent);

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const node = nodes.find((entry) => entry.key === active);
    if (!node) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (onActivate) onActivate(node);
      else if (node.hasChildren && node.expanded) onCollapse(node.key);
      else if (node.hasChildren) onExpand([node.key]);
      return;
    }
    const result = treeKey(event.key, active, nodes);
    if (!result) return;
    event.preventDefault();
    if (result.focus !== undefined && result.focus !== active) {
      moved.current = true;
      onActive(result.focus);
    }
    if (result.expand !== undefined) onExpand([result.expand]);
    if (result.collapse !== undefined) onCollapse(result.collapse);
    if (result.expandSiblings?.length) onExpand(result.expandSiblings);
  };

  return (
    <ul role="tree" aria-label={label} className={styles.tree} onKeyDown={onKeyDown}>
      {nodes.map((node) => {
        const group = siblings(node);
        return (
          <li
            key={node.key}
            ref={(element) => {
              if (element) items.current.set(node.key, element);
              else items.current.delete(node.key);
            }}
            role="treeitem"
            aria-level={node.depth + 1}
            aria-setsize={group.length}
            aria-posinset={group.indexOf(node) + 1}
            aria-expanded={node.hasChildren ? node.expanded : undefined}
            aria-selected={node.key === active}
            tabIndex={node.key === active ? 0 : -1}
            className={styles.treeItem}
            style={{ paddingInlineStart: `${node.depth * 1.1 + 0.4}rem` }}
            onClick={() => {
              onActive(node.key);
              if (node.hasChildren) {
                if (node.expanded) onCollapse(node.key);
                else onExpand([node.key]);
              }
            }}
          >
            <span className={styles.treeToggle} aria-hidden="true">
              {node.hasChildren ? (node.expanded ? "−" : "+") : ""}
            </span>
            {render(node)}
          </li>
        );
      })}
    </ul>
  );
};
