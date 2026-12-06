import {
  cluster,
  hierarchy,
  type HierarchyNode,
  type HierarchyRectangularNode,
  tree,
  treemap,
  treemapBinary,
  treemapSliceDice,
  treemapSquarify,
} from "d3-hierarchy";

export interface TreeDatum {
  name: string;
  /** Slash-joined names from the root, which identifies a node. The root's path is "". */
  path: string;
  label?: string;
  value?: number;
  /** How many items a leaf stands for, such as the files summed into a folder. */
  count?: number;
  children?: TreeDatum[];
}

export interface PathEntry {
  path: string;
  value?: number;
  count?: number;
  label?: string;
}

/**
 * Builds a tree from slash-separated paths. Folders are created on the way; a path that is
 * both a leaf and a folder (a page with pages under it) keeps its label and gets children.
 * Siblings are sorted by name so the tree is stable whatever order the entries come in.
 */
export const treeFromPaths = (entries: readonly PathEntry[], rootName: string): TreeDatum => {
  const root: TreeDatum = { name: rootName, path: "" };
  const index = new Map<string, TreeDatum>([["", root]]);
  for (const entry of entries) {
    const parts = entry.path.split("/").filter(Boolean);
    let parent = root;
    parts.forEach((name, depth) => {
      const path = parts.slice(0, depth + 1).join("/");
      let node = index.get(path);
      if (!node) {
        node = { name, path };
        index.set(path, node);
        (parent.children ??= []).push(node);
      }
      parent = node;
    });
    if (entry.label) parent.label = entry.label;
    if (entry.value !== undefined) parent.value = (parent.value ?? 0) + entry.value;
    if (entry.count !== undefined) parent.count = (parent.count ?? 0) + entry.count;
  }
  for (const node of index.values()) {
    node.children?.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  }
  return root;
};

export const findNode = (root: TreeDatum, path: string): TreeDatum | null => {
  if (root.path === path) return root;
  for (const child of root.children ?? []) {
    if (path === child.path || path.startsWith(`${child.path}/`)) return findNode(child, path);
  }
  return null;
};

/** Paths from the root down to `path`, for a breadcrumb. */
export const ancestry = (path: string): string[] => {
  const parts = path.split("/").filter(Boolean);
  return ["", ...parts.map((_, index) => parts.slice(0, index + 1).join("/"))];
};

export const totalValue = (node: TreeDatum): number =>
  node.children?.length
    ? node.children.reduce((sum, child) => sum + totalValue(child), 0)
    : (node.value ?? 0);

export const totalCount = (node: TreeDatum): number =>
  node.children?.length
    ? node.children.reduce((sum, child) => sum + totalCount(child), 0)
    : (node.count ?? 0);

export const TILINGS = ["squarify", "binary", "slice-dice"] as const;
export type Tiling = (typeof TILINGS)[number];

const TILES = { squarify: treemapSquarify, binary: treemapBinary, "slice-dice": treemapSliceDice };

export interface TreemapCell {
  key: string;
  name: string;
  /** Depth below the node in focus: 1 for its children. */
  depth: number;
  value: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** True when the cell has children deeper than the depth shown. */
  folder: boolean;
  parent: string | null;
}

export interface TreemapResult {
  cells: TreemapCell[];
  total: number;
  /** Mean of long side over short side for the cells drawn deepest; 1 is a square. */
  aspect: number | null;
}

/**
 * Lays out the subtree at `focus` with d3-hierarchy's treemap. Cells deeper than `depth` are
 * folded into their ancestor, groups keep a strip at the top for their label, and siblings are
 * ordered largest first, as squarified layouts need.
 */
export const treemapLayout = (
  root: TreeDatum,
  focus: string,
  depth: number,
  tiling: Tiling,
  width: number,
  height: number,
  headerHeight = 18
): TreemapResult => {
  const subtree = findNode(root, focus) ?? root;
  const node = hierarchy(subtree)
    .sum((datum) => (datum.children?.length ? 0 : (datum.value ?? 0)))
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0) || a.data.name.localeCompare(b.data.name));
  const laid = treemap<TreeDatum>()
    .tile(TILES[tiling])
    .size([width, height])
    .paddingInner(2)
    .paddingTop((cell) =>
      cell.depth > 0 && cell.depth < depth && cell.children ? headerHeight : 0
    )
    .round(true)(node);
  const cells = laid
    .descendants()
    .filter((cell) => cell.depth > 0 && cell.depth <= depth && (cell.value ?? 0) > 0)
    .map((cell: HierarchyRectangularNode<TreeDatum>): TreemapCell => ({
      key: cell.data.path,
      name: cell.data.name,
      depth: cell.depth,
      value: cell.value ?? 0,
      x0: cell.x0,
      y0: cell.y0,
      x1: cell.x1,
      y1: cell.y1,
      folder: Boolean(cell.children?.length),
      parent: cell.parent?.data.path ?? null,
    }));
  const deepest = cells.filter((cell) => cell.depth === depth || !cell.folder);
  const ratios = deepest
    .map((cell) => {
      const w = cell.x1 - cell.x0;
      const h = cell.y1 - cell.y0;
      return w > 0 && h > 0 ? Math.max(w / h, h / w) : null;
    })
    .filter((ratio): ratio is number => ratio !== null);
  return {
    cells,
    total: node.value ?? 0,
    aspect: ratios.length ? ratios.reduce((sum, ratio) => sum + ratio, 0) / ratios.length : null,
  };
};

export const TREE_LAYOUTS = ["tidy", "cluster", "indented"] as const;
export type TreeLayout = (typeof TREE_LAYOUTS)[number];

export interface PlacedNode {
  key: string;
  name: string;
  label: string;
  depth: number;
  x: number;
  y: number;
  parent: string | null;
  hasChildren: boolean;
  expanded: boolean;
  /** Descendants hidden while this node is collapsed. */
  hidden: number;
}

export interface PlacedTree {
  nodes: PlacedNode[];
  width: number;
  height: number;
}

export interface TreeSpacing {
  row: number;
  column: number;
  indent: number;
}

const prune = (node: TreeDatum, collapsed: ReadonlySet<string>): TreeDatum =>
  collapsed.has(node.path) || !node.children?.length
    ? { ...node, children: undefined }
    : { ...node, children: node.children.map((child) => prune(child, collapsed)) };

const countDescendants = (node: TreeDatum): number =>
  (node.children ?? []).reduce((sum, child) => sum + 1 + countDescendants(child), 0);

/**
 * Positions the visible part of a tree, in pre-order. Tidy and cluster come from d3-hierarchy,
 * drawn left to right; indented puts one node per row like a file browser, which stays legible
 * at any width. Positions are relative to the top-left of the drawing.
 */
export const placeTree = (
  root: TreeDatum,
  collapsed: ReadonlySet<string>,
  layout: TreeLayout,
  { row, column, indent }: TreeSpacing
): PlacedTree => {
  const full = new Map<string, TreeDatum>();
  const index = (node: TreeDatum) => {
    full.set(node.path, node);
    node.children?.forEach(index);
  };
  index(root);
  const visible = hierarchy(prune(root, collapsed));

  const place = (node: HierarchyNode<TreeDatum>, x: number, y: number): PlacedNode => {
    const original = full.get(node.data.path)!;
    const hasChildren = Boolean(original.children?.length);
    const expanded = hasChildren && !collapsed.has(node.data.path);
    return {
      key: node.data.path,
      name: node.data.name,
      label: node.data.label ?? node.data.name,
      depth: node.depth,
      x,
      y,
      parent: node.parent?.data.path ?? null,
      hasChildren,
      expanded,
      hidden: hasChildren && !expanded ? countDescendants(original) : 0,
    };
  };

  const preOrder = <N extends HierarchyNode<TreeDatum>>(top: N): N[] => {
    const list: N[] = [];
    top.eachBefore((node) => list.push(node as N));
    return list;
  };

  if (layout === "indented") {
    const nodes = preOrder(visible).map((node, order) =>
      place(node, node.depth * indent, order * row)
    );
    return {
      nodes,
      width: Math.max(0, ...nodes.map((node) => node.x)),
      height: (nodes.length - 1) * row,
    };
  }
  const laid = (layout === "tidy" ? tree<TreeDatum>() : cluster<TreeDatum>()).nodeSize([
    row,
    column,
  ])(visible);
  const all = preOrder(laid);
  const top = Math.min(...all.map((node) => node.x));
  const nodes = all.map((node) => place(node, node.y, node.x - top));
  return {
    nodes,
    width: Math.max(0, ...nodes.map((node) => node.x)),
    height: Math.max(0, ...nodes.map((node) => node.y)),
  };
};

export interface TreeKeyResult {
  focus?: string;
  expand?: string;
  collapse?: string;
  /** Expand every sibling of the focused node, as "*" does in a tree view. */
  expandSiblings?: string[];
}

/**
 * The WAI-ARIA tree view keys over the visible nodes in pre-order: up and down move, right
 * opens a closed node or moves to the first child, left closes an open node or moves to the
 * parent, Home and End go to the ends.
 */
export const treeKey = (
  key: string,
  current: string,
  visible: readonly Pick<PlacedNode, "key" | "parent" | "hasChildren" | "expanded">[]
): TreeKeyResult | null => {
  const index = visible.findIndex((node) => node.key === current);
  if (index < 0) return visible.length ? { focus: visible[0].key } : null;
  const node = visible[index];
  switch (key) {
    case "ArrowDown":
      return { focus: visible[Math.min(visible.length - 1, index + 1)].key };
    case "ArrowUp":
      return { focus: visible[Math.max(0, index - 1)].key };
    case "Home":
      return { focus: visible[0].key };
    case "End":
      return { focus: visible[visible.length - 1].key };
    case "ArrowRight":
      if (node.hasChildren && !node.expanded) return { expand: node.key };
      if (node.hasChildren) return { focus: visible[index + 1]?.key ?? node.key };
      return {};
    case "ArrowLeft":
      if (node.hasChildren && node.expanded) return { collapse: node.key };
      return node.parent !== null ? { focus: node.parent } : {};
    case "*":
      return {
        expandSiblings: visible
          .filter((other) => other.parent === node.parent && other.hasChildren && !other.expanded)
          .map((other) => other.key),
      };
    default:
      return null;
  }
};
