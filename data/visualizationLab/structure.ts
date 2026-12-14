import { type ExperimentCopy, formatNumber } from "data/visualizationLab/lab";
import type { TreeLayout } from "features/playground/visualization/model/hierarchy";

export const SANKEY_VIEWS = ["kind", "direct"] as const;
export type SankeyView = (typeof SANKEY_VIEWS)[number];

export const SANKEY_EXPERIMENT: ExperimentCopy = {
  id: "sankey",
  title: "Sankey of open-source contributions",
  summary:
    "Ali's public pull requests and issues from the contribution snapshot this site ships, flowing from repository to kind to status. Choose a node to see what flows through it, or drop the middle column.",
  evidence: {
    why: "A Sankey shows how one total divides across successive categories. With sixteen contributions a table would do; the chart earns its place by showing at a glance which repositories most of the work went to and how much of it has merged.",
    transform:
      "Contributions are counted per repository and kind, then per kind and status, from the snapshot in the repository. The layout is a small function in the model: one vertical scale for the fullest column, nodes in a fixed order, ribbons ordered so they never cross inside a node.",
    rendering:
      "SVG ribbons from React, keyed by their ends, so removing the middle column moves the nodes and re-routes the ribbons instead of redrawing them. d3-sankey was not used: its current release depends on older d3-array and d3-shape majors, which would have shipped twice.",
    cost: "About ten nodes and a dozen ribbons, laid out again only when the columns or the width change.",
    access:
      "The nodes are a listbox: arrows move through them in column order, and each option reads its total and what flows in and out. The selected node's ribbons stay solid while the rest fade, and the readout lists them as text.",
    excerpt: { file: "sankey.ts", name: "sankeyLayout" },
  },
};

export const SANKEY_VIEW_LABELS: Record<SankeyView, string> = {
  kind: "Repository → kind → status",
  direct: "Repository → status",
};

export const SANKEY_COPY = {
  view: "Columns",
  nodes: "Nodes, in column order",
  columns: { repository: "Repository", kind: "Kind", status: "Status" },
  none: "Choose a node to see its flows.",
  node: (label: string, value: number, incoming: string[], outgoing: string[]) =>
    `${label}: ${value} ${value === 1 ? "contribution" : "contributions"}${
      incoming.length ? `; in from ${incoming.join(", ")}` : ""
    }${outgoing.length ? `; out to ${outgoing.join(", ")}` : ""}`,
  flow: (source: string, target: string, value: number) => `${source} → ${target}: ${value}`,
  summary: (
    total: number,
    repositories: number,
    merged: number,
    open: number,
    top: { label: string; value: number }
  ) =>
    `${total} public contributions across ${repositories} repositories. ${merged} merged and ${open} still open; the most went to ${top.label} (${top.value}).`,
  tableCaption: "Contributions by repository, kind and status",
  headers: ["Repository", "Kind", "Status", "Count"],
  csvHeader: ["repository", "kind", "status", "count"],
  fileName: "contribution-flows.csv",
  meta: (fetched: string) => ({
    source: `The contribution snapshot committed to this site's repository (data/contributionsSnapshot.json), fetched from the GitHub REST API on ${fetched}.`,
    units: "Contributions: one pull request or issue each.",
    range: "All pull requests and issues in the snapshot from public repositories owned by others.",
    aggregation: "Counts per repository and kind, and per kind and status.",
    limitations:
      "The middle column merges repositories, so a ribbon from kind to status cannot be traced back to one repository; the table can. Private work does not appear.",
  }),
};

export const GRAPH_EXPERIMENT: ExperimentCopy = {
  id: "dependency-graph",
  title: "Dependency graph of this lab",
  summary:
    "The modules of this page and what they import, read from the source when the page was built and laid out with a force simulation. Filter the layers, pick a module to see its imports, and replay the layout.",
  evidence: {
    why: "A node-link drawing shows structure (clusters, hubs, the direction of dependencies) that a list of imports does not. It is also the chart most likely to be unreadable, so it is constrained: each layer is pulled into its own column, and the checks below it are computed, not eyeballed.",
    transform:
      "Every file in the lab is read at build time and its import specifiers resolved against the repository's path aliases. d3 packages, shared components and copy become nodes of their own; React and type-only framework imports are left out.",
    rendering:
      "d3-force runs on the server until it settles, so the page ships a finished layout. Replaying the layout runs the same seeded simulation in the browser, a few ticks per frame on the shared animation clock. React draws the SVG from positions held in state.",
    cost: "About a hundred nodes and a few hundred edges; with d3-force's default cooling the simulation settles in about 300 ticks. Replaying spreads those ticks over three seconds and is not offered with reduced motion.",
    access:
      "Modules are a listbox grouped in layer order; the selected module's imports and importers are listed as text. Layers differ by marker shape and label, and edges into the selected module are drawn heavier.",
    excerpt: { file: "graph.ts", name: "createForceRun" },
  },
};

export const GRAPH_GROUPS = ["views", "viz", "copy", "shared", "source", "model", "d3"] as const;
export type GraphGroup = (typeof GRAPH_GROUPS)[number];

export const GRAPH_GROUP_SHORT: Record<GraphGroup, string> = {
  views: "Views",
  viz: "Parts",
  copy: "Copy",
  shared: "Shared",
  source: "Readers",
  model: "Models",
  d3: "d3",
};

export const GRAPH_GROUP_LABELS: Record<GraphGroup, string> = {
  views: "Section views",
  viz: "Chart parts",
  copy: "Copy (data/)",
  shared: "Shared site code",
  source: "Build-time readers",
  model: "Models",
  d3: "d3 modules",
};

export const GRAPH_COPY = {
  layers: "Layers",
  modules: "Modules",
  replay: "Replay the layout",
  replaying: "Laying out…",
  stillMotion: "Replaying is off while motion is reduced or paused.",
  imports: "Imports",
  importedBy: "Imported by",
  nothing: "nothing in view",
  checks: "Layering checks, computed from the graph",
  pass: "Holds",
  fail: "Broken by",
  rules: {
    d3: "Only models import d3",
    react: "Models import no React",
    source: "Only server code reads the file system",
  },
  option: (label: string, group: string, imports: number, importedBy: number) =>
    `${label}, ${group.toLowerCase()}: imports ${imports}, imported by ${importedBy}`,
  summary: (
    modules: number,
    edges: number,
    groups: number,
    hub: { label: string; count: number }
  ) =>
    `${modules} modules and ${edges} imports in ${groups} layers. The most imported module is ${hub.label}, used by ${hub.count} others.`,
  settled: "Layout settled.",
  tableCaption: "Imports between the modules shown",
  headers: ["Module", "Layer", "Imports"],
  csvHeader: ["source", "target"],
  fileName: "lab-imports.csv",
  meta: {
    source: "Read from this lab's source files when the page was built.",
    units: "Modules (files or packages) and import statements.",
    range: "One snapshot, taken at build time. Tests are left out.",
    aggregation: "One edge per importing file and imported module, however many names it imports.",
    limitations:
      "Positions come from a simulation and carry no meaning beyond the layer columns; nearness inside a column is a side effect of the forces.",
  },
};

export const TREE_EXPERIMENT: ExperimentCopy = {
  id: "route-tree",
  title: "This site's page tree",
  summary:
    "Every page route in this site's app directory, with each case study under the portfolio, as a tidy tree, a cluster dendrogram or an indented list. Open and close branches with the pointer or the keyboard.",
  evidence: {
    why: "A tree shows parent and child at a glance. The three layouts trade differently: a tidy tree is compact, a dendrogram lines up the leaves, and an indented list fits any width and reads like a file browser.",
    transform:
      "Page files under app/ are listed at build time and turned into URL paths; the dynamic portfolio route is expanded into its case studies. d3-hierarchy computes the tidy and cluster layouts; the indented layout is one row per visible node.",
    rendering:
      "SVG from React. Nodes are keyed by path, so switching layout or opening a branch moves every node from where it was, and new nodes grow out of their parent.",
    cost: "About thirty nodes, laid out again on each change of layout or branch.",
    access:
      "The tree view beside the drawing follows the WAI-ARIA tree pattern and drives the drawing: its open and closed branches are the drawing's. Each item reads its URL and how many pages are under it.",
    excerpt: { file: "hierarchy.ts", name: "placeTree" },
  },
};

export const TREE_LAYOUT_LABELS: Record<TreeLayout, string> = {
  tidy: "Tidy tree",
  cluster: "Dendrogram",
  indented: "Indented",
};

export const TREE_COPY = {
  layout: "Layout",
  tree: "Pages",
  root: "alipajand.com",
  dynamic: "one page per published post",
  expandAll: "Open all",
  collapseAll: "Close all",
  item: (path: string, label: string | undefined, below: number) =>
    `${path}${label ? `, ${label}` : ""}${below ? `, ${below} ${below === 1 ? "page" : "pages"} below` : ""}`,
  summary: (pages: number, top: number, deepest: number) =>
    `${pages} page routes, ${top} at the top level; the deepest is ${deepest} ${deepest === 1 ? "level" : "levels"} below the home page.`,
  tableCaption: "Page routes",
  headers: ["Path", "Depth"],
  csvHeader: ["path", "depth"],
  fileName: "page-routes.csv",
  meta: {
    source: "Read from this site's app directory and case study list when the page was built.",
    units: "Page routes.",
    range: "One snapshot, taken at build time.",
    aggregation: "One node per route; the writing route stands for every published post.",
    limitations:
      "Feeds, the sitemap, images and API routes are not pages and are left out. Writing posts are not listed one by one, since they publish on a schedule after the build.",
  },
  count: (value: number) => formatNumber(value),
};
