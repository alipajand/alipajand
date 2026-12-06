import {
  createForceRun,
  importers,
  neighbours,
  settledLayout,
  subgraph,
} from "features/playground/visualization/model/graph";
import {
  ancestry,
  findNode,
  placeTree,
  totalValue,
  treeFromPaths,
  treeKey,
  treemapLayout,
} from "features/playground/visualization/model/hierarchy";
import { nodeFlows, sankeyLayout } from "features/playground/visualization/model/sankey";

describe("sankey layout", () => {
  const nodes = [
    { id: "a", column: 0 },
    { id: "b", column: 0 },
    { id: "pr", column: 1 },
    { id: "merged", column: 2 },
    { id: "open", column: 2 },
  ];
  const flows = [
    { source: "a", target: "pr", value: 3 },
    { source: "b", target: "pr", value: 1 },
    { source: "pr", target: "merged", value: 3 },
    { source: "pr", target: "open", value: 1 },
  ];
  const options = { width: 300, height: 200, nodeWidth: 10, padding: 10 };
  const layout = sankeyLayout(nodes, flows, options);
  const node = (id: string) => layout.nodes.find((entry) => entry.id === id)!;

  it("should size nodes by flow and fit the fullest column", () => {
    expect(node("pr").value).toBe(4);
    expect(node("pr").y1 - node("pr").y0).toBeCloseTo(
      node("a").y1 - node("a").y0 + node("b").y1 - node("b").y0
    );
    for (const entry of layout.nodes) {
      expect(entry.y0).toBeGreaterThanOrEqual(-1e-9);
      expect(entry.y1).toBeLessThanOrEqual(200 + 1e-9);
    }
    expect(node("merged").x1).toBe(300);
  });

  it("should stack ribbons inside a node without overlapping", () => {
    const out = nodeFlows(layout, "pr").outgoing.sort((a, b) => a.sourceY - b.sourceY);
    expect(out[0].sourceY).toBeCloseTo(node("pr").y0);
    expect(out[1].sourceY).toBeCloseTo(out[0].sourceY + out[0].width);
    const into = nodeFlows(layout, "pr").incoming.sort((a, b) => a.targetY - b.targetY);
    expect(into[1].targetY + into[1].width).toBeCloseTo(node("pr").y1);
  });

  it("should drop empty and unknown flows and survive no data", () => {
    const sparse = sankeyLayout(
      nodes,
      [
        ...flows,
        { source: "x", target: "pr", value: 2 },
        { source: "a", target: "open", value: 0 },
      ],
      options
    );
    expect(sparse.links).toHaveLength(4);
    expect(sankeyLayout(nodes, [], options)).toEqual({ nodes: [], links: [] });
  });
});

describe("hierarchies", () => {
  const root = treeFromPaths(
    [
      { path: "features/lab/model/a.ts", value: 30 },
      { path: "features/lab/model/b.ts", value: 10 },
      { path: "features/lab/View.tsx", value: 20 },
      { path: "utils/x.ts", value: 40 },
      { path: "utils/x.ts", value: 2 },
    ],
    "repo"
  );

  it("should build folders from paths, merge repeats and sort siblings", () => {
    expect(root.children!.map((child) => child.name)).toEqual(["features", "utils"]);
    expect(findNode(root, "features/lab/model")!.children!.map((child) => child.name)).toEqual([
      "a.ts",
      "b.ts",
    ]);
    expect(findNode(root, "utils/x.ts")!.value).toBe(42);
    expect(totalValue(root)).toBe(102);
    expect(findNode(root, "nope")).toBeNull();
    expect(ancestry("features/lab/model")).toEqual([
      "",
      "features",
      "features/lab",
      "features/lab/model",
    ]);
  });

  it("should label a page that also has pages under it", () => {
    const pages = treeFromPaths(
      [
        { path: "writing", label: "Writing" },
        { path: "writing/post", label: "A post" },
      ],
      "Home"
    );
    expect(findNode(pages, "writing")).toMatchObject({
      label: "Writing",
      children: [{ label: "A post" }],
    });
  });

  it("should tile the focused subtree to the requested depth, area matching value", () => {
    const result = treemapLayout(root, "", 2, "squarify", 400, 300, 0);
    expect(result.total).toBe(102);
    const top = result.cells.filter((cell) => cell.depth === 1);
    expect(top.map((cell) => cell.key)).toEqual(["features", "utils"]);
    expect(result.cells.every((cell) => cell.depth <= 2)).toBe(true);
    const area = (cell: (typeof top)[number]) => (cell.x1 - cell.x0) * (cell.y1 - cell.y0);
    expect(area(top[1]) / area(top[0])).toBeCloseTo(42 / 60, 1);
    expect(result.cells.find((cell) => cell.key === "features/lab")!.folder).toBe(true);
    expect(result.aspect).toBeGreaterThanOrEqual(1);
  });

  it("should zoom into a folder and compare tilings by aspect ratio", () => {
    const zoomed = treemapLayout(root, "features/lab", 1, "squarify", 400, 300);
    expect(zoomed.total).toBe(60);
    expect(zoomed.cells.map((cell) => cell.name).sort()).toEqual(["View.tsx", "model"]);
    const slices = treemapLayout(root, "features/lab/model", 1, "slice-dice", 400, 300);
    expect(slices.cells.every((cell) => cell.y0 === 0 && cell.y1 === 300)).toBe(true);
  });

  it("should place visible nodes in pre-order and hide a collapsed branch", () => {
    const open = placeTree(root, new Set(), "tidy", { row: 20, column: 100, indent: 16 });
    expect(open.nodes[0]).toMatchObject({ key: "", depth: 0, x: 0 });
    expect(open.nodes.find((node) => node.key === "features/lab/model/a.ts")!.x).toBe(400);
    const closed = placeTree(root, new Set(["features"]), "tidy", {
      row: 20,
      column: 100,
      indent: 16,
    });
    const features = closed.nodes.find((node) => node.key === "features")!;
    expect(features).toMatchObject({ expanded: false, hasChildren: true, hidden: 5 });
    expect(closed.nodes).toHaveLength(4);
    expect(Math.min(...closed.nodes.map((node) => node.y))).toBe(0);
  });

  it("should give an indented tree one row per node", () => {
    const placed = placeTree(root, new Set(), "indented", { row: 20, column: 100, indent: 16 });
    expect(placed.nodes.map((node) => node.y)).toEqual(placed.nodes.map((_, index) => index * 20));
    expect(placed.nodes[1]).toMatchObject({ key: "features", x: 16 });
    const clustered = placeTree(root, new Set(), "cluster", { row: 20, column: 100, indent: 16 });
    const leaves = clustered.nodes.filter((node) => !node.hasChildren);
    expect(new Set(leaves.map((node) => node.x)).size).toBe(1);
  });

  it("should follow the tree view keys", () => {
    const visible = placeTree(root, new Set(["utils"]), "indented", {
      row: 20,
      column: 100,
      indent: 16,
    }).nodes;
    expect(treeKey("ArrowDown", "", visible)).toEqual({ focus: "features" });
    expect(treeKey("ArrowRight", "utils", visible)).toEqual({ expand: "utils" });
    expect(treeKey("ArrowRight", "features", visible)).toEqual({ focus: "features/lab" });
    expect(treeKey("ArrowLeft", "features", visible)).toEqual({ collapse: "features" });
    expect(treeKey("ArrowLeft", "features/lab/View.tsx", visible)).toEqual({
      focus: "features/lab",
    });
    expect(treeKey("ArrowLeft", "", visible)).toEqual({ collapse: "" });
    const closedRoot = placeTree(root, new Set([""]), "indented", {
      row: 20,
      column: 100,
      indent: 16,
    }).nodes;
    expect(treeKey("ArrowLeft", "", closedRoot)).toEqual({});
    expect(treeKey("End", "", visible)).toEqual({ focus: "utils" });
    expect(treeKey("*", "features", visible)).toEqual({ expandSiblings: ["utils"] });
    expect(treeKey("q", "", visible)).toBeNull();
    expect(treeKey("ArrowDown", "missing", visible)).toEqual({ focus: "" });
  });
});

describe("module graph", () => {
  const graph = {
    nodes: [
      { id: "m1", label: "m1", group: "model" },
      { id: "m2", label: "m2", group: "model" },
      { id: "v1", label: "v1", group: "view" },
      { id: "d3", label: "d3-scale", group: "package" },
    ],
    edges: [
      { source: "v1", target: "m1" },
      { source: "v1", target: "m1" },
      { source: "m1", target: "d3" },
      { source: "m2", target: "m1" },
    ],
  };
  const options = { width: 400, height: 300, groups: ["model", "view", "package"], radius: 6 };

  it("should filter by group and drop repeated and dangling edges", () => {
    const models = subgraph(graph, new Set(["model", "view"]));
    expect(models.nodes).toHaveLength(3);
    expect(models.edges).toEqual([
      { source: "v1", target: "m1" },
      { source: "m2", target: "m1" },
    ]);
  });

  it("should settle in the same place every time and inside the bounds", () => {
    const first = settledLayout(graph, options);
    expect(settledLayout(graph, options)).toEqual(first);
    for (const { x, y } of Object.values(first)) {
      expect(x).toBeGreaterThanOrEqual(6);
      expect(x).toBeLessThanOrEqual(394);
      expect(y).toBeGreaterThanOrEqual(6);
      expect(y).toBeLessThanOrEqual(294);
    }
    expect(first.v1.x).toBeGreaterThan(first.m2.x);
  });

  it("should replay the same run in steps", () => {
    const run = createForceRun(graph, options);
    run.step(5);
    expect(run.done()).toBe(false);
    const end = run.step(10_000);
    expect(run.done()).toBe(true);
    expect(end).toEqual(settledLayout(graph, options));
  });

  it("should list a module's imports and importers and check a layering rule", () => {
    expect(neighbours(graph, "m1")).toEqual({ imports: ["d3"], importedBy: ["v1", "v1", "m2"] });
    expect(
      importers(
        graph,
        (node) => node.group === "view",
        (node) => node.group === "package"
      )
    ).toEqual([]);
    expect(
      importers(
        graph,
        (node) => node.group === "model",
        (node) => node.group === "package"
      )
    ).toEqual(["m1"]);
  });
});
