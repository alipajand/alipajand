import type { CSSProperties } from "react";

import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { DIAGRAM_TABLE_SUMMARY } from "data/architectureLab/lab";
import styles from "features/playground/architecture/viz/Viz.module.css";

/** solid: the outcome that counts. outline: work that happened but was thrown away. hatched: waiting. dashed: cut short. */
export type BarTone = "solid" | "outline" | "hatched" | "dashed";

export interface TimelineBar {
  start: number;
  end: number;
  tone: BarTone;
  label: string;
}

export interface TimelineRow {
  id: string;
  label: string;
  bars: readonly TimelineBar[];
}

export interface TimelineMark {
  at: number;
  label: string;
}

export interface TimelineProps {
  caption: string;
  rows: readonly TimelineRow[];
  /** The end of the time axis; bars past it are clipped. */
  end: number;
  /** Labelled points in time, such as "content visible". */
  marks?: readonly TimelineMark[];
  /** The playback position; later bars are drawn faint. */
  cursor?: number | null;
  legend: readonly { tone: BarTone; label: string }[];
  headers: { row: string; bar: string; start: string; end: string };
  format: (ms: number) => string;
  tickCount?: number;
}

const percent = (value: number, end: number) =>
  `${Math.min(100, Math.max(0, (value / end) * 100))}%`;

/**
 * A horizontal timeline in HTML rather than SVG, so labels keep their size on a phone. The
 * drawing is hidden from screen readers; the same data is in the table under it.
 */
export const Timeline = ({
  caption,
  rows,
  end,
  marks = [],
  cursor = null,
  legend,
  headers,
  format,
  tickCount = 4,
}: TimelineProps) => {
  const safeEnd = Math.max(end, 1);
  const overlays = (
    <>
      {marks.map((mark, index) => (
        <span
          key={`mark-${index}`}
          className={styles.mark}
          style={{ "--at": percent(mark.at, safeEnd) } as CSSProperties}
        />
      ))}
      {cursor !== null ? (
        <span
          className={styles.cursor}
          style={{ "--at": percent(cursor, safeEnd) } as CSSProperties}
        />
      ) : null}
    </>
  );
  const ticks = Array.from({ length: tickCount + 1 }, (_, index) => (safeEnd / tickCount) * index);
  return (
    <figure className={styles.timeline}>
      <figcaption className={styles.caption}>{caption}</figcaption>
      <div className={styles.timelineChart} aria-hidden="true">
        {rows.map((row) => (
          <div key={row.id} className={styles.timelineRow}>
            <span className={styles.timelineLabel}>{row.label}</span>
            <span className={styles.timelineTrack}>
              {row.bars.map((bar, index) => (
                <span
                  key={index}
                  className={styles.bar}
                  data-tone={bar.tone}
                  data-future={cursor !== null && bar.start > cursor ? "" : undefined}
                  style={
                    {
                      "--start": percent(bar.start, safeEnd),
                      "--width": percent(Math.max(bar.end - bar.start, safeEnd / 200), safeEnd),
                    } as CSSProperties
                  }
                />
              ))}
              {overlays}
            </span>
          </div>
        ))}
        <div className={styles.timelineAxis}>
          <span />
          <span className={styles.timelineTicks}>
            {ticks.map((tick, index) => (
              <span key={index} style={{ "--at": percent(tick, safeEnd) } as CSSProperties}>
                {format(tick)}
              </span>
            ))}
          </span>
        </div>
      </div>
      <ul className={styles.legend}>
        {legend.map((item) => (
          <li key={item.tone}>
            <span className={styles.swatch} data-tone={item.tone} aria-hidden="true" />
            {item.label}
          </li>
        ))}
        {marks.map((mark, index) => (
          <li key={`mark-${index}`}>
            <span className={styles.markSwatch} aria-hidden="true" />
            {`${mark.label}: ${format(mark.at)}`}
          </li>
        ))}
      </ul>
      <Disclosure summary={DIAGRAM_TABLE_SUMMARY} className={styles.alternative}>
        <div className={styles.tableScroll} role="region" aria-label={caption} tabIndex={0}>
          <table className={styles.table}>
            <caption className={styles.srCaption}>{caption}</caption>
            <thead>
              <tr>
                <th scope="col">{headers.row}</th>
                <th scope="col">{headers.bar}</th>
                <th scope="col">{headers.start}</th>
                <th scope="col">{headers.end}</th>
              </tr>
            </thead>
            <tbody>
              {rows.flatMap((row) =>
                row.bars.map((bar, index) => (
                  <tr key={`${row.id}-${index}`}>
                    <th scope="row">{row.label}</th>
                    <td>{bar.label}</td>
                    <td>{format(bar.start)}</td>
                    <td>{format(bar.end)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Disclosure>
    </figure>
  );
};
