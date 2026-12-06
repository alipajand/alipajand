export interface FlowNode {
  id: string;
  column: number;
}

export interface Flow {
  source: string;
  target: string;
  value: number;
}

export interface SankeyNode extends FlowNode {
  value: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface SankeyLink extends Flow {
  /** Top of the ribbon where it leaves the source and where it reaches the target. */
  sourceY: number;
  targetY: number;
  width: number;
}

export interface SankeyLayout {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

export interface SankeyOptions {
  width: number;
  height: number;
  nodeWidth: number;
  padding: number;
}

/**
 * A Sankey layout for flows between fixed columns. A node is as tall as the larger of what
 * flows in and out; one vertical scale fits the fullest column; nodes keep the order they are
 * given in; ribbons leave and enter in the order of the nodes at their other end, so they do
 * not cross inside a node. Flows must go from a lower column to a higher one.
 */
export const sankeyLayout = (
  nodes: readonly FlowNode[],
  flows: readonly Flow[],
  { width, height, nodeWidth, padding }: SankeyOptions
): SankeyLayout => {
  const known = new Set(nodes.map((node) => node.id));
  const valid = flows.filter(
    (flow) => flow.value > 0 && known.has(flow.source) && known.has(flow.target)
  );
  const sum = (list: readonly Flow[]) => list.reduce((total, flow) => total + flow.value, 0);
  const valued = nodes
    .map((node) => ({
      ...node,
      value: Math.max(
        sum(valid.filter((flow) => flow.source === node.id)),
        sum(valid.filter((flow) => flow.target === node.id))
      ),
    }))
    .filter((node) => node.value > 0);
  if (!valued.length) return { nodes: [], links: [] };

  const columns = [...new Set(valued.map((node) => node.column))].sort((a, b) => a - b);
  const byColumn = columns.map((column) => valued.filter((node) => node.column === column));
  const scale = Math.min(
    ...byColumn.map(
      (list) =>
        (height - padding * (list.length - 1)) / list.reduce((total, node) => total + node.value, 0)
    )
  );
  const step = columns.length > 1 ? (width - nodeWidth) / (columns.length - 1) : 0;

  const placed = new Map<string, SankeyNode>();
  byColumn.forEach((list, columnIndex) => {
    const used = list.reduce((total, node) => total + node.value * scale, 0);
    let y = (height - used - padding * (list.length - 1)) / 2;
    for (const node of list) {
      const x0 = columnIndex * step;
      placed.set(node.id, { ...node, x0, x1: x0 + nodeWidth, y0: y, y1: y + node.value * scale });
      y += node.value * scale + padding;
    }
  });

  const at = (id: string) => placed.get(id)!;
  const outOffset = new Map<string, number>();
  const inOffset = new Map<string, number>();
  const ordered = [...valid].sort(
    (a, b) => at(a.source).y0 - at(b.source).y0 || at(a.target).y0 - at(b.target).y0
  );
  const links: SankeyLink[] = ordered.map((flow) => ({
    ...flow,
    sourceY: 0,
    targetY: 0,
    width: 0,
  }));
  for (const link of [...links].sort((a, b) => at(a.target).y0 - at(b.target).y0)) {
    const offset = outOffset.get(link.source) ?? 0;
    link.sourceY = at(link.source).y0 + offset;
    link.width = link.value * scale;
    outOffset.set(link.source, offset + link.width);
  }
  for (const link of [...links].sort((a, b) => at(a.source).y0 - at(b.source).y0)) {
    const offset = inOffset.get(link.target) ?? 0;
    link.targetY = at(link.target).y0 + offset;
    inOffset.set(link.target, offset + link.width);
  }
  return { nodes: [...placed.values()], links };
};

/** Flows into and out of a node, for the explorer's description. */
export const nodeFlows = (layout: SankeyLayout, id: string) => ({
  incoming: layout.links.filter((link) => link.target === id),
  outgoing: layout.links.filter((link) => link.source === id),
});

export interface FlowItem {
  repository: string;
  kind: string;
  status: string;
}

/**
 * Nodes and flows for items passing through repository, then kind (unless `direct`), then
 * status. Node ids carry their column's name, so a repository and a status can share a name;
 * each column lists its largest node first.
 */
export const itemFlows = (items: readonly FlowItem[], direct: boolean) => {
  const stages: (keyof FlowItem)[] = direct
    ? ["repository", "status"]
    : ["repository", "kind", "status"];
  const nodes: FlowNode[] = [];
  const seen: string[] = [];
  const totals = new Map<string, number>();
  const counts = new Map<string, Flow>();
  for (const item of items) {
    stages.forEach((stage, column) => {
      const id = `${stage}:${item[stage]}`;
      totals.set(id, (totals.get(id) ?? 0) + 1);
      if (!seen.includes(id)) {
        seen.push(id);
        nodes.push({ id, column });
      }
      if (column === 0) return;
      const source = `${stages[column - 1]}:${item[stages[column - 1]]}`;
      const key = `${source}>${id}`;
      const flow = counts.get(key) ?? { source, target: id, value: 0 };
      flow.value += 1;
      counts.set(key, flow);
    });
  }
  return {
    nodes: nodes.sort(
      (a, b) =>
        a.column - b.column ||
        (totals.get(b.id) ?? 0) - (totals.get(a.id) ?? 0) ||
        seen.indexOf(a.id) - seen.indexOf(b.id)
    ),
    flows: [...counts.values()],
  };
};

export interface SankeyNodeMark extends SankeyNode {
  key: string;
  opacity: number;
}

export interface SankeyLinkMark extends SankeyLink {
  key: string;
  x0: number;
  x1: number;
  opacity: number;
}

export interface SankeyFrame {
  nodes: SankeyNodeMark[];
  links: SankeyLinkMark[];
}

export const sankeyFrame = (layout: SankeyLayout): SankeyFrame => {
  const byId = new Map(layout.nodes.map((node) => [node.id, node]));
  return {
    nodes: layout.nodes.map((node) => ({ ...node, key: node.id, opacity: 1 })),
    links: layout.links.map((link) => ({
      ...link,
      key: `${link.source}>${link.target}`,
      x0: byId.get(link.source)!.x1,
      x1: byId.get(link.target)!.x0,
      opacity: 1,
    })),
  };
};
