import type { EvidenceKind } from "data/evidence";

/**
 * Data model, validation and layout for architecture diagrams: typed nodes on a grid, directed
 * edges, boundaries drawn around groups of nodes, and an optional step-by-step sequence. Pure
 * functions only, so the same code lays a diagram out on the server, in the client island and in
 * Jest. Rendering lives in components/hairline/ArchitectureDiagram.
 */

export type ArchitectureNodeKind =
  | "actor"
  | "app"
  | "service"
  | "store"
  | "queue"
  | "worker"
  | "external"
  | "package"
  | "tokens"
  | "docs"
  | "check"
  | "process"
  | "infra"
  | "config";

/**
 * request: a call. data: data moving. dependency: built on or consumes. event: async job or
 * event. impact: a change to the source affects the target, the reverse of a dependency.
 */
export type ArchitectureEdgeKind = "request" | "data" | "dependency" | "event" | "impact";

/** trust: what is allowed to decide. service: a deployable unit. tenant: data scoped per owner. layer: a stratum. */
export type ArchitectureGroupKind = "trust" | "service" | "tenant" | "layer";

export interface ArchitectureNodeChild {
  label: string;
  detail?: string;
}

export interface ArchitectureNode {
  id: string;
  label: string;
  kind: ArchitectureNodeKind;
  /** Grid column and row, from 0. Halves are allowed to centre a node between two others. */
  col: number;
  row: number;
  detail: string;
  /** The parts this node contains, shown when it is expanded (a component hierarchy). */
  children?: readonly ArchitectureNodeChild[];
}

export interface ArchitectureEdge {
  from: string;
  to: string;
  kind: ArchitectureEdgeKind;
  label?: string;
  /** Animate data moving along this edge (only with motion allowed, and only on screen). */
  flow?: boolean;
  bidirectional?: boolean;
}

export interface ArchitectureGroup {
  id: string;
  label: string;
  kind: ArchitectureGroupKind;
  nodes: readonly string[];
  detail?: string;
  /** 1 draws this boundary outside a level-0 boundary it contains. */
  level?: 0 | 1;
}

export interface ArchitectureStep {
  label: string;
  detail: string;
  nodes: readonly string[];
  /** Edge keys (`from->to`) that carry this step. */
  edges?: readonly string[];
}

export interface ArchitectureDiagramSpec {
  /** Unique on the page: prefixes every DOM id the diagram renders. */
  id: string;
  title: string;
  caption: string;
  evidence: EvidenceKind;
  /** The qualification printed under the caption, e.g. that it is not an employer's real system. */
  note?: string;
  nodes: readonly ArchitectureNode[];
  edges: readonly ArchitectureEdge[];
  groups?: readonly ArchitectureGroup[];
  steps?: readonly ArchitectureStep[];
}

export const edgeKey = (edge: Pick<ArchitectureEdge, "from" | "to">): string =>
  `${edge.from}->${edge.to}`;

const ID_PATTERN = /^[a-z][a-z0-9-]*$/;
export const MAX_NODE_LABEL = 40;

export const validateArchitectureDiagram = (spec: ArchitectureDiagramSpec): string[] => {
  const errors: string[] = [];
  const at = (message: string) => errors.push(`${spec.id}: ${message}`);

  if (!ID_PATTERN.test(spec.id)) at("id must be lowercase letters, digits and dashes");
  if (!spec.title.trim()) at("needs a title");
  if (!spec.caption.trim()) at("needs a caption");
  if (spec.nodes.length < 2) at("needs at least two nodes");

  const nodeIds = new Set<string>();
  const cells = new Set<string>();
  for (const node of spec.nodes) {
    if (!ID_PATTERN.test(node.id)) at(`node id "${node.id}" is not a valid id`);
    if (nodeIds.has(node.id)) at(`duplicate node "${node.id}"`);
    nodeIds.add(node.id);
    const cell = `${node.col},${node.row}`;
    if (cells.has(cell)) at(`node "${node.id}" shares grid cell ${cell} with another node`);
    cells.add(cell);
    if (!node.label.trim() || node.label.length > MAX_NODE_LABEL)
      at(`node "${node.id}" label must be 1-${MAX_NODE_LABEL} characters`);
    if (!node.detail.trim()) at(`node "${node.id}" needs a detail`);
    if (node.col < 0 || node.row < 0) at(`node "${node.id}" has a negative grid position`);
  }

  const edgeKeys = new Set<string>();
  for (const edge of spec.edges) {
    const key = edgeKey(edge);
    if (!nodeIds.has(edge.from)) at(`edge ${key} starts at unknown node "${edge.from}"`);
    if (!nodeIds.has(edge.to)) at(`edge ${key} ends at unknown node "${edge.to}"`);
    if (edge.from === edge.to) at(`edge ${key} is a self-loop`);
    if (edgeKeys.has(key)) at(`duplicate edge ${key}`);
    edgeKeys.add(key);
  }

  const groupIds = new Set<string>();
  for (const group of spec.groups ?? []) {
    if (groupIds.has(group.id)) at(`duplicate group "${group.id}"`);
    groupIds.add(group.id);
    if (group.nodes.length === 0) at(`group "${group.id}" is empty`);
    for (const id of group.nodes)
      if (!nodeIds.has(id)) at(`group "${group.id}" names unknown node "${id}"`);
  }

  (spec.steps ?? []).forEach((step, index) => {
    if (!step.label.trim() || !step.detail.trim()) at(`step ${index + 1} needs a label and detail`);
    if (step.nodes.length === 0) at(`step ${index + 1} highlights no node`);
    for (const id of step.nodes)
      if (!nodeIds.has(id)) at(`step ${index + 1} names unknown node "${id}"`);
    for (const key of step.edges ?? [])
      if (!edgeKeys.has(key)) at(`step ${index + 1} names unknown edge ${key}`);
  });

  return errors;
};

export const assertArchitectureDiagram = (spec: ArchitectureDiagramSpec): void => {
  const errors = validateArchitectureDiagram(spec);
  if (errors.length > 0) throw new Error(`Invalid architecture diagram:\n${errors.join("\n")}`);
};

export const NODE_WIDTH = 188;
export const NODE_HEIGHT = 76;
const COLUMN_STEP = 236;
const ROW_STEP = 140;
const MARGIN = 16;
/** Side and bottom padding of a boundary, and its top padding (room for its label). */
const GROUP_PAD = 16;
const GROUP_PAD_TOP = 34;
/** An outer boundary grows a little at the sides and enough at the top to clear the inner label. */
const GROUP_LEVEL_SIDE = 10;
const GROUP_LEVEL_TOP = 24;

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface NodeLayout {
  node: ArchitectureNode;
  box: Box;
}

export interface EdgeLayout {
  edge: ArchitectureEdge;
  key: string;
  path: string;
  /** The midpoint of the curve, where its label sits. */
  label: Point;
  /**
   * Whether the label fits in the space the edge crosses. One that doesn't would sit under the
   * boxes it joins, so it is raised above them and only shown while the edge is highlighted.
   */
  labelFits: boolean;
  /** Which side of the label's point the text sits on: centred, or to its left (end) or right. */
  labelAlign: "center" | "start" | "end";
}

export interface GroupLayout {
  group: ArchitectureGroup;
  box: Box;
}

export interface DiagramLayout {
  width: number;
  height: number;
  nodes: NodeLayout[];
  edges: EdgeLayout[];
  groups: GroupLayout[];
}

/** Edge labels are set in an 11-unit monospace face: about 0.6 of that per character. */
const LABEL_CHAR = 6.6;
const LABEL_PAD = 28;
const LABEL_HEIGHT = 20;

const labelFits = (text: string, start: Point, end: Point, face: Face): boolean =>
  face === "left" || face === "right"
    ? text.length * LABEL_CHAR + LABEL_PAD <= Math.abs(end.x - start.x)
    : LABEL_HEIGHT <= Math.abs(end.y - start.y);

const center = (box: Box): Point => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

const round = (value: number) => Math.round(value * 10) / 10;

const cubicPoint = (p0: Point, p1: Point, p2: Point, p3: Point, t: number): Point => {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
    y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
  };
};

export type Face = "top" | "bottom" | "left" | "right";

/**
 * Which faces an edge leaves and enters through: top and bottom when the boxes are mostly
 * stacked, the sides when they mostly sit side by side (judged in grid steps, not pixels).
 */
export const edgeFaces = (from: Box, to: Box): { from: Face; to: Face } => {
  const a = center(from);
  const b = center(to);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const vertical = Math.abs(dy) * (COLUMN_STEP / ROW_STEP) >= Math.abs(dx) * 0.9;
  if (vertical) return dy >= 0 ? { from: "bottom", to: "top" } : { from: "top", to: "bottom" };
  return dx >= 0 ? { from: "right", to: "left" } : { from: "left", to: "right" };
};

const NORMAL: Record<Face, Point> = {
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** The point on a face, `offset` units along it from the face's midpoint. */
export const anchorPoint = (box: Box, face: Face, offset = 0): Point => {
  const c = center(box);
  if (face === "top") return { x: c.x + offset, y: box.y };
  if (face === "bottom") return { x: c.x + offset, y: box.y + box.height };
  if (face === "left") return { x: box.x, y: c.y + offset };
  return { x: box.x + box.width, y: c.y + offset };
};

/** A cubic curve between two anchors that leaves and arrives along each face's normal. */
export const edgeCurve = (
  start: Point,
  startFace: Face,
  end: Point,
  endFace: Face
): { path: string; label: Point } => {
  const along = Math.abs(NORMAL[startFace].x) ? end.x - start.x : end.y - start.y;
  const pull = Math.max(24, Math.abs(along) / 2);
  const c1 = {
    x: start.x + NORMAL[startFace].x * pull,
    y: start.y + NORMAL[startFace].y * pull,
  };
  const c2 = { x: end.x + NORMAL[endFace].x * pull, y: end.y + NORMAL[endFace].y * pull };
  const mid = cubicPoint(start, c1, c2, end, 0.5);
  const path = [
    `M ${round(start.x)} ${round(start.y)}`,
    `C ${round(c1.x)} ${round(c1.y)} ${round(c2.x)} ${round(c2.y)} ${round(end.x)} ${round(end.y)}`,
  ].join(" ");
  return { path, label: { x: round(mid.x), y: round(mid.y) } };
};

const unionBox = (boxes: readonly Box[]): Box => {
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
};

/**
 * Spreads the edges that share a face evenly along it, ordered by where their other end lies,
 * so two edges never meet the same point and neighbouring edges don't cross at the box.
 */
const spreadAnchors = (
  edges: readonly ArchitectureEdge[],
  boxOf: ReadonlyMap<string, Box>
): Map<string, { from: Point; fromFace: Face; to: Point; toFace: Face }> => {
  const ends = edges.map((edge) => {
    const from = boxOf.get(edge.from)!;
    const to = boxOf.get(edge.to)!;
    return { edge, from, to, faces: edgeFaces(from, to) };
  });
  const slots = new Map<string, Array<{ key: string; end: "from" | "to"; other: Point }>>();
  for (const { edge, from, to, faces } of ends) {
    const add = (node: string, face: Face, end: "from" | "to", other: Box) => {
      const slot = `${node}:${face}`;
      slots.set(slot, [
        ...(slots.get(slot) ?? []),
        { key: edgeKey(edge), end, other: center(other) },
      ]);
    };
    add(edge.from, faces.from, "from", to);
    add(edge.to, faces.to, "to", from);
  }
  const offsets = new Map<string, number>();
  for (const [slot, list] of slots) {
    const face = slot.slice(slot.lastIndexOf(":") + 1) as Face;
    const horizontalFace = face === "top" || face === "bottom";
    const length = horizontalFace ? NODE_WIDTH : NODE_HEIGHT;
    const spacing = Math.min(length / (list.length + 1), horizontalFace ? 34 : 18);
    list
      .sort((a, b) => (horizontalFace ? a.other.x - b.other.x : a.other.y - b.other.y))
      .forEach((item, index) =>
        offsets.set(`${item.key}:${item.end}`, (index - (list.length - 1) / 2) * spacing)
      );
  }
  return new Map(
    ends.map(({ edge, from, to, faces }) => {
      const key = edgeKey(edge);
      return [
        key,
        {
          from: anchorPoint(from, faces.from, offsets.get(`${key}:from`)),
          fromFace: faces.from,
          to: anchorPoint(to, faces.to, offsets.get(`${key}:to`)),
          toFace: faces.to,
        },
      ];
    })
  );
};

export const layoutArchitectureDiagram = (spec: ArchitectureDiagramSpec): DiagramLayout => {
  const rawNodes = spec.nodes.map((node) => ({
    node,
    box: {
      x: node.col * COLUMN_STEP,
      y: node.row * ROW_STEP,
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
    },
  }));
  const boxOf = new Map(rawNodes.map(({ node, box }) => [node.id, box]));

  const rawGroups = (spec.groups ?? []).map((group) => {
    const inner = unionBox(group.nodes.map((id) => boxOf.get(id)!));
    const level = group.level ?? 0;
    const side = GROUP_PAD + level * GROUP_LEVEL_SIDE;
    const top = GROUP_PAD_TOP + level * GROUP_LEVEL_TOP;
    return {
      group,
      box: {
        x: inner.x - side,
        y: inner.y - top,
        width: inner.width + side * 2,
        height: inner.height + top + side,
      },
    };
  });

  const bounds = unionBox([...rawNodes.map((n) => n.box), ...rawGroups.map((g) => g.box)]);
  const shiftX = MARGIN - bounds.x;
  const shiftY = MARGIN - bounds.y;
  const shift = (box: Box): Box => ({ ...box, x: box.x + shiftX, y: box.y + shiftY });

  const nodes = rawNodes.map(({ node, box }) => ({ node, box: shift(box) }));
  const anchors = spreadAnchors(spec.edges, new Map(nodes.map(({ node, box }) => [node.id, box])));
  const boxById = new Map(nodes.map(({ node, box }) => [node.id, box]));
  const edges = spec.edges.map((edge): EdgeLayout => {
    const key = edgeKey(edge);
    const anchor = anchors.get(key)!;
    const { path, label } = edgeCurve(anchor.from, anchor.fromFace, anchor.to, anchor.toFace);
    const fits = labelFits(edge.label ?? "", anchor.from, anchor.to, anchor.fromFace);
    const sideways = anchor.fromFace === "left" || anchor.fromFace === "right";
    if (sideways) {
      const raised = fits ? label : { x: label.x, y: label.y - NODE_HEIGHT / 2 - 12 };
      return { edge, key, path, label: raised, labelFits: fits, labelAlign: "center" };
    }
    // Labels of slanted edges, and of straight edges sharing a face, would meet in the middle,
    // so each moves to the side its line comes from.
    const dx = anchor.to.x - anchor.from.x;
    const offset = anchor.from.x - center(boxById.get(edge.from)!).x;
    const side = Math.abs(dx) >= 1 ? -dx : offset;
    const labelAlign = Math.abs(side) < 1 ? "center" : side < 0 ? "end" : "start";
    return { edge, key, path, label, labelFits: fits, labelAlign };
  });
  const groups = rawGroups.map(({ group, box }) => ({ group, box: shift(box) }));

  return {
    width: Math.ceil(bounds.width + MARGIN * 2),
    height: Math.ceil(bounds.height + MARGIN * 2),
    nodes,
    edges,
    groups,
  };
};

export type Direction = "up" | "down" | "left" | "right";

export const ARROW_DIRECTIONS: Readonly<Record<string, Direction>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

/**
 * The node an arrow key moves to: the nearest node whose centre lies in that direction, with
 * sideways distance weighted double so movement follows rows and columns. Undefined at an edge.
 */
export const nodeInDirection = (
  nodes: readonly Pick<ArchitectureNode, "id" | "col" | "row">[],
  fromId: string,
  direction: Direction
): string | undefined => {
  const from = nodes.find((node) => node.id === fromId);
  if (!from) return undefined;
  let best: { id: string; score: number } | undefined;
  for (const node of nodes) {
    if (node.id === fromId) continue;
    const dx = node.col - from.col;
    const dy = node.row - from.row;
    const [along, across] =
      direction === "left"
        ? [-dx, dy]
        : direction === "right"
          ? [dx, dy]
          : direction === "up"
            ? [-dy, dx]
            : [dy, dx];
    if (along <= 0) continue;
    const score = along + Math.abs(across) * 2;
    if (!best || score < best.score) best = { id: node.id, score };
  }
  return best?.id;
};

export interface Highlight {
  nodes: ReadonlySet<string>;
  edges: ReadonlySet<string>;
}

export const highlightForNode = (spec: ArchitectureDiagramSpec, id: string): Highlight => {
  const nodes = new Set([id]);
  const edges = new Set<string>();
  for (const edge of spec.edges) {
    if (edge.from === id || edge.to === id) {
      edges.add(edgeKey(edge));
      nodes.add(edge.from);
      nodes.add(edge.to);
    }
  }
  return { nodes, edges };
};

/** The nodes and edges a sequence step lights. Edges between two lit nodes light by default. */
export const highlightForStep = (spec: ArchitectureDiagramSpec, index: number): Highlight => {
  const step = spec.steps?.[index];
  if (!step) return { nodes: new Set(), edges: new Set() };
  const nodes = new Set(step.nodes);
  const edges = new Set(
    step.edges ??
      spec.edges.filter((edge) => nodes.has(edge.from) && nodes.has(edge.to)).map(edgeKey)
  );
  return { nodes, edges };
};

export interface Connection {
  direction: "out" | "in";
  node: ArchitectureNode;
  edge: ArchitectureEdge;
}

export const connectionsOf = (spec: ArchitectureDiagramSpec, id: string): Connection[] => {
  const byId = new Map(spec.nodes.map((node) => [node.id, node]));
  const out = spec.edges
    .filter((edge) => edge.from === id)
    .map((edge) => ({ direction: "out" as const, node: byId.get(edge.to)!, edge }));
  const incoming = spec.edges
    .filter((edge) => edge.to === id)
    .map((edge) => ({ direction: "in" as const, node: byId.get(edge.from)!, edge }));
  return [...out, ...incoming];
};

export const groupsOf = (spec: ArchitectureDiagramSpec, id: string): ArchitectureGroup[] =>
  (spec.groups ?? []).filter((group) => group.nodes.includes(id));

/** Row by row: the order Home, End and the text version follow. */
export const readingOrder = (spec: ArchitectureDiagramSpec): ArchitectureNode[] =>
  [...spec.nodes].sort((a, b) => a.row - b.row || a.col - b.col);
