import { area, curveLinear, curveMonotoneX, line } from "d3-shape";

export interface PathPoint {
  x: number;
  y: number | null;
}

/**
 * An SVG path through points, broken wherever y is null so a gap in the data stays a gap
 * instead of being bridged by a straight line. Monotone smoothing never overshoots a point.
 */
export const linePath = (points: readonly PathPoint[], smooth = false): string =>
  line<PathPoint>()
    .defined((point) => point.y !== null && Number.isFinite(point.y))
    .x((point) => point.x)
    .y((point) => point.y ?? 0)
    .curve(smooth ? curveMonotoneX : curveLinear)(points as PathPoint[]) ?? "";

export interface BandPoint {
  x: number;
  y0: number;
  y1: number;
}

export const areaPath = (points: readonly BandPoint[], smooth = false): string =>
  area<BandPoint>()
    .x((point) => point.x)
    .y0((point) => point.y0)
    .y1((point) => point.y1)
    .curve(smooth ? curveMonotoneX : curveLinear)(points as BandPoint[]) ?? "";

/** A horizontal ribbon between two vertical spans, as a Sankey link is drawn. */
export const ribbonPath = (
  x0: number,
  x1: number,
  sourceTop: number,
  targetTop: number,
  width: number
): string => {
  const middle = (x0 + x1) / 2;
  return [
    `M${x0},${sourceTop}`,
    `C${middle},${sourceTop} ${middle},${targetTop} ${x1},${targetTop}`,
    `L${x1},${targetTop + width}`,
    `C${middle},${targetTop + width} ${middle},${sourceTop + width} ${x0},${sourceTop + width}`,
    "Z",
  ].join("");
};

/** An elbow from a parent to a child, for indented trees. */
export const elbowPath = (x0: number, y0: number, x1: number, y1: number): string =>
  `M${x0},${y0}V${y1}H${x1}`;

/** A smooth horizontal link from a parent to a child, for node-link trees. */
export const curvePath = (x0: number, y0: number, x1: number, y1: number): string => {
  const middle = (x0 + x1) / 2;
  return `M${x0},${y0}C${middle},${y0} ${middle},${y1} ${x1},${y1}`;
};
