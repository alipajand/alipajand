"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { Button } from "components/hairline/Button/Button";
import { Checkbox } from "components/hairline/Checkbox/Checkbox";
import { announce } from "components/lab/announcer";
import { COMMON } from "data/visualizationLab/lab";
import { sliderStep } from "features/playground/visualization/model/explore";
import styles from "features/playground/visualization/Visualization.module.css";
import { LegendSwatch } from "features/playground/visualization/viz/figure";
import { type CsvValue, toCsv } from "utils/csv";

export const fractionOf = (event: PointerEvent<HTMLElement>): { x: number; y: number } => {
  const box = event.currentTarget.getBoundingClientRect();
  return {
    x: box.width ? (event.clientX - box.left) / box.width : 0,
    y: box.height ? (event.clientY - box.top) / box.height : 0,
  };
};

interface SeriesCursorProps {
  /** The accessible name, such as "Explore income and expenses by month". */
  label: string;
  index: number | null;
  length: number;
  /** What a screen reader hears at each step: the x value and every series' value. */
  valueText: (index: number) => string;
  onMove: (index: number | null) => void;
  /** The data index under a horizontal position, as a fraction of the plot's width. */
  indexAt: (fraction: number) => number;
  style: CSSProperties;
  onWheel?: (event: React.WheelEvent<HTMLDivElement>) => void;
  onPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  className?: string;
  children?: ReactNode;
  ref?: Ref<HTMLDivElement>;
}

/**
 * The keyboard and pointer explorer for ordered data, built as an ARIA slider over the plot:
 * screen readers announce aria-valuetext on every step without a live region, the arrow keys
 * pass through browse mode because a slider is a widget, and the whole plot is the target, so
 * it is far larger than 24 pixels. The pointer moves the same cursor.
 */
export const SeriesCursor = ({
  label,
  index,
  length,
  valueText,
  onMove,
  indexAt,
  style,
  onWheel,
  onPointerDown,
  className,
  children,
  ref,
}: SeriesCursorProps) => {
  const hint = useId();
  const current = index ?? Math.max(0, length - 1);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next = sliderStep(event.key, current, length);
    if (next === null) return;
    event.preventDefault();
    onMove(next);
  };
  if (length === 0) return null;
  return (
    <>
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-describedby={hint}
        aria-valuemin={0}
        aria-valuemax={length - 1}
        aria-valuenow={current}
        aria-valuetext={valueText(current)}
        aria-orientation="horizontal"
        className={className ? `${styles.cursor} ${className}` : styles.cursor}
        style={style}
        onKeyDown={onKeyDown}
        onFocus={() => onMove(current)}
        onBlur={() => onMove(null)}
        onPointerMove={(event) => onMove(indexAt(fractionOf(event).x))}
        onPointerDown={(event) => {
          onMove(indexAt(fractionOf(event).x));
          onPointerDown?.(event);
        }}
        onPointerLeave={(event) => {
          if (document.activeElement !== event.currentTarget) onMove(null);
        }}
        onWheel={onWheel}
      >
        {children}
      </div>
      <span id={hint} hidden>
        {COMMON.exploreHint}
      </span>
    </>
  );
};

/**
 * The visual readout next to the cursor. Hidden from assistive technology, which hears the same
 * values through the explorer.
 */
export const Tooltip = ({
  x,
  y = 0,
  lines,
  style,
}: {
  /** Fractions of the plot area. */
  x: number;
  y?: number;
  lines: readonly string[];
  style: CSSProperties;
}) => (
  <div className={styles.tooltipLayer} style={style} aria-hidden="true">
    <div
      className={styles.tooltip}
      data-side={x > 0.55 ? "left" : "right"}
      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
    >
      {lines.map((line, index) => (
        <span key={index}>{line}</span>
      ))}
    </div>
  </div>
);

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export interface FractionRange {
  from: number;
  to: number;
}

interface RangeBrushProps {
  /** The selection as fractions of the brush area, from left to right. */
  range: FractionRange;
  style: CSSProperties;
  /** Names the drawing under the brush, such as "Overview of the whole series". */
  label: string;
  startLabel: string;
  endLabel: string;
  /** The value a handle reads out, such as a date, for a fraction of the area. */
  valueText: (fraction: number) => string;
  /** One arrow-key step, as a fraction of the area. */
  step: number;
  minSpan: number;
  onChange: (range: FractionRange) => void;
  /**
   * A drag has finished: the moment to announce the result. Key presses need no announcement,
   * since the handle's value text is read on every step.
   */
  onCommit?: (range: FractionRange) => void;
}

type DragMode = "start" | "end" | "move" | "new";

/**
 * A one-dimensional brush. Each edge is an ARIA slider with a 24-pixel target, so the range can
 * be set exactly from the keyboard; the pointer can also drag the selection, drag an edge, or
 * draw a new range anywhere on the area. Vertical touch movement still scrolls the page.
 */
export const RangeBrush = ({
  range,
  style,
  label,
  startLabel,
  endLabel,
  valueText,
  step,
  minSpan,
  onChange,
  onCommit,
}: RangeBrushProps) => {
  const area = useRef<HTMLDivElement>(null);
  const latest = useRef(range);
  useEffect(() => {
    latest.current = range;
  });

  const drag = (event: PointerEvent<HTMLElement>, mode: DragMode) => {
    const box = area.current?.getBoundingClientRect();
    if (!box?.width || event.button !== 0) return;
    event.stopPropagation();
    const target = event.currentTarget;
    target.setPointerCapture?.(event.pointerId);
    const at = (clientX: number) => clamp((clientX - box.left) / box.width, 0, 1);
    const origin = at(event.clientX);
    const initial = latest.current;
    const next = (position: number): FractionRange | null => {
      if (mode === "start")
        return { from: clamp(position, 0, initial.to - minSpan), to: initial.to };
      if (mode === "end")
        return { from: initial.from, to: clamp(position, initial.from + minSpan, 1) };
      if (mode === "move") {
        const span = initial.to - initial.from;
        const from = clamp(initial.from + position - origin, 0, 1 - span);
        return { from, to: from + span };
      }
      const low = Math.min(origin, position);
      const high = Math.max(origin, position);
      return high - low >= minSpan ? { from: low, to: high } : null;
    };
    const move = (pointer: globalThis.PointerEvent) => {
      const updated = next(at(pointer.clientX));
      if (!updated) return;
      latest.current = updated;
      onChange(updated);
    };
    const up = () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
      onCommit?.(latest.current);
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", up);
    target.addEventListener("pointercancel", up);
  };

  const onKey = (edge: "start" | "end") => (event: KeyboardEvent<HTMLDivElement>) => {
    const value = edge === "start" ? range.from : range.to;
    const low = edge === "start" ? 0 : range.from + minSpan;
    const high = edge === "start" ? range.to - minSpan : 1;
    const page = step * 10;
    const next = {
      ArrowLeft: value - step,
      ArrowDown: value - step,
      ArrowRight: value + step,
      ArrowUp: value + step,
      PageDown: value - page,
      PageUp: value + page,
      Home: low,
      End: high,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const clamped = clamp(next, low, high);
    const updated =
      edge === "start" ? { from: clamped, to: range.to } : { from: range.from, to: clamped };
    onChange(updated);
  };

  const handle = (edge: "start" | "end") => {
    const value = edge === "start" ? range.from : range.to;
    return (
      <div
        role="slider"
        tabIndex={0}
        className={styles.brushHandle}
        style={{ left: `${value * 100}%` }}
        aria-label={edge === "start" ? startLabel : endLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value * 100)}
        aria-valuetext={valueText(value)}
        aria-orientation="horizontal"
        onKeyDown={onKey(edge)}
        onPointerDown={(event) => drag(event, edge)}
      />
    );
  };

  return (
    <div
      ref={area}
      className={styles.brushArea}
      style={style}
      role="group"
      aria-label={label}
      onPointerDown={(event) => drag(event, "new")}
    >
      <div
        className={styles.brushSelection}
        style={{ left: `${range.from * 100}%`, width: `${(range.to - range.from) * 100}%` }}
        onPointerDown={(event) => drag(event, "move")}
      />
      {handle("start")}
      {handle("end")}
    </div>
  );
};

const download = (text: string, filename: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Revoking at once can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const CsvActions = ({
  header,
  rows,
  filename,
}: {
  header: readonly string[];
  rows: readonly (readonly CsvValue[])[];
  filename: string;
}) => {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const text = () => toCsv(header, rows);
  return (
    <div className={styles.buttonRow}>
      <Button
        size="sm"
        onClick={() => {
          if (!navigator.clipboard?.writeText) {
            announce(COMMON.copyFailed);
            return;
          }
          navigator.clipboard.writeText(text()).then(
            () => {
              setCopied(true);
              window.clearTimeout(timer.current);
              timer.current = window.setTimeout(() => setCopied(false), 1600);
              announce(COMMON.copiedAnnouncement(rows.length));
            },
            () => announce(COMMON.copyFailed)
          );
        }}
      >
        {copied ? COMMON.copied : COMMON.copyCsv}
      </Button>
      <Button size="sm" variant="quiet" onClick={() => download(text(), filename)}>
        {COMMON.downloadCsv}
      </Button>
    </div>
  );
};

export interface ToggleItem<K extends string> {
  key: K;
  label: string;
  index: number;
}

/** Series visibility as checkboxes; each label carries the series' swatch. */
export const SeriesToggles = <K extends string>({
  legend,
  items,
  visible,
  onChange,
  kind,
  prefix,
  disabled = false,
}: {
  legend: string;
  items: readonly ToggleItem<K>[];
  visible: Record<K, boolean>;
  onChange: (key: K, on: boolean) => void;
  kind: "line" | "area" | "bar";
  prefix?: string;
  disabled?: boolean;
}) => (
  <fieldset className={styles.toggles}>
    <legend className={styles.controlLegend}>{legend}</legend>
    <div className={styles.toggleList}>
      {items.map((item) => (
        <Checkbox
          key={item.key}
          checked={visible[item.key]}
          disabled={disabled}
          onChange={(event) => onChange(item.key, event.currentTarget.checked)}
          label={
            <span className={styles.toggleLabel}>
              <LegendSwatch index={item.index} kind={kind} prefix={prefix} />
              {item.label}
            </span>
          }
        />
      ))}
    </div>
  </fieldset>
);
