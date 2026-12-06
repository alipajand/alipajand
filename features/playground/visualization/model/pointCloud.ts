import { quadtree, type Quadtree } from "d3-quadtree";

import { createSampler } from "features/playground/visualization/model/random";

export interface PointCloud {
  xs: Float32Array;
  ys: Float32Array;
  /** Which of the clusters each point was drawn from. */
  cluster: Uint8Array;
  size: number;
}

export const CLUSTERS = [
  { x: 22, y: 64, spread: 7 },
  { x: 48, y: 30, spread: 11 },
  { x: 71, y: 70, spread: 5 },
  { x: 78, y: 24, spread: 9 },
] as const;

/**
 * Invented points in four Gaussian clusters on a 0–100 plane, stored in typed arrays: 250,000
 * points as objects would cost several times the memory and garbage-collection time.
 */
export const createPointCloud = (seed: number, size: number): PointCloud => {
  const sample = createSampler(seed);
  const xs = new Float32Array(size);
  const ys = new Float32Array(size);
  const cluster = new Uint8Array(size);
  for (let index = 0; index < size; index += 1) {
    const which = Math.floor(sample.uniform() * CLUSTERS.length);
    const centre = CLUSTERS[which];
    xs[index] = Math.min(100, Math.max(0, centre.x + sample.normal() * centre.spread));
    ys[index] = Math.min(100, Math.max(0, centre.y + sample.normal() * centre.spread));
    cluster[index] = which;
  }
  return { xs, ys, cluster, size };
};

export interface Viewport {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export const FULL_VIEW: Viewport = { x0: 0, x1: 100, y0: 0, y1: 100 };
export const MIN_SPAN = 0.5;

const clampSpan = (low: number, high: number, min: number, max: number): [number, number] => {
  const span = Math.min(max - min, Math.max(MIN_SPAN, high - low));
  const start = Math.min(max - span, Math.max(min, low));
  return [start, start + span];
};

/** Zooms around a point given in data units; a factor below 1 zooms in. Stays inside 0–100. */
export const zoomView = (view: Viewport, factor: number, cx: number, cy: number): Viewport => {
  const [x0, x1] = clampSpan(cx - (cx - view.x0) * factor, cx + (view.x1 - cx) * factor, 0, 100);
  const [y0, y1] = clampSpan(cy - (cy - view.y0) * factor, cy + (view.y1 - cy) * factor, 0, 100);
  return { x0, x1, y0, y1 };
};

/** Pans by a fraction of the current span. */
export const panView = (view: Viewport, dx: number, dy: number): Viewport => {
  const w = view.x1 - view.x0;
  const h = view.y1 - view.y0;
  const [x0, x1] = clampSpan(view.x0 + dx * w, view.x1 + dx * w, 0, 100);
  const [y0, y1] = clampSpan(view.y0 + dy * h, view.y1 + dy * h, 0, 100);
  return { x0, x1, y0, y1 };
};

export const zoomLevel = (view: Viewport): number => 100 / (view.x1 - view.x0);

export const buildIndex = (cloud: PointCloud): Quadtree<number> =>
  quadtree<number>()
    .x((index) => cloud.xs[index])
    .y((index) => cloud.ys[index])
    .addAll(Array.from({ length: cloud.size }, (_, index) => index));

/** The point nearest (x, y) within `radius` data units, by quadtree search; null if none. */
export const nearestPoint = (
  index: Quadtree<number>,
  x: number,
  y: number,
  radius: number
): number | null => index.find(x, y, radius) ?? null;

export const countInView = (cloud: PointCloud, view: Viewport): number => {
  let count = 0;
  for (let index = 0; index < cloud.size; index += 1) {
    const x = cloud.xs[index];
    const y = cloud.ys[index];
    if (x >= view.x0 && x <= view.x1 && y >= view.y0 && y <= view.y1) count += 1;
  }
  return count;
};

/**
 * Counts per cell of a grid over the plane: the server's stand-in for the canvas, and the
 * fallback when a point-per-pixel drawing would show nothing but a smudge.
 */
export const densityGrid = (cloud: PointCloud, columns: number, rows: number): number[][] => {
  const grid = Array.from({ length: rows }, () => new Array<number>(columns).fill(0));
  for (let index = 0; index < cloud.size; index += 1) {
    const column = Math.min(columns - 1, Math.floor((cloud.xs[index] / 100) * columns));
    const row = Math.min(rows - 1, Math.floor(((100 - cloud.ys[index]) / 100) * rows));
    grid[row][column] += 1;
  }
  return grid;
};

export interface ClusterSummary {
  cluster: number;
  count: number;
  share: number;
  x: number;
  y: number;
}

/** Points, share and mean position per cluster: the table that stands in for the drawing. */
export const clusterSummary = (cloud: PointCloud): ClusterSummary[] => {
  const totals = CLUSTERS.map(() => ({ count: 0, x: 0, y: 0 }));
  for (let index = 0; index < cloud.size; index += 1) {
    const entry = totals[cloud.cluster[index]];
    entry.count += 1;
    entry.x += cloud.xs[index];
    entry.y += cloud.ys[index];
  }
  return totals.map((entry, cluster) => ({
    cluster,
    count: entry.count,
    share: cloud.size ? entry.count / cloud.size : 0,
    x: entry.count ? entry.x / entry.count : 0,
    y: entry.count ? entry.y / entry.count : 0,
  }));
};

export interface ViewProjection {
  x: (value: number) => number;
  y: (value: number) => number;
  /** Back from screen to data units. */
  invert: (px: number, py: number) => [number, number];
}

/** Maps a viewport onto a plot area whose top-left corner is (left, top). */
export const projectView = (
  view: Viewport,
  left: number,
  top: number,
  width: number,
  height: number
): ViewProjection => {
  const sx = width / (view.x1 - view.x0);
  const sy = height / (view.y1 - view.y0);
  return {
    x: (value) => left + (value - view.x0) * sx,
    y: (value) => top + (view.y1 - value) * sy,
    invert: (px, py) => [view.x0 + (px - left) / sx, view.y1 - (py - top) / sy],
  };
};
