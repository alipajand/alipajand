import * as PROJECT_DIAGRAMS from "data/projectArchitecture";
import {
  type ArchitectureDiagramSpec,
  connectionsOf,
  highlightForNode,
  highlightForStep,
  layoutArchitectureDiagram,
  nodeInDirection,
  readingOrder,
  validateArchitectureDiagram,
} from "utils/architectureDiagram";

const node = (id: string, col: number, row: number) => ({
  id,
  label: id.toUpperCase(),
  kind: "service" as const,
  col,
  row,
  detail: `${id} detail`,
});

const SPEC: ArchitectureDiagramSpec = {
  id: "sample",
  title: "Sample",
  caption: "A sample system.",
  evidence: "illustrative",
  nodes: [node("web", 0, 0), node("api", 1, 0), node("db", 2, 0), node("worker", 1, 1)],
  edges: [
    { from: "web", to: "api", kind: "request", label: "calls" },
    { from: "api", to: "db", kind: "data" },
    { from: "api", to: "worker", kind: "event", flow: true },
  ],
  groups: [{ id: "core", label: "Core", kind: "trust", nodes: ["api", "db"] }],
  steps: [
    { label: "Request", detail: "The web app calls the API.", nodes: ["web", "api"] },
    { label: "Work", detail: "The API hands off.", nodes: ["api", "worker"], edges: [] },
  ],
};

describe("validateArchitectureDiagram", () => {
  it("accepts every project diagram", () => {
    for (const spec of Object.values(PROJECT_DIAGRAMS)) {
      expect(validateArchitectureDiagram(spec)).toEqual([]);
    }
  });

  it("reports broken references, duplicates and long labels", () => {
    const broken: ArchitectureDiagramSpec = {
      ...SPEC,
      nodes: [...SPEC.nodes, { ...node("web", 3, 3), label: "x".repeat(41) }],
      edges: [...SPEC.edges, { from: "api", to: "ghost", kind: "data" }],
      groups: [{ id: "g", label: "G", kind: "service", nodes: ["nobody"] }],
      steps: [{ label: "S", detail: "D", nodes: ["web"], edges: ["web->db"] }],
    };
    expect(validateArchitectureDiagram(broken)).toEqual([
      'sample: duplicate node "web"',
      'sample: node "web" label must be 1-40 characters',
      'sample: edge api->ghost ends at unknown node "ghost"',
      'sample: group "g" names unknown node "nobody"',
      "sample: step 1 names unknown edge web->db",
    ]);
  });
});

describe("layoutArchitectureDiagram", () => {
  it("keeps every box, boundary and curve inside the canvas", () => {
    for (const spec of [SPEC, ...Object.values(PROJECT_DIAGRAMS)]) {
      const layout = layoutArchitectureDiagram(spec);
      const boxes = [...layout.nodes.map((n) => n.box), ...layout.groups.map((g) => g.box)];
      for (const box of boxes) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(layout.width);
        expect(box.y + box.height).toBeLessThanOrEqual(layout.height);
      }
      expect(layout.edges).toHaveLength(spec.edges.length);
      for (const edge of layout.edges) expect(edge.path).toMatch(/^M [\d.-]+ [\d.-]+ C /);
    }
  });

  it("draws a group around its members", () => {
    const layout = layoutArchitectureDiagram(SPEC);
    const core = layout.groups[0].box;
    for (const id of ["api", "db"]) {
      const box = layout.nodes.find((n) => n.node.id === id)!.box;
      expect(box.x).toBeGreaterThan(core.x);
      expect(box.y).toBeGreaterThan(core.y);
      expect(box.x + box.width).toBeLessThan(core.x + core.width);
    }
  });
});

describe("interaction model", () => {
  it("moves by arrow key to the nearest node in that direction", () => {
    expect(nodeInDirection(SPEC.nodes, "web", "right")).toBe("api");
    expect(nodeInDirection(SPEC.nodes, "api", "down")).toBe("worker");
    expect(nodeInDirection(SPEC.nodes, "worker", "up")).toBe("api");
    expect(nodeInDirection(SPEC.nodes, "web", "left")).toBeUndefined();
  });

  it("reads row by row", () => {
    expect(readingOrder(SPEC).map((n) => n.id)).toEqual(["web", "api", "db", "worker"]);
  });

  it("lights a node with its neighbours, and a step with what it names", () => {
    const forApi = highlightForNode(SPEC, "api");
    expect([...forApi.nodes].sort()).toEqual(["api", "db", "web", "worker"]);
    expect(forApi.edges.size).toBe(3);
    expect([...highlightForStep(SPEC, 0).edges]).toEqual(["web->api"]);
    expect(highlightForStep(SPEC, 1).edges.size).toBe(0);
  });

  it("lists outgoing then incoming connections", () => {
    expect(connectionsOf(SPEC, "api").map((c) => `${c.direction}:${c.node.id}`)).toEqual([
      "out:db",
      "out:worker",
      "in:web",
    ]);
  });
});
