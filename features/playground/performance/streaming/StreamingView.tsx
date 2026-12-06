import { formatCount } from "data/performanceLab/lab";
import {
  STREAMING_COPY,
  STREAMING_EXPERIMENT,
  STREAMING_INPUTS,
} from "data/performanceLab/streaming";
import {
  accumulatedBytes,
  formatFactor,
  formatKilobytes,
  incrementalBytes,
  overheadFactor,
  type StreamingInputs,
  streamingCurve,
} from "features/playground/performance/model/streaming";
import styles from "features/playground/performance/Performance.module.css";
import { LineChart } from "features/playground/performance/viz/Charts";

/** The model's totals and growth curve for one set of inputs. */
export const StreamingView = ({ inputs, log }: { inputs: StreamingInputs; log: boolean }) => {
  const curve = streamingCurve(inputs);
  return (
    <div className={styles.stack}>
      <dl className={styles.totals}>
        <div>
          <dt>{STREAMING_COPY.incremental}</dt>
          <dd className={styles.number}>{formatKilobytes(incrementalBytes(inputs))}</dd>
        </div>
        <div>
          <dt>{STREAMING_COPY.accumulated}</dt>
          <dd className={styles.number}>{formatKilobytes(accumulatedBytes(inputs))}</dd>
        </div>
        <div>
          <dt>{STREAMING_COPY.overhead}</dt>
          <dd className={styles.number}>{formatFactor(overheadFactor(inputs))}</dd>
        </div>
      </dl>
      <LineChart
        id="streaming-curve"
        caption={STREAMING_COPY.chartCaption}
        series={[
          {
            label: STREAMING_COPY.incremental,
            points: curve.map((point) => ({ x: point.chunks, y: point.incremental })),
          },
          {
            label: STREAMING_COPY.accumulated,
            points: curve.map((point) => ({ x: point.chunks, y: point.accumulated })),
          },
        ]}
        axis={STREAMING_COPY.axis}
        formatX={formatCount}
        formatY={formatKilobytes}
        log={log}
      />
      <p className={styles.note}>{STREAMING_EXPERIMENT.caption}</p>
    </div>
  );
};

/** The inputs as text, for the rendering without JavaScript where the sliders can't move. */
export const StreamingInputsList = ({ inputs }: { inputs: StreamingInputs }) => (
  <dl className={styles.totals}>
    <div>
      <dt>{STREAMING_INPUTS.chunks.label}</dt>
      <dd className={styles.number}>{formatCount(inputs.chunks)}</dd>
    </div>
    <div>
      <dt>{STREAMING_INPUTS.bytesPerChunk.label}</dt>
      <dd className={styles.number}>
        {`${inputs.bytesPerChunk}${STREAMING_INPUTS.bytesPerChunk.unit}`}
      </dd>
    </div>
  </dl>
);
