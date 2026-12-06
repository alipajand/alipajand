import { type ExperimentCopy, formatNumber, formatPercent } from "data/visualizationLab/lab";

export const CLOUD_SEED = 1_001;
export const CLOUD_SIZES = ["5000", "50000", "250000"] as const;
export type CloudSize = (typeof CLOUD_SIZES)[number];
export const SVG_LIMIT = 5_000;

export const CLOUD_RENDERERS = ["canvas", "svg"] as const;
export type CloudRenderer = (typeof CLOUD_RENDERERS)[number];

export const CLOUD_EXPERIMENT: ExperimentCopy = {
  id: "canvas-scatter",
  title: "Scatter of 250,000 points on a canvas",
  summary:
    "Up to a quarter of a million invented points in four clusters, drawn to a canvas. Zoom and pan with the pointer, the keyboard or the buttons; the nearest point is found with a quadtree, and each redraw is timed in your browser. At 5,000 points the same drawing can be switched to SVG for comparison.",
  evidence: {
    why: "Past a few thousand marks, one SVG element per point costs more in layout, memory and hit-testing than the chart is worth. A canvas draws pixels instead, so it scales; what it gives up is an element per point for styling and accessibility, which the readout, the cluster table and the density grid replace.",
    transform:
      "Points are generated into typed arrays from a seed. A d3-quadtree over them answers nearest-point queries in logarithmic time; the visible window is a viewport in data units that zooming and panning change.",
    rendering:
      "Canvas 2D at the device's pixel ratio, redrawn in one pass per change and timed with performance.now(). Points are drawn as one-pixel squares when the view is crowded and as cluster-shaped markers when few are in view. Without JavaScript the page shows a density grid rendered on the server.",
    cost: "The points and their quadtree are built once per size. Every redraw is timed and the time is printed under the drawing, so the cost on this device is measured, not claimed. The SVG renderer is limited to 5,000 points.",
    access:
      "The drawing is one image with a text summary. Keyboard: arrows pan, plus and minus zoom, 0 resets and Enter reads the point nearest the centre; with Ctrl or Cmd held, plus, minus and 0 zoom the page as usual. Clusters are named in the readout and summarised in a table; when zoomed in, they differ by marker shape as well as shade.",
    excerpt: { file: "pointCloud.ts", name: "nearestPoint" },
  },
};

export const CLUSTER_LABELS = ["North-west", "Centre", "East", "South-east"];

export const CLOUD_SIZE_LABELS: Record<CloudSize, string> = {
  "5000": "5,000",
  "50000": "50,000",
  "250000": "250,000",
};

export const CLOUD_RENDERER_LABELS: Record<CloudRenderer, string> = {
  canvas: "Canvas",
  svg: "SVG",
};

const coordinate = (value: number) => formatNumber(value, 1);

export const CLOUD_COPY = {
  size: "Points",
  renderer: "Renderer",
  svgLimit: `SVG is offered up to ${formatNumber(SVG_LIMIT)} points.`,
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  reset: "Reset view",
  viewer: "Point cloud viewer",
  keys: "Arrow keys pan, plus and minus zoom, 0 resets the view, Enter reads the point nearest the centre. With Ctrl or Cmd held, plus, minus and 0 zoom the page instead.",
  zoom: (level: number) => `${formatNumber(level, level < 10 ? 1 : 0)}×`,
  draw: (ms: number, points: number, renderer: string) =>
    `Last draw (${renderer}): ${formatNumber(ms, 1)} ms for ${formatNumber(points)} points, measured in this browser.`,
  view: (inView: number, total: number, zoom: string) =>
    `${formatNumber(inView)} of ${formatNumber(total)} points in view at ${zoom}.`,
  nearest: (cluster: string, x: number, y: number) =>
    `Nearest point: ${cluster.toLowerCase()} cluster at (${coordinate(x)}, ${coordinate(y)}).`,
  noNearest: "No point near the centre.",
  summary: (total: number, clusters: readonly { label: string; share: number }[]) =>
    `${formatNumber(total)} points in ${clusters.length} clusters: ${clusters
      .map((cluster) => `${cluster.label.toLowerCase()} ${formatPercent(cluster.share, 0)}`)
      .join(", ")}. The densest area is the east cluster, the tightest of the four.`,
  density: "Density of the points, darker where more fall",
  tableCaption: "Points per cluster",
  headers: ["Cluster", "Points", "Share", "Centre (x, y)"],
  csvHeader: ["x0", "x1", "y0", "y1", "points"],
  fileName: "point-density.csv",
  meta: (total: number) => ({
    source: "Simulated: invented points in four Gaussian clusters, generated from a fixed seed.",
    units: "Arbitrary units on a 0–100 plane.",
    range: `${formatNumber(total)} points.`,
    aggregation:
      "None on the canvas: every point is drawn. The fallback and the CSV aggregate points into a 40 × 24 grid.",
    limitations:
      "Overlapping points hide one another on the canvas; the density grid and the table show how many there are.",
  }),
};
