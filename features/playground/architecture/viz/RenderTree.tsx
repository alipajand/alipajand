import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import styles from "features/playground/architecture/viz/Viz.module.css";

export interface RenderTreeNode {
  id: string;
  label: string;
  /** A short note beside the name, such as what the component reads. */
  note?: string;
  /** Total so far, when counted. */
  count?: number;
  /** What the last change did to this component. */
  change?: "rendered" | "skipped" | "mounted" | "unmounted";
  /** Renders caused by the last change. */
  delta?: number;
  children?: readonly RenderTreeNode[];
}

export interface RenderTreeProps {
  label: string;
  nodes: readonly RenderTreeNode[];
  describeChange: (node: RenderTreeNode) => string;
  countLabel?: (count: number) => string;
}

/** A component tree as nested lists, marking what the last change rendered. */
export const RenderTree = ({ label, nodes, describeChange, countLabel }: RenderTreeProps) => {
  const renderNodes = (list: readonly RenderTreeNode[]) =>
    list.map((node) => (
      <li key={node.id}>
        <span className={styles.treeNode} data-change={node.change}>
          <span className={styles.treeName}>{node.label}</span>
          {node.note ? <span className={styles.treeNote}>{node.note}</span> : null}
          {node.change ? <span className={styles.treeChange}>{describeChange(node)}</span> : null}
          {node.count !== undefined && countLabel ? (
            <span className={styles.treeCount}>
              <VisuallyHidden>, </VisuallyHidden>
              {countLabel(node.count)}
            </span>
          ) : null}
        </span>
        {node.children?.length ? <ul>{renderNodes(node.children)}</ul> : null}
      </li>
    ));
  return (
    <ul className={styles.tree} aria-label={label}>
      {renderNodes(nodes)}
    </ul>
  );
};
