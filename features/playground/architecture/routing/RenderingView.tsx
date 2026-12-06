import { RENDERING_COPY, RENDERING_HOW, RENDERING_LABELS } from "data/architectureLab/routing";
import { formatMs } from "data/architectureLab/lab";
import styles from "features/playground/architecture/Architecture.module.css";
import type { RenderingTimeline } from "features/playground/architecture/model/rendering";
import { renderingEnd, visibleBars } from "features/playground/architecture/routing/rendering";
import { type BarTone, Timeline } from "features/playground/architecture/viz/Timeline";

const LEGEND = RENDERING_COPY.legend as readonly { tone: BarTone; label: string }[];

export const RenderingView = ({ timelines }: { timelines: readonly RenderingTimeline[] }) => {
  const end = renderingEnd(timelines);
  const headers = RENDERING_COPY.tableHeaders;
  return (
    <div className={styles.stack}>
      <Timeline
        caption={RENDERING_COPY.caption}
        rows={timelines.map((timeline) => ({
          id: timeline.strategy,
          label: RENDERING_LABELS[timeline.strategy],
          bars: visibleBars(timeline, end),
        }))}
        end={end}
        legend={LEGEND}
        headers={RENDERING_COPY.headers}
        format={formatMs}
      />
      <div
        className={styles.tableScroll}
        role="region"
        aria-labelledby="rendering-table-caption"
        tabIndex={0}
      >
        <table className={styles.table}>
          <caption id="rendering-table-caption" className={styles.tableCaption}>
            {RENDERING_COPY.tableCaption}
          </caption>
          <thead>
            <tr>
              <th scope="col">{headers.strategy}</th>
              <th scope="col">{headers.how}</th>
              <th scope="col">{headers.firstByte}</th>
              <th scope="col">{headers.content}</th>
              <th scope="col">{headers.interactive}</th>
              <th scope="col">{headers.freshness}</th>
            </tr>
          </thead>
          <tbody>
            {timelines.map((timeline) => (
              <tr key={timeline.strategy}>
                <th scope="row">{RENDERING_LABELS[timeline.strategy]}</th>
                <td>{RENDERING_HOW[timeline.strategy]}</td>
                <td className={styles.number}>{formatMs(timeline.firstByte)}</td>
                <td className={styles.number}>{formatMs(timeline.content)}</td>
                <td className={styles.number}>{formatMs(timeline.interactive)}</td>
                <td>{RENDERING_COPY.freshness[timeline.freshness]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
