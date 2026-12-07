"use client";

import { memo, type Ref, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "components/hairline/Button/Button";
import { Select } from "components/hairline/Select/Select";
import { announce } from "components/lab/announcer";
import { formatMs, RUN_LABELS, STOP_REASONS, statsCaption } from "data/performanceLab/lab";
import {
  RENDER_ACTION_LABELS,
  RENDER_COPY,
  RENDER_EXPERIMENT,
  RENDER_VARIANT_DESCRIPTIONS,
  RENDER_VARIANT_LABELS,
  RENDER_WORK,
} from "data/performanceLab/rendering";
import { addResult, stopReason, useLabRun } from "features/playground/performance/measure/runs";
import { afterNextFrame, breathe } from "features/playground/performance/measure/timing";
import {
  CELL_COUNT,
  predictRenders,
  type RenderAction,
  type RenderPrediction,
  renderTotal,
  RENDER_ACTIONS,
  RENDER_VARIANTS,
  type RenderVariant,
} from "features/playground/performance/model/renders";
import {
  DEFAULT_PLAN,
  runTrials,
  type TrialRun,
} from "features/playground/performance/model/trials";
import styles from "features/playground/performance/Performance.module.css";
import { BOARDS, type BoardHandle } from "features/playground/performance/rendering/boards";
import {
  CounterContext,
  createCommitCounter,
} from "features/playground/performance/rendering/counter";
import { CompareBars, StatsTable, TableScroll } from "features/playground/performance/viz/Tables";

interface LastAction {
  variant: RenderVariant;
  action: RenderAction;
  measured: RenderPrediction;
  predicted: RenderPrediction;
  trials: TrialRun;
}

const VARIANT_OPTIONS = RENDER_VARIANTS.map((value) => ({
  value,
  label: RENDER_VARIANT_LABELS[value],
}));

const WORK_OPTIONS = RENDER_WORK.map(({ value, label }) => ({ value, label }));

/**
 * Keeps the lab's own state changes, such as a run starting or a result arriving, from
 * re-rendering the board, so the counts on the cells only move for the action being tested.
 */
const BoardSlot = memo(
  ({
    variant,
    work,
    handle,
  }: {
    variant: RenderVariant;
    work: number;
    handle: Ref<BoardHandle>;
  }) => {
    const Board = BOARDS[variant];
    return <Board work={work} handle={handle} />;
  }
);
BoardSlot.displayName = "BoardSlot";

const same = (a: RenderPrediction, b: RenderPrediction) =>
  a.board === b.board && a.cells === b.cells && a.summary === b.summary;

const RenderLab = () => {
  const run = useLabRun();
  const [variant, setVariant] = useState<RenderVariant>("plain");
  const [work, setWork] = useState<string>(RENDER_WORK[1].value);
  const [session, setSession] = useState(() => ({ id: 0, counter: createCommitCounter() }));
  const [last, setLast] = useState<LastAction | null>(null);
  const [totals, setTotals] = useState<{ label: string; total: number }[]>([]);
  const handle = useRef<BoardHandle>(null);
  const boardRoot = useRef<HTMLDivElement>(null);
  const nextItem = useRef(0);
  const actionButtons = useRef(new Map<RenderAction, HTMLButtonElement>());
  const lastStarted = useRef<RenderAction>(RENDER_ACTIONS[0]);
  const stopHadFocus = useRef(false);
  const iterations = RENDER_WORK.find((option) => option.value === work)?.iterations ?? 0;

  const reset = (next: RenderVariant = variant) => {
    setVariant(next);
    setSession((current) => ({ id: current.id + 1, counter: createCommitCounter() }));
    setLast(null);
    nextItem.current = 0;
  };

  const act = async (action: RenderAction) => {
    const signal = run.start();
    if (!signal) return;
    lastStarted.current = action;
    const counter = session.counter;
    let measured: RenderPrediction = { board: 0, cells: 0, summary: 0 };
    try {
      const trials = await runTrials({
        plan: DEFAULT_PLAN,
        now: () => performance.now(),
        pause: () => breathe(),
        shouldStop: () => stopReason(signal),
        trial: async () => {
          boardRoot.current
            ?.querySelectorAll("[data-committed]")
            .forEach((element) => element.removeAttribute("data-committed"));
          counter.mark();
          const item = nextItem.current;
          const start = performance.now();
          flushSync(() => {
            if (action === "parent") handle.current?.rerenderParent();
            else handle.current?.changeItem(item);
          });
          const duration = performance.now() - start;
          if (action === "item") nextItem.current = (item + 7) % CELL_COUNT;
          await afterNextFrame();
          measured = counter.since();
          return duration;
        },
      });
      const predicted = predictRenders(variant, action);
      const label = RENDER_COPY.runLabel(
        RENDER_VARIANT_LABELS[variant],
        RENDER_ACTION_LABELS[action]
      );
      setLast({ variant, action, measured, predicted, trials });
      if (trials.all.length > 0) {
        setTotals((current) => [
          ...current.filter((entry) => entry.label !== label),
          { label, total: renderTotal(measured) },
        ]);
      }
      addResult({
        experiment: RENDER_EXPERIMENT.title,
        label,
        metric: RENDER_COPY.metric,
        unit: "ms",
        warmUp: DEFAULT_PLAN.warmUp,
        samples: trials.samples,
        summary: trials.summary,
        note: [
          RENDER_COPY.cell(measured.board, measured.cells, measured.summary),
          trials.stopped ? STOP_REASONS[trials.stopped] : null,
        ]
          .filter(Boolean)
          .join(" · "),
      });
      announce(
        RENDER_COPY.announce(
          RENDER_VARIANT_LABELS[variant],
          renderTotal(measured),
          trials.summary ? formatMs(trials.summary.median) : "–"
        )
      );
    } finally {
      run.finish();
    }
  };

  const busy = run.running || run.blocked;

  // Stop unmounts when the run ends; send its focus back to the action that started the run.
  useEffect(() => {
    if (run.running || !stopHadFocus.current) return;
    stopHadFocus.current = false;
    actionButtons.current.get(lastStarted.current)?.focus();
  }, [run.running]);

  const stopRef = (node: HTMLButtonElement | null) => {
    if (!node) return;
    return () => {
      stopHadFocus.current = document.activeElement === node;
    };
  };

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Select
          label={RENDER_COPY.variant}
          options={VARIANT_OPTIONS}
          value={variant}
          hint={RENDER_VARIANT_DESCRIPTIONS[variant]}
          disabled={run.running}
          onChange={(event) => reset(event.target.value as RenderVariant)}
        />
        <Select
          label={RENDER_COPY.work}
          options={WORK_OPTIONS}
          value={work}
          disabled={run.running}
          onChange={(event) => setWork(event.target.value)}
        />
      </div>
      <div className={styles.buttonRow}>
        {RENDER_ACTIONS.map((action) => (
          <Button
            key={action}
            ref={(node) => {
              if (node) actionButtons.current.set(action, node);
              else actionButtons.current.delete(action);
            }}
            size="sm"
            variant={action === "item" ? "solid" : "outline"}
            disabled={busy}
            onClick={() => act(action)}
          >
            {RENDER_ACTION_LABELS[action]}
          </Button>
        ))}
        <Button size="sm" variant="quiet" disabled={busy} onClick={() => reset()}>
          {RENDER_COPY.reset}
        </Button>
        {run.running ? (
          <Button ref={stopRef} size="sm" variant="quiet" onClick={run.stop}>
            {RUN_LABELS.stop}
          </Button>
        ) : null}
      </div>
      {run.blocked ? <p className={styles.note}>{RUN_LABELS.busy}</p> : null}
      <div ref={boardRoot}>
        <CounterContext value={session.counter}>
          <BoardSlot
            key={`${variant}-${session.id}`}
            variant={variant}
            work={iterations}
            handle={handle}
          />
        </CounterContext>
      </div>
      {last ? (
        <div className={styles.split}>
          <TableScroll caption={RENDER_COPY.lastAction} captionId="render-last-caption">
            <thead>
              <tr>
                <th scope="col">{RENDER_ACTION_LABELS[last.action]}</th>
                <th scope="col">{RENDER_COPY.measured}</th>
                <th scope="col">{RENDER_COPY.predicted}</th>
              </tr>
            </thead>
            <tbody>
              {(["board", "cells", "summary"] as const).map((key) => (
                <tr key={key}>
                  <th scope="row">{RENDER_COPY[key]}</th>
                  <td className={styles.number}>{last.measured[key]}</td>
                  <td className={styles.number}>{last.predicted[key]}</td>
                </tr>
              ))}
            </tbody>
          </TableScroll>
          <div className={styles.stack}>
            <p
              className={styles.verdict}
              data-tone={same(last.measured, last.predicted) ? "ok" : "warning"}
            >
              {`${RENDER_COPY.measured}: ${same(last.measured, last.predicted) ? RENDER_COPY.match : RENDER_COPY.mismatch}`}
            </p>
            <StatsTable
              id="render-duration"
              caption={statsCaption(RENDER_COPY.duration, DEFAULT_PLAN.warmUp)}
              rows={[
                {
                  label: RENDER_COPY.runLabel(
                    RENDER_VARIANT_LABELS[last.variant],
                    RENDER_ACTION_LABELS[last.action]
                  ),
                  summary: last.trials.summary,
                  note: last.trials.stopped ? STOP_REASONS[last.trials.stopped] : undefined,
                },
              ]}
            />
            <p className={styles.note}>{RENDER_COPY.durationNote}</p>
          </div>
        </div>
      ) : (
        <p className={styles.placeholder}>{RENDER_COPY.nothingYet}</p>
      )}
      {totals.length > 0 ? (
        <CompareBars
          id="render-totals"
          caption={RENDER_COPY.chartCaption}
          headers={{ label: RENDER_COPY.variant, value: RENDER_COPY.measured }}
          rows={totals.map((entry) => ({
            label: entry.label,
            value: entry.total,
            text: String(entry.total),
          }))}
        />
      ) : null}
    </div>
  );
};

export default RenderLab;
