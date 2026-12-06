"use client";

import { useState } from "react";

import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Button } from "components/hairline/Button/Button";
import { Slider } from "components/hairline/Slider/Slider";
import { Switch } from "components/hairline/Switch/Switch";
import { announce } from "components/lab/announcer";
import { formatMs, RUN_LABELS, STOP_REASONS } from "data/performanceLab/lab";
import {
  STREAMING_COPY,
  STREAMING_EXPERIMENT,
  STREAMING_INPUTS,
} from "data/performanceLab/streaming";
import { addResult, stopReason, useLabRun } from "features/playground/performance/measure/runs";
import { breathe } from "features/playground/performance/measure/timing";
import { summarize } from "features/playground/performance/model/stats";
import {
  canSerialize,
  createSerializer,
  formatFactor,
  formatKilobytes,
  SERIALIZE_LIMIT_BYTES,
  type StreamingInputs,
} from "features/playground/performance/model/streaming";
import styles from "features/playground/performance/Performance.module.css";
import { StreamingView } from "features/playground/performance/streaming/StreamingView";
import { TableScroll } from "features/playground/performance/viz/Tables";

type SerializeMode = "incremental" | "accumulated";

const MODES: readonly SerializeMode[] = ["incremental", "accumulated"];
const SLICE_MS = 12;
const MODE_LIMIT_MS = 3000;

interface ModeOutcome {
  mode: SerializeMode;
  bytes: number;
  activeMs: number;
  chunksDone: number;
}

const StreamingLab = () => {
  const run = useLabRun();
  const [inputs, setInputs] = useState<StreamingInputs>({
    chunks: STREAMING_INPUTS.chunks.initial,
    bytesPerChunk: STREAMING_INPUTS.bytesPerChunk.initial,
  });
  const [log, setLog] = useState(false);
  const [outcome, setOutcome] = useState<{ inputs: StreamingInputs; modes: ModeOutcome[] } | null>(
    null
  );
  const allowed = canSerialize(inputs);

  const serialize = async () => {
    if (!allowed) return;
    const signal = run.start();
    if (!signal) return;
    announce(RUN_LABELS.started(STREAMING_COPY.run));
    const modes: ModeOutcome[] = [];
    try {
      for (const mode of MODES) {
        const serializer = createSerializer(mode, inputs);
        const limit = performance.now() + MODE_LIMIT_MS;
        let activeMs = 0;
        let progress = { chunksDone: 0, bytes: 0 };
        while (!serializer.done() && !signal.aborted && performance.now() < limit) {
          const start = performance.now();
          progress = serializer.slice(() => performance.now(), Math.min(start + SLICE_MS, limit));
          activeMs += performance.now() - start;
          await breathe(0);
        }
        modes.push({ mode, bytes: progress.bytes, activeMs, chunksDone: progress.chunksDone });
        const reason = stopReason(signal);
        const partial = progress.chunksDone < inputs.chunks;
        addResult({
          experiment: STREAMING_EXPERIMENT.title,
          label: STREAMING_COPY.runLabel(STREAMING_COPY[mode], inputs.chunks, inputs.bytesPerChunk),
          metric: STREAMING_COPY.metric,
          unit: "ms",
          warmUp: 0,
          samples: [activeMs],
          summary: summarize([activeMs]),
          note: reason
            ? STOP_REASONS[reason]
            : partial
              ? STREAMING_COPY.partial(progress.chunksDone, inputs.chunks)
              : undefined,
        });
        if (reason) break;
      }
      setOutcome({ inputs, modes });
      const reason = stopReason(signal);
      const [incremental, accumulated] = modes;
      if (reason) announce(STOP_REASONS[reason]);
      else if (incremental && accumulated) {
        announce(
          STREAMING_COPY.announce(formatMs(incremental.activeMs), formatMs(accumulated.activeMs))
        );
      }
    } finally {
      run.finish();
    }
  };

  const [incremental, accumulated] = outcome?.modes ?? [];
  const complete = (entry: ModeOutcome | undefined) =>
    entry !== undefined && outcome !== null && entry.chunksDone === outcome.inputs.chunks;

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Slider
          label={STREAMING_INPUTS.chunks.label}
          min={STREAMING_INPUTS.chunks.min}
          max={STREAMING_INPUTS.chunks.max}
          step={STREAMING_INPUTS.chunks.step}
          value={inputs.chunks}
          disabled={run.running}
          onChange={(chunks) => setInputs((current) => ({ ...current, chunks }))}
        />
        <Slider
          label={STREAMING_INPUTS.bytesPerChunk.label}
          min={STREAMING_INPUTS.bytesPerChunk.min}
          max={STREAMING_INPUTS.bytesPerChunk.max}
          step={STREAMING_INPUTS.bytesPerChunk.step}
          unit={STREAMING_INPUTS.bytesPerChunk.unit}
          value={inputs.bytesPerChunk}
          disabled={run.running}
          onChange={(bytesPerChunk) => setInputs((current) => ({ ...current, bytesPerChunk }))}
        />
      </div>
      <Switch
        label={STREAMING_COPY.logScale}
        checked={log}
        onChange={(event) => setLog(event.target.checked)}
      />
      <StreamingView inputs={inputs} log={log} />
      <div className={styles.modelBlock}>
        <h4 className={styles.modelTitle}>{STREAMING_COPY.measuredTitle}</h4>
        <EvidenceBadge kind="measured" source={STREAMING_EXPERIMENT.measuredSource} />
        <p className={styles.note}>{STREAMING_COPY.measuredIntro}</p>
        {!allowed ? (
          <p className={styles.warning}>
            {STREAMING_COPY.tooLarge(formatKilobytes(SERIALIZE_LIMIT_BYTES))}
          </p>
        ) : null}
        <div className={styles.buttonRow}>
          <Button
            size="sm"
            variant="solid"
            disabled={!allowed || run.running || run.blocked}
            onClick={serialize}
          >
            {STREAMING_COPY.run}
          </Button>
          {run.running ? (
            <Button size="sm" variant="quiet" onClick={run.stop}>
              {RUN_LABELS.stop}
            </Button>
          ) : null}
        </div>
        {run.blocked ? <p className={styles.note}>{RUN_LABELS.busy}</p> : null}
        {outcome ? (
          <TableScroll
            caption={STREAMING_COPY.runLabel(
              STREAMING_COPY.measuredCaption,
              outcome.inputs.chunks,
              outcome.inputs.bytesPerChunk
            )}
            captionId="streaming-measured"
          >
            <thead>
              <tr>
                <th scope="col">{STREAMING_COPY.measuredHeaders.mode}</th>
                <th scope="col">{STREAMING_COPY.measuredHeaders.bytes}</th>
                <th scope="col">{STREAMING_COPY.measuredHeaders.time}</th>
              </tr>
            </thead>
            <tbody>
              {outcome.modes.map((entry) => (
                <tr key={entry.mode}>
                  <th scope="row">
                    {STREAMING_COPY[entry.mode]}
                    {entry.chunksDone < outcome.inputs.chunks ? (
                      <span className={styles.rowNote}>
                        {STREAMING_COPY.partial(entry.chunksDone, outcome.inputs.chunks)}
                      </span>
                    ) : null}
                  </th>
                  <td className={styles.number}>{formatKilobytes(entry.bytes)}</td>
                  <td className={styles.number}>{formatMs(entry.activeMs)}</td>
                </tr>
              ))}
            </tbody>
          </TableScroll>
        ) : null}
        {complete(incremental) && complete(accumulated) && incremental.activeMs > 0 ? (
          <p className={styles.note}>
            {STREAMING_COPY.ratio(formatFactor(accumulated.activeMs / incremental.activeMs))}
          </p>
        ) : null}
      </div>
    </div>
  );
};

export default StreamingLab;
