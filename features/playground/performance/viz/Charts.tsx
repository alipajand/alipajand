import type { CSSProperties } from "react";

import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { CHART_TABLE_SUMMARY, formatMs } from "data/performanceLab/lab";
import { LONG_FRAME_MS } from "features/playground/performance/model/frames";
import type { Bin } from "features/playground/performance/model/stats";
import styles from "features/playground/performance/Performance.module.css";
import { TableScroll } from "features/playground/performance/viz/Tables";
import { chartSeriesStyle } from "utils/theme/palette";

const WIDTH = 640;

export const Histogram = ({
  id,
  caption,
  bins,
  headers,
}: {
  id: string;
  caption: string;
  bins: readonly Bin[];
  headers: { range: string; count: string };
}) => {
  const height = 120;
  const max = Math.max(1, ...bins.map((bin) => bin.count));
  const width = WIDTH / Math.max(1, bins.length);
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.figureCaption}>{caption}</figcaption>
      <svg
        className={styles.chart}
        viewBox={`0 0 ${WIDTH} ${height + 18}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <line className={styles.axis} x1={0} x2={WIDTH} y1={height} y2={height} />
        {bins.map((bin, index) => {
          const barHeight = (bin.count / max) * (height - 4);
          return (
            <rect
              key={index}
              className={styles.histogramBar}
              x={index * width + 1}
              y={height - barHeight}
              width={Math.max(1, width - 2)}
              height={barHeight}
            />
          );
        })}
      </svg>
      <div className={styles.chartEnds} aria-hidden="true">
        <span>{bins.length ? formatMs(bins[0].start) : ""}</span>
        <span>{bins.length ? formatMs(bins[bins.length - 1].end) : ""}</span>
      </div>
      <Disclosure summary={CHART_TABLE_SUMMARY} className={styles.alternative}>
        <TableScroll caption={caption} captionId={`${id}-table`}>
          <thead>
            <tr>
              <th scope="col">{headers.range}</th>
              <th scope="col">{headers.count}</th>
            </tr>
          </thead>
          <tbody>
            {bins.map((bin, index) => (
              <tr key={index}>
                <th scope="row" className={styles.number}>
                  {`${formatMs(bin.start)} – ${formatMs(bin.end)}`}
                </th>
                <td className={styles.number}>{bin.count}</td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
      </Disclosure>
    </figure>
  );
};

/**
 * One bar per frame, as tall as the frame took. The dashed line is the display's refresh
 * interval, the solid one 50 ms; bars past the top are clipped and marked.
 */
export const FrameChart = ({
  id,
  caption,
  intervals,
  refreshMs,
  refreshLabel,
  headers,
}: {
  id: string;
  caption: string;
  headers: { frame: string; interval: string };
  intervals: readonly number[];
  refreshMs: number | null;
  refreshLabel: string;
}) => {
  const height = 140;
  const ceiling = 100;
  const y = (ms: number) => height - (Math.min(ms, ceiling) / ceiling) * height;
  const width = WIDTH / Math.max(1, intervals.length);
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.figureCaption}>{caption}</figcaption>
      <svg
        className={styles.chart}
        viewBox={`0 0 ${WIDTH} ${height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {intervals.map((interval, index) => (
          <rect
            key={index}
            className={interval > LONG_FRAME_MS ? styles.frameLong : styles.frameBar}
            x={index * width}
            y={y(interval)}
            width={Math.max(0.6, width - 0.6)}
            height={height - y(interval)}
          />
        ))}
        {refreshMs ? (
          <line
            className={styles.refreshLine}
            x1={0}
            x2={WIDTH}
            y1={y(refreshMs)}
            y2={y(refreshMs)}
          />
        ) : null}
        <line
          className={styles.limitLine}
          x1={0}
          x2={WIDTH}
          y1={y(LONG_FRAME_MS)}
          y2={y(LONG_FRAME_MS)}
        />
      </svg>
      <ul className={styles.legend}>
        <li>
          <span className={styles.swatchRefresh} aria-hidden="true" />
          {refreshLabel}
        </li>
        <li>
          <span className={styles.swatchLimit} aria-hidden="true" />
          {`${LONG_FRAME_MS} ms`}
        </li>
      </ul>
      <Disclosure summary={CHART_TABLE_SUMMARY} className={styles.alternative}>
        <TableScroll caption={caption} captionId={`${id}-table`}>
          <thead>
            <tr>
              <th scope="col">{headers.frame}</th>
              <th scope="col">{headers.interval}</th>
            </tr>
          </thead>
          <tbody>
            {intervals.map((interval, index) => (
              <tr key={index}>
                <th scope="row" className={styles.number}>
                  {index + 1}
                </th>
                <td className={styles.number}>{formatMs(interval)}</td>
              </tr>
            ))}
          </tbody>
        </TableScroll>
      </Disclosure>
    </figure>
  );
};

export interface LineSeries {
  label: string;
  points: readonly { x: number; y: number }[];
}

const MARKERS = {
  circle: (x: number, y: number) => <circle cx={x} cy={y} r={3.5} />,
  square: (x: number, y: number) => <rect x={x - 3} y={y - 3} width={6} height={6} />,
  triangle: (x: number, y: number) => (
    <polygon points={`${x},${y - 4} ${x - 4},${y + 3} ${x + 4},${y + 3}`} />
  ),
  diamond: (x: number, y: number) => (
    <polygon points={`${x},${y - 4} ${x + 4},${y} ${x},${y + 4} ${x - 4},${y}`} />
  ),
};

/**
 * Lines on shared axes, told apart by dash pattern and marker as well as shade, so the legend
 * works in greyscale. The log scale starts at 1 so zero values sit on the axis.
 */
export const LineChart = ({
  id,
  caption,
  series,
  axis,
  formatX,
  formatY,
  log = false,
}: {
  id: string;
  caption: string;
  series: readonly LineSeries[];
  axis: { x: string; y: string };
  formatX: (value: number) => string;
  formatY: (value: number) => string;
  log?: boolean;
}) => {
  const height = 220;
  const pad = { left: 8, right: 8, top: 12, bottom: 8 };
  const xs = series.flatMap((line) => line.points.map((point) => point.x));
  const ys = series.flatMap((line) => line.points.map((point) => point.y));
  const xMin = Math.min(...xs, 0);
  const xMax = Math.max(...xs, 1);
  const yMax = Math.max(...ys, 1);
  const scaleY = (value: number) => {
    const share = log
      ? Math.log10(Math.max(1, value)) / Math.log10(Math.max(10, yMax))
      : value / yMax;
    return pad.top + (1 - share) * (height - pad.top - pad.bottom);
  };
  const scaleX = (value: number) =>
    pad.left + ((value - xMin) / Math.max(1, xMax - xMin)) * (WIDTH - pad.left - pad.right);
  const xValues = [...new Set(xs)].sort((a, b) => a - b);
  return (
    <figure className={styles.figure}>
      <figcaption className={styles.figureCaption}>{caption}</figcaption>
      <div className={styles.lineChart}>
        <span className={styles.axisLabel}>{`${axis.y}: 0 to ${formatY(yMax)}`}</span>
        <svg className={styles.chart} viewBox={`0 0 ${WIDTH} ${height}`} aria-hidden="true">
          <line
            className={styles.axis}
            x1={pad.left}
            x2={WIDTH - pad.right}
            y1={height - pad.bottom}
            y2={height - pad.bottom}
          />
          {series.map((line, index) => {
            const style = chartSeriesStyle(index);
            const Marker = MARKERS[style.marker];
            const path = line.points
              .map((point, i) => `${i ? "L" : "M"}${scaleX(point.x)},${scaleY(point.y)}`)
              .join(" ");
            const step = Math.max(1, Math.ceil(line.points.length / 8));
            return (
              <g
                key={line.label}
                style={{ "--series": `var(${style.token})` } as CSSProperties}
                className={styles.series}
              >
                <path d={path} strokeDasharray={style.dash === "none" ? undefined : style.dash} />
                {line.points
                  .filter((_, i) => i % step === 0 || i === line.points.length - 1)
                  .map((point, i) => (
                    <g key={i} className={styles.marker}>
                      {Marker(scaleX(point.x), scaleY(point.y))}
                    </g>
                  ))}
              </g>
            );
          })}
        </svg>
        <div className={styles.chartEnds} aria-hidden="true">
          <span>{formatX(xMin)}</span>
          <span>{`${axis.x}: ${formatX(xMax)}`}</span>
        </div>
      </div>
      <ul className={styles.legend}>
        {series.map((line, index) => (
          <li key={line.label}>
            <svg className={styles.legendSwatch} viewBox="0 0 24 10" aria-hidden="true">
              <g
                className={styles.series}
                style={{ "--series": `var(${chartSeriesStyle(index).token})` } as CSSProperties}
              >
                <path
                  d="M0,5 L24,5"
                  strokeDasharray={
                    chartSeriesStyle(index).dash === "none"
                      ? undefined
                      : chartSeriesStyle(index).dash
                  }
                />
                <g className={styles.marker}>{MARKERS[chartSeriesStyle(index).marker](12, 5)}</g>
              </g>
            </svg>
            {line.label}
          </li>
        ))}
      </ul>
      <Disclosure summary={CHART_TABLE_SUMMARY} className={styles.alternative}>
        <TableScroll caption={caption} captionId={`${id}-table`}>
          <thead>
            <tr>
              <th scope="col">{axis.x}</th>
              {series.map((line) => (
                <th key={line.label} scope="col">
                  {line.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {xValues.map((x) => (
              <tr key={x}>
                <th scope="row" className={styles.number}>
                  {formatX(x)}
                </th>
                {series.map((line) => {
                  const point = line.points.find((candidate) => candidate.x === x);
                  return (
                    <td key={line.label} className={styles.number}>
                      {point ? formatY(point.y) : "–"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </TableScroll>
      </Disclosure>
    </figure>
  );
};
