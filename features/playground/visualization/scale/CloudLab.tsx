"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button } from "components/hairline/Button/Button";
import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { announce } from "components/lab/announcer";
import {
  CLOUD_COPY,
  CLOUD_RENDERER_LABELS,
  CLOUD_RENDERERS,
  CLOUD_SEED,
  CLOUD_SIZE_LABELS,
  CLOUD_SIZES,
  type CloudRenderer,
  type CloudSize,
  CLUSTER_LABELS,
  SVG_LIMIT,
} from "data/visualizationLab/scale";
import {
  buildIndex,
  clusterSummary,
  countInView,
  createPointCloud,
  densityGrid,
  FULL_VIEW,
  nearestPoint,
  panView,
  type PointCloud,
  projectView,
  type ViewProjection,
  type Viewport,
  zoomLevel,
  zoomView,
} from "features/playground/visualization/model/pointCloud";
import { numericScale } from "features/playground/visualization/model/scales";
import {
  CLOUD_DEFAULTS,
  CLOUD_HEIGHT,
  CLOUD_MARGIN,
  CloudView,
  densityCsv,
  GRID_COLUMNS,
  GRID_ROWS,
} from "features/playground/visualization/scale/CloudView";
import styles from "features/playground/visualization/Visualization.module.css";
import { useChartWidth } from "features/playground/visualization/viz/hooks";
import { CsvActions } from "features/playground/visualization/viz/interactive";
import {
  CHART_CATEGORICAL,
  chartSeriesStyle,
  canvasPalette,
  type ChartMarker,
} from "utils/theme/palette";
import { useResolvedTheme } from "utils/theme/theme";

const SHAPE_LIMIT = 3_000;
const KEY_PAN = 0.1;
const KEY_ZOOM = 0.7;
const HOVER_RADIUS = 12;

const marker = (context: CanvasRenderingContext2D, shape: ChartMarker, x: number, y: number) => {
  const r = 3.2;
  context.beginPath();
  if (shape === "circle") context.arc(x, y, r, 0, Math.PI * 2);
  else if (shape === "square") context.rect(x - r, y - r, r * 2, r * 2);
  else if (shape === "triangle") {
    context.moveTo(x, y - r * 1.2);
    context.lineTo(x + r * 1.1, y + r * 0.8);
    context.lineTo(x - r * 1.1, y + r * 0.8);
    context.closePath();
  } else {
    context.moveTo(x, y - r * 1.3);
    context.lineTo(x + r * 1.3, y);
    context.lineTo(x, y + r * 1.3);
    context.lineTo(x - r * 1.3, y);
    context.closePath();
  }
  context.stroke();
};

const ticksOf = (low: number, high: number) =>
  numericScale("linear", [low, high], [0, 1], false).ticks(5);

interface Scene {
  cloud: PointCloud;
  view: Viewport;
  project: ViewProjection;
  width: number;
  inView: number;
  colours: readonly string[];
  ink: string;
  rule: string;
}

/** One pass per cluster, so the fill colour changes four times rather than once per point. */
const drawScene = (context: CanvasRenderingContext2D, scene: Scene) => {
  const { cloud, view, project, width, inView, colours } = scene;
  context.clearRect(0, 0, width, CLOUD_HEIGHT);
  context.font = "11px system-ui, sans-serif";
  context.lineWidth = 1;
  context.strokeStyle = scene.rule;
  context.fillStyle = scene.ink;
  context.textAlign = "center";
  for (const tick of ticksOf(view.x0, view.x1)) {
    const x = project.x(tick);
    context.beginPath();
    context.moveTo(x, CLOUD_MARGIN.top);
    context.lineTo(x, CLOUD_HEIGHT - CLOUD_MARGIN.bottom);
    context.stroke();
    context.fillText(String(Number(tick.toFixed(2))), x, CLOUD_HEIGHT - CLOUD_MARGIN.bottom + 15);
  }
  context.textAlign = "right";
  for (const tick of ticksOf(view.y0, view.y1)) {
    const y = project.y(tick);
    context.beginPath();
    context.moveTo(CLOUD_MARGIN.left, y);
    context.lineTo(width - CLOUD_MARGIN.right, y);
    context.stroke();
    context.fillText(String(Number(tick.toFixed(2))), CLOUD_MARGIN.left - 6, y + 4);
  }

  context.save();
  context.beginPath();
  context.rect(
    CLOUD_MARGIN.left,
    CLOUD_MARGIN.top,
    width - CLOUD_MARGIN.left - CLOUD_MARGIN.right,
    CLOUD_HEIGHT - CLOUD_MARGIN.top - CLOUD_MARGIN.bottom
  );
  context.clip();
  const shapes = inView <= SHAPE_LIMIT;
  context.globalAlpha = shapes ? 1 : inView > 60_000 ? 0.35 : 0.6;
  for (let group = 0; group < colours.length; group += 1) {
    context.fillStyle = colours[group];
    context.strokeStyle = colours[group];
    const shape = chartSeriesStyle(group).marker;
    for (let index = 0; index < cloud.size; index += 1) {
      if (cloud.cluster[index] !== group) continue;
      const px = cloud.xs[index];
      const py = cloud.ys[index];
      if (px < view.x0 || px > view.x1 || py < view.y0 || py > view.y1) continue;
      if (shapes) marker(context, shape, project.x(px), project.y(py));
      else context.fillRect(project.x(px), project.y(py), 1.4, 1.4);
    }
  }
  context.restore();
};

const forcedColours = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(forced-colors: active)").matches;

const CloudLab = () => {
  const frame = useRef<HTMLDivElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const timing = useRef<HTMLParagraphElement>(null);
  const pending = useRef<number | null>(null);
  const drag = useRef<{ x: number; y: number; view: Viewport; moved: boolean } | null>(null);
  const quiet = useRef<number | undefined>(undefined);
  const width = useChartWidth(frame);
  const theme = useResolvedTheme();
  const [size, setSize] = useState<CloudSize>(CLOUD_DEFAULTS.size);
  const [renderer, setRenderer] = useState<CloudRenderer>("canvas");
  const [view, setView] = useState<Viewport>(FULL_VIEW);
  const [hover, setHover] = useState<number | null>(null);
  const [nearest, setNearest] = useState<string>("");

  const cloud = useMemo(() => createPointCloud(CLOUD_SEED, Number(size)), [size]);
  const index = useMemo(() => buildIndex(cloud), [cloud]);
  const clusters = useMemo(() => clusterSummary(cloud), [cloud]);
  const grid = useMemo(() => densityGrid(cloud, GRID_COLUMNS, GRID_ROWS), [cloud]);
  const inView = useMemo(() => countInView(cloud, view), [cloud, view]);
  const svg = renderer === "svg" && cloud.size <= SVG_LIMIT;
  const plotWidth = width - CLOUD_MARGIN.left - CLOUD_MARGIN.right;
  const plotHeight = CLOUD_HEIGHT - CLOUD_MARGIN.top - CLOUD_MARGIN.bottom;
  const project = useMemo(
    () => projectView(view, CLOUD_MARGIN.left, CLOUD_MARGIN.top, plotWidth, plotHeight),
    [view, plotWidth, plotHeight]
  );
  const zoom = CLOUD_COPY.zoom(zoomLevel(view));
  const full = view.x1 - view.x0 >= 100 && view.y1 - view.y0 >= 100;
  const viewText = CLOUD_COPY.view(inView, cloud.size, zoom);

  const report = (ms: number, points: number, kind: CloudRenderer) => {
    if (timing.current)
      timing.current.textContent = CLOUD_COPY.draw(ms, points, CLOUD_RENDERER_LABELS[kind]);
  };

  useEffect(() => {
    const element = canvas.current;
    if (svg || !element) return;
    const context = element.getContext("2d");
    if (!context) return;
    const ratio = window.devicePixelRatio || 1;
    element.width = Math.round(width * ratio);
    element.height = Math.round(CLOUD_HEIGHT * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const forced = forcedColours();
    const palette = canvasPalette(theme);
    const start = performance.now();
    drawScene(context, {
      cloud,
      view,
      project,
      width,
      inView,
      colours: forced ? CHART_CATEGORICAL[theme].map(() => "CanvasText") : CHART_CATEGORICAL[theme],
      ink: forced ? "CanvasText" : `rgb(${palette.muteRgb})`,
      rule: forced ? "GrayText" : palette.muteInk,
    });
    report(performance.now() - start, inView, "canvas");
  }, [svg, cloud, view, project, width, inView, theme]);

  useLayoutEffect(() => {
    if (!svg || pending.current === null) return;
    report(performance.now() - pending.current, inView, "svg");
    pending.current = null;
  });

  useEffect(() => () => window.clearTimeout(quiet.current), []);

  const change = (next: Viewport, say = false) => {
    pending.current = performance.now();
    setView(next);
    setHover(null);
    if (!say) return;
    window.clearTimeout(quiet.current);
    quiet.current = window.setTimeout(
      () =>
        announce(
          CLOUD_COPY.view(countInView(cloud, next), cloud.size, CLOUD_COPY.zoom(zoomLevel(next)))
        ),
      400
    );
  };

  useEffect(() => {
    const element = viewer.current;
    if (!element) return;
    const listener = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const box = element.getBoundingClientRect();
      const scale = box.width ? width / box.width : 1;
      const [cx, cy] = project.invert(
        (event.clientX - box.left) * scale,
        (event.clientY - box.top) * scale
      );
      change(zoomView(view, Math.exp(Math.max(-1, Math.min(1, event.deltaY / 200))), cx, cy));
    };
    element.addEventListener("wheel", listener, { passive: false });
    return () => element.removeEventListener("wheel", listener);
  });

  const centre = (): [number, number] => [(view.x0 + view.x1) / 2, (view.y0 + view.y1) / 2];

  const pointText = (point: number) =>
    CLOUD_COPY.nearest(CLUSTER_LABELS[cloud.cluster[point]], cloud.xs[point], cloud.ys[point]);

  const local = (event: PointerEvent<HTMLDivElement>): [number, number] => {
    const box = event.currentTarget.getBoundingClientRect();
    const scale = box.width ? width / box.width : 1;
    return [(event.clientX - box.left) * scale, (event.clientY - box.top) * scale];
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, view, moved: false };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (start) {
      const box = event.currentTarget.getBoundingClientRect();
      const dx = (event.clientX - start.x) / ((box.width * plotWidth) / width || 1);
      const dy = (event.clientY - start.y) / ((box.height * plotHeight) / CLOUD_HEIGHT || 1);
      if (Math.abs(dx) + Math.abs(dy) > 0.002) start.moved = true;
      change(panView(start.view, -dx, dy));
      return;
    }
    const [px, py] = local(event);
    const [x, y] = project.invert(px, py);
    const radius = (HOVER_RADIUS * (view.x1 - view.x0)) / plotWidth;
    setHover(nearestPoint(index, x, y, radius));
  };

  const onPointerUp = () => {
    if (drag.current?.moved) change(view, true);
    drag.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Ctrl, Cmd and Alt combinations belong to the browser: Ctrl/Cmd with +, − and 0 is page zoom.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const [cx, cy] = centre();
    const steps: Record<string, () => Viewport> = {
      ArrowLeft: () => panView(view, -KEY_PAN, 0),
      ArrowRight: () => panView(view, KEY_PAN, 0),
      ArrowUp: () => panView(view, 0, KEY_PAN),
      ArrowDown: () => panView(view, 0, -KEY_PAN),
      "+": () => zoomView(view, KEY_ZOOM, cx, cy),
      "=": () => zoomView(view, KEY_ZOOM, cx, cy),
      "-": () => zoomView(view, 1 / KEY_ZOOM, cx, cy),
      "0": () => FULL_VIEW,
    };
    if (event.key === "Enter") {
      event.preventDefault();
      const point = nearestPoint(index, cx, cy, (view.x1 - view.x0) / 2);
      const text = point === null ? CLOUD_COPY.noNearest : pointText(point);
      setNearest(text);
      announce(text);
      return;
    }
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    change(step(), true);
  };

  const hovered = hover !== null ? pointText(hover) : "";

  return (
    <CloudView
      total={cloud.size}
      clusters={clusters}
      controls={
        <div className={styles.controlRow}>
          <SegmentedControl
            legend={CLOUD_COPY.size}
            name="cloud-size"
            value={size}
            options={CLOUD_SIZES.map((value) => ({ value, label: CLOUD_SIZE_LABELS[value] }))}
            onChange={(next) => {
              pending.current = performance.now();
              setSize(next);
              setHover(null);
              setNearest("");
              const nextCloud = createPointCloud(CLOUD_SEED, Number(next));
              announce(CLOUD_COPY.view(countInView(nextCloud, view), nextCloud.size, zoom));
            }}
          />
          {Number(size) <= SVG_LIMIT ? (
            <SegmentedControl
              legend={CLOUD_COPY.renderer}
              name="cloud-renderer"
              value={renderer}
              options={CLOUD_RENDERERS.map((value) => ({
                value,
                label: CLOUD_RENDERER_LABELS[value],
              }))}
              onChange={(next) => {
                pending.current = performance.now();
                setRenderer(next);
              }}
            />
          ) : (
            <p className={styles.mute}>{CLOUD_COPY.svgLimit}</p>
          )}
          <div className={styles.buttonRow}>
            <Button size="sm" onClick={() => change(zoomView(view, KEY_ZOOM, ...centre()), true)}>
              {CLOUD_COPY.zoomIn}
            </Button>
            <Button
              size="sm"
              disabled={full}
              onClick={() => change(zoomView(view, 1 / KEY_ZOOM, ...centre()), true)}
            >
              {CLOUD_COPY.zoomOut}
            </Button>
            <Button size="sm" disabled={full} onClick={() => change(FULL_VIEW, true)}>
              {CLOUD_COPY.reset}
            </Button>
          </div>
        </div>
      }
      readout={
        <div className={styles.readout}>
          <p>{viewText}</p>
          <p ref={timing} />
          <p>{hovered || nearest}</p>
        </div>
      }
      tableActions={
        <CsvActions
          header={CLOUD_COPY.csvHeader}
          rows={densityCsv(grid)}
          filename={CLOUD_COPY.fileName}
        />
      }
    >
      <p id="canvas-scatter-keys" className={styles.mute}>
        {CLOUD_COPY.keys}
      </p>
      <div ref={frame} className={styles.plot}>
        <div
          ref={viewer}
          className={styles.viewer}
          role="application"
          aria-label={CLOUD_COPY.viewer}
          aria-describedby="canvas-scatter-keys canvas-scatter-summary"
          aria-roledescription={CLOUD_COPY.viewer}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onPointerLeave={() => setHover(null)}
        >
          {svg ? (
            <svg
              className={styles.canvas}
              viewBox={`0 0 ${width} ${CLOUD_HEIGHT}`}
              aria-hidden="true"
              focusable="false"
            >
              <clipPath id="canvas-scatter-clip">
                <rect
                  x={CLOUD_MARGIN.left}
                  y={CLOUD_MARGIN.top}
                  width={plotWidth}
                  height={plotHeight}
                />
              </clipPath>
              <g clipPath="url(#canvas-scatter-clip)">
                {Array.from({ length: cloud.size }, (_, point) => {
                  const x = cloud.xs[point];
                  const y = cloud.ys[point];
                  if (x < view.x0 || x > view.x1 || y < view.y0 || y > view.y1) return null;
                  return (
                    <circle
                      key={point}
                      className={`${styles.cloudPoint} ${styles[`cloud${cloud.cluster[point]}` as "cloud0"]}`}
                      cx={project.x(x)}
                      cy={project.y(y)}
                      r={2}
                    />
                  );
                })}
              </g>
            </svg>
          ) : (
            <canvas
              ref={canvas}
              className={styles.canvas}
              style={{ aspectRatio: `${width} / ${CLOUD_HEIGHT}` }}
              aria-hidden="true"
            />
          )}
          {hover !== null ? (
            <span
              className={styles.cloudHover}
              aria-hidden="true"
              style={{
                left: `${(project.x(cloud.xs[hover]) / width) * 100}%`,
                top: `${(project.y(cloud.ys[hover]) / CLOUD_HEIGHT) * 100}%`,
              }}
            />
          ) : null}
        </div>
      </div>
    </CloudView>
  );
};

export default CloudLab;
