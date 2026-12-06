"use client";

import { useMemo, useRef, useState } from "react";

import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { announce } from "components/lab/announcer";
import { COMMON } from "data/visualizationLab/lab";
import {
  CASH_FLOW_COPY,
  CASH_FLOW_DATA,
  CASH_FLOW_DEFAULTS,
  CASH_FLOW_MODE_LABELS,
  CASH_FLOW_RANGE_LABELS,
  CASH_SERIES_LABELS,
} from "data/visualizationLab/time";
import { cashFlowRows, createCashFlow } from "features/playground/visualization/model/cashFlow";
import {
  CASH_FLOW_MODES,
  CASH_FLOW_RANGES,
  cashFlowFrame,
  type CashFlowSettings,
  interpolateCashFrame,
} from "features/playground/visualization/model/cashFlowChart";
import { windowIndexAt, windowScale } from "features/playground/visualization/model/scales";
import {
  CASH_HEIGHT,
  CASH_MARGIN,
  cashCsv,
  cashSummary,
  cashValueText,
  CashFlowView,
} from "features/playground/visualization/time/CashFlowView";
import styles from "features/playground/visualization/Visualization.module.css";
import { plotAreaStyle } from "features/playground/visualization/viz/figure";
import { useChartWidth, useTransition } from "features/playground/visualization/viz/hooks";
import {
  CsvActions,
  SeriesCursor,
  SeriesToggles,
  Tooltip,
} from "features/playground/visualization/viz/interactive";

const ROWS = cashFlowRows(
  createCashFlow(CASH_FLOW_DATA.seed, CASH_FLOW_DATA.first, CASH_FLOW_DATA.months)
);

const CashFlowLab = () => {
  const ref = useRef<HTMLDivElement>(null);
  const width = useChartWidth(ref);
  const [settings, setSettings] = useState(CASH_FLOW_DEFAULTS);
  const [cursor, setCursor] = useState<number | null>(null);
  const target = useMemo(() => cashFlowFrame(ROWS, settings), [settings]);
  const frame = useTransition(target, interpolateCashFrame);

  const update = (next: CashFlowSettings) => {
    setSettings(next);
    announce(
      CASH_FLOW_COPY.announce(
        CASH_FLOW_MODE_LABELS[next.mode],
        CASH_FLOW_RANGE_LABELS[next.range],
        cashSummary(ROWS, next)
      )
    );
  };

  const area = plotAreaStyle(width, CASH_HEIGHT, CASH_MARGIN);
  const plotWidth = width - CASH_MARGIN.left - CASH_MARGIN.right;
  const scale = windowScale(target.view.start, target.view.end, plotWidth);
  const first = target.view.start;
  const span = target.view.end - first;
  const row = cursor !== null ? ROWS[cursor] : null;

  return (
    <div ref={ref} className={styles.stack}>
      <div className={styles.controlRow}>
        <SegmentedControl
          legend={CASH_FLOW_COPY.mode}
          name="cash-flow-mode"
          value={settings.mode}
          options={CASH_FLOW_MODES.map((value) => ({ value, label: CASH_FLOW_MODE_LABELS[value] }))}
          onChange={(mode) => update({ ...settings, mode })}
        />
        <SegmentedControl
          legend={CASH_FLOW_COPY.range}
          name="cash-flow-range"
          value={settings.range}
          options={CASH_FLOW_RANGES.map((value) => ({
            value,
            label: CASH_FLOW_RANGE_LABELS[value],
          }))}
          onChange={(range) => update({ ...settings, range })}
        />
        <SeriesToggles
          legend={CASH_FLOW_COPY.series}
          kind={settings.mode === "line" ? "line" : "bar"}
          items={[
            { key: "income", label: CASH_SERIES_LABELS.income, index: 0 },
            { key: "expenses", label: CASH_SERIES_LABELS.expenses, index: 1 },
          ]}
          visible={settings.visible}
          disabled={settings.mode === "net"}
          onChange={(key, on) =>
            update({ ...settings, visible: { ...settings.visible, [key]: on } })
          }
        />
      </div>
      <CashFlowView
        rows={ROWS}
        settings={settings}
        frame={frame}
        width={width}
        cursor={cursor}
        tableActions={
          <CsvActions
            header={CASH_FLOW_COPY.csvHeader}
            rows={cashCsv(ROWS, settings)}
            filename={CASH_FLOW_COPY.fileName(Number(settings.range))}
          />
        }
        overlay={
          <>
            <SeriesCursor
              label={COMMON.explore(CASH_FLOW_COPY.chart)}
              index={cursor === null ? null : cursor - first}
              length={span}
              valueText={(index) => cashValueText(ROWS[first + index], settings)}
              onMove={(index) => setCursor(index === null ? null : first + index)}
              indexAt={(fraction) =>
                windowIndexAt(scale, fraction * plotWidth, ROWS.length) - first
              }
              style={area}
            />
            {row ? (
              <Tooltip
                x={scale.x((cursor ?? 0) + 0.5) / plotWidth}
                y={0.2}
                style={area}
                lines={cashValueText(row, settings).split(/: |, /)}
              />
            ) : null}
          </>
        }
      />
    </div>
  );
};

export default CashFlowLab;
