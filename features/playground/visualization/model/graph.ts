import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";

export interface GraphNode {
  id: string;
  label: string;
  group: string;
}

export interface GraphEdge {
  source: string;
  target: string;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface Position {
  x: number;
  y: number;
}

export type Positions = Record<string, Position>;

export interface ForceOptions {
  width: number;
  height: number;
  /** Groups in left-to-right order; each pulls its nodes towards its own column. */
  groups: readonly string[];
  radius: number;
}

interface SimNode extends SimulationNodeDatum {
  id: string;
  group: string;
}

/** Keeps only edges whose ends are both in the graph, and drops repeats. */
export const subgraph = (graph: Graph, groups: ReadonlySet<string>): Graph => {
  const nodes = graph.nodes.filter((node) => groups.has(node.group));
  const ids = new Set(nodes.map((node) => node.id));
  const seen = new Set<string>();
  const edges = graph.edges.filter((edge) => {
    const key = `${edge.source}>${edge.target}`;
    if (!ids.has(edge.source) || !ids.has(edge.target) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { nodes, edges };
};

/**
 * A force layout that can be stepped. Each group is held in its own column and links are weak,
 * so the drawing reads left to right by layer. d3-force places nodes on a phyllotaxis spiral
 * and uses a fixed-seed generator, so the same graph always settles in the same place: the
 * server can render the settled layout, and the client can replay the same run tick by tick.
 */
export const createForceRun = (graph: Graph, { width, height, groups, radius }: ForceOptions) => {
  const nodes: SimNode[] = graph.nodes.map((node) => ({ id: node.id, group: node.group }));
  const links: SimulationLinkDatum<SimNode>[] = graph.edges.map((edge) => ({ ...edge }));
  const column = (group: string) => {
    const index = Math.max(0, groups.indexOf(group));
    return ((index + 0.5) / Math.max(1, groups.length)) * width;
  };
  const simulation = forceSimulation(nodes)
    .force(
      "link",
      forceLink<SimNode, SimulationLinkDatum<SimNode>>(links)
        .id((node) => node.id)
        .distance(40)
        .strength(0.04)
    )
    .force("charge", forceManyBody<SimNode>().strength(-60).distanceMax(180))
    .force("x", forceX<SimNode>((node) => column(node.group)).strength(0.7))
    .force("y", forceY<SimNode>(height / 2).strength(0.025))
    .force("collide", forceCollide<SimNode>(radius + 2))
    .stop();

  // A tenth of a pixel is below what the drawing can show, and the page ships every coordinate.
  const tenth = (value: number) => Math.round(value * 10) / 10;
  const positions = (): Positions =>
    Object.fromEntries(
      nodes.map((node) => [
        node.id,
        {
          x: tenth(Math.min(width - radius, Math.max(radius, node.x ?? 0))),
          y: tenth(Math.min(height - radius, Math.max(radius, node.y ?? 0))),
        },
      ])
    );

  return {
    /** Ticks until the simulation cools, or `count` ticks, whichever is first. */
    step: (count: number): Positions => {
      for (let tick = 0; tick < count && simulation.alpha() >= simulation.alphaMin(); tick += 1) {
        simulation.tick();
      }
      return positions();
    },
    done: () => simulation.alpha() < simulation.alphaMin(),
    positions,
  };
};

export const settledLayout = (graph: Graph, options: ForceOptions): Positions => {
  const run = createForceRun(graph, options);
  return run.step(Number.POSITIVE_INFINITY);
};

export interface Neighbours {
  imports: string[];
  importedBy: string[];
}

export const neighbours = (graph: Graph, id: string): Neighbours => ({
  imports: graph.edges.filter((edge) => edge.source === id).map((edge) => edge.target),
  importedBy: graph.edges.filter((edge) => edge.target === id).map((edge) => edge.source),
});

/** Nodes matching `from` that import a node matching `to`, for checking a layering rule. */
export const importers = (
  graph: Graph,
  from: (node: GraphNode) => boolean,
  to: (node: GraphNode) => boolean
): string[] => {
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  const found = new Set<string>();
  for (const edge of graph.edges) {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    if (source && target && from(source) && to(target)) found.add(source.id);
  }
  return [...found];
};

/** Nodes that were already placed move from where they were; new ones start where they end. */
export const interpolatePositions =
  (from: Positions, to: Positions) =>
  (t: number): Positions =>
    Object.fromEntries(
      Object.entries(to).map(([id, end]) => {
        const start = from[id] ?? end;
        return [id, { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t }];
      })
    );

/** Rebuilds a graph sent as ids, groups and index pairs. */
export const expandGraph = <G extends string>(compact: CompactGraph<G>): Graph => ({
  nodes: compact.ids.map((id, index) => ({ id, label: id, group: compact.groups[index] })),
  edges: compact.edges.map(([source, target]) => ({
    source: compact.ids[source],
    target: compact.ids[target],
  })),
});

/** A graph sent from the server to the page: ids, groups and edges by index, which keeps it small. */
export interface CompactGraph<G extends string = string> {
  ids: string[];
  groups: G[];
  edges: [number, number][];
}

/** A layering rule checked against the graph, with the modules that break it. */
export interface LayerCheck {
  rule: "d3" | "react" | "source";
  offenders: string[];
}
