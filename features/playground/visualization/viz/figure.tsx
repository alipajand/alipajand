import type { CSSProperties, ReactNode } from "react";

import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { COMMON, META_LABELS } from "data/visualizationLab/lab";
import styles from "features/playground/visualization/Visualization.module.css";
import { chartSeriesStyle } from "utils/theme/palette";

export interface ChartMeta {
  source: string;
  units: string;
  range: string;
  aggregation: string;
  limitations: string;
}

export interface Margin {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface ChartFigureProps {
  id: string;
  title: string;
  /** A sentence or two generated from the data: what a sighted reader takes from the chart. */
  summary: string;
  meta: ChartMeta;
  legend?: ReactNode;
  /** The drawing. */
  children: ReactNode;
  /** The same data as a table, inside a disclosure so the page stays short. */
  table: ReactNode;
  tableActions?: ReactNode;
}

/**
 * The frame every chart shares: a title and a generated summary that name and describe the
 * drawing, the legend, the drawing, what the data is and is not, and the data as a table.
 */
export const ChartFigure = ({
  id,
  title,
  summary,
  meta,
  legend,
  children,
  table,
  tableActions,
}: ChartFigureProps) => (
  <figure className={styles.figure} aria-labelledby={`${id}-title`}>
    <figcaption id={`${id}-title`} className={styles.figureTitle}>
      {title}
    </figcaption>
    <p id={`${id}-summary`} className={styles.figureSummary}>
      {summary}
    </p>
    {legend}
    {children}
    <dl className={styles.meta}>
      {(Object.keys(META_LABELS) as (keyof ChartMeta)[]).map((key) => (
        <div key={key}>
          <dt>{META_LABELS[key]}</dt>
          <dd>{meta[key]}</dd>
        </div>
      ))}
    </dl>
    <Disclosure summary={COMMON.table} className={styles.alternative}>
      <div className={styles.tableBlock}>
        {tableActions}
        {table}
      </div>
    </Disclosure>
  </figure>
);

interface PlotProps {
  id: string;
  width: number;
  height: number;
  children: ReactNode;
  /** HTML layered over the drawing: the keyboard explorer and the tooltip. */
  overlay?: ReactNode;
  className?: string;
}

/**
 * The drawing as one image to assistive technology, named by the figure's title and described
 * by its summary. Nothing inside it is focusable; exploring happens in the overlay.
 */
export const Plot = ({ id, width, height, children, overlay, className }: PlotProps) => (
  <div className={className ? `${styles.plot} ${className}` : styles.plot}>
    <svg
      className={styles.svg}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-summary`}
      focusable="false"
    >
      {children}
    </svg>
    {overlay}
  </div>
);

/** Positions an HTML overlay over the plot area, in percentages so it follows the drawing's scale. */
export const plotAreaStyle = (width: number, height: number, margin: Margin): CSSProperties => ({
  left: `${(margin.left / width) * 100}%`,
  top: `${(margin.top / height) * 100}%`,
  width: `${((width - margin.left - margin.right) / width) * 100}%`,
  height: `${((height - margin.top - margin.bottom) / height) * 100}%`,
});

export interface Tick {
  value: number;
  position: number;
  label: string;
}

export const AxisBottom = ({
  ticks,
  y,
  x0,
  x1,
  label,
}: {
  ticks: readonly Tick[];
  y: number;
  x0: number;
  x1: number;
  label?: string;
}) => (
  <g className={styles.axis} aria-hidden="true">
    <line x1={x0} x2={x1} y1={y} y2={y} className={styles.axisLine} />
    {ticks.map((tick) => (
      <g key={tick.value} transform={`translate(${tick.position},${y})`}>
        <line y2={5} className={styles.axisLine} />
        <text y={18} textAnchor="middle">
          {tick.label}
        </text>
      </g>
    ))}
    {label ? (
      <text x={x1} y={y + 34} textAnchor="end" className={styles.axisLabel}>
        {label}
      </text>
    ) : null}
  </g>
);

export const AxisLeft = ({
  ticks,
  x,
  gridTo,
  label,
  labelInset = 40,
}: {
  ticks: readonly Tick[];
  x: number;
  /** Draws gridlines across to this x. */
  gridTo?: number;
  /** Set above the tick labels, starting `labelInset` pixels left of the axis. */
  label?: string;
  labelInset?: number;
}) => (
  <g className={styles.axis} aria-hidden="true">
    {ticks.map((tick) => (
      <g key={tick.value} transform={`translate(0,${tick.position})`}>
        {gridTo !== undefined ? (
          <line
            x1={x}
            x2={gridTo}
            className={tick.value === 0 ? styles.zeroLine : styles.gridLine}
          />
        ) : null}
        <text x={x - 6} dy="0.32em" textAnchor="end">
          {tick.label}
        </text>
      </g>
    ))}
    {label ? (
      <text x={x - labelInset} y={-10} className={styles.axisLabel}>
        {label}
      </text>
    ) : null}
  </g>
);

const MARKER_SIZE = 4;

export const Marker = ({
  shape,
  x,
  y,
  size = MARKER_SIZE,
  className,
}: {
  shape: ReturnType<typeof chartSeriesStyle>["marker"];
  x: number;
  y: number;
  size?: number;
  className?: string;
}) => {
  switch (shape) {
    case "square":
      return (
        <rect className={className} x={x - size} y={y - size} width={size * 2} height={size * 2} />
      );
    case "triangle":
      return (
        <polygon
          className={className}
          points={`${x},${y - size - 1} ${x - size - 1},${y + size} ${x + size + 1},${y + size}`}
        />
      );
    case "diamond":
      return (
        <polygon
          className={className}
          points={`${x},${y - size - 1} ${x + size + 1},${y} ${x},${y + size + 1} ${x - size - 1},${y}`}
        />
      );
    default:
      return <circle className={className} cx={x} cy={y} r={size} />;
  }
};

/** CSS class for series `index`: its colour token from the chart palette. */
export const seriesClass = (index: number): string =>
  styles[`series${((index % 4) + 4) % 4}` as "series0"];

const PATTERNS = [
  null,
  { size: 6, path: "M0,6 L6,0" },
  { size: 6, path: "M0,3 H6 M3,0 V6" },
  { size: 5, path: "M2.5,2.5 m-1,0 a1,1 0 1,0 2,0 a1,1 0 1,0 -2,0" },
] as const;

/**
 * Fill patterns for areas, one per series, so stacked shapes differ in texture as well as
 * shade: solid, diagonal hatch, grid and dots. Ids are prefixed so two charts never share one.
 */
export const Hatches = ({ prefix }: { prefix: string }) => (
  <defs>
    {PATTERNS.map((pattern, index) =>
      pattern ? (
        <pattern
          key={index}
          id={`${prefix}-hatch-${index}`}
          width={pattern.size}
          height={pattern.size}
          patternUnits="userSpaceOnUse"
          className={seriesClass(index)}
        >
          <rect width={pattern.size} height={pattern.size} className={styles.hatchGround} />
          <path d={pattern.path} className={styles.hatchStroke} />
        </pattern>
      ) : null
    )}
  </defs>
);

export const hatchFill = (prefix: string, index: number): string | undefined => {
  const slot = ((index % 4) + 4) % 4;
  return slot === 0 ? undefined : `url(#${prefix}-hatch-${slot})`;
};

/** A legend swatch: the series' dash pattern with its marker, or its fill for areas. */
export const LegendSwatch = ({
  index,
  kind,
  prefix,
}: {
  index: number;
  kind: "line" | "area" | "bar";
  prefix?: string;
}) => {
  const style = chartSeriesStyle(index);
  return (
    <svg className={styles.swatch} viewBox="0 0 28 14" aria-hidden="true" focusable="false">
      {prefix ? <Hatches prefix={`${prefix}-swatch${index}`} /> : null}
      <g className={seriesClass(index)}>
        {kind === "line" ? (
          <>
            <line
              x1={1}
              x2={27}
              y1={7}
              y2={7}
              className={styles.seriesLine}
              strokeDasharray={style.dash === "none" ? undefined : style.dash}
            />
            <Marker shape={style.marker} x={14} y={7} size={3.5} className={styles.seriesMarker} />
          </>
        ) : (
          <rect
            x={3}
            y={1}
            width={22}
            height={12}
            className={styles.seriesFill}
            style={prefix ? { fill: hatchFill(`${prefix}-swatch${index}`, index) } : undefined}
          />
        )}
      </g>
    </svg>
  );
};

export interface LegendItem {
  label: string;
  index: number;
}

export const Legend = ({
  items,
  kind,
  prefix,
  label,
}: {
  items: readonly LegendItem[];
  kind: "line" | "area" | "bar";
  prefix?: string;
  label: string;
}) => (
  <ul className={styles.legend} aria-label={label}>
    {items.map((item) => (
      <li key={item.label}>
        <LegendSwatch index={item.index} kind={kind} prefix={prefix} />
        {item.label}
      </li>
    ))}
  </ul>
);

export interface TableColumn {
  header: string;
  numeric?: boolean;
}

/** The data behind a chart. The first column names each row. */
export const ChartTable = ({
  id,
  caption,
  columns,
  rows,
}: {
  id: string;
  caption: string;
  columns: readonly TableColumn[];
  rows: readonly (readonly (string | number)[])[];
}) => (
  <div className={styles.tableScroll} role="region" aria-labelledby={`${id}-caption`} tabIndex={0}>
    <table className={styles.table}>
      <caption id={`${id}-caption`} className={styles.caption}>
        {caption}
      </caption>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.header} scope="col" data-numeric={column.numeric ? "" : undefined}>
              {column.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={rowIndex}>
            {row.map((cell, index) =>
              index === 0 ? (
                <th key={index} scope="row">
                  {cell}
                </th>
              ) : (
                <td key={index} data-numeric={columns[index]?.numeric ? "" : undefined}>
                  {cell}
                </td>
              )
            )}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
