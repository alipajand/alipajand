"use client";

import { useMemo, useRef, useState } from "react";

import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { announce } from "components/lab/announcer";
import {
  CATEGORY_LABELS,
  STACK_COPY,
  STACK_OFFSET_LABELS,
  STACK_ORDER_LABELS,
} from "data/visualizationLab/composition";
import { COMMON } from "data/visualizationLab/lab";
import { CASH_FLOW_DATA } from "data/visualizationLab/time";
import {
  CATEGORY_INDEX,
  expenseRows,
  STACK_DEFAULTS,
  STACK_HEIGHT,
  STACK_MARGIN,
  stackCsv,
  stackPointText,
  type StackSettings,
  stackSummary,
  StackView,
} from "features/playground/visualization/composition/StackView";
import {
  createCashFlow,
  EXPENSE_CATEGORIES,
} from "features/playground/visualization/model/cashFlow";
import {
  interpolateStackFrame,
  STACK_OFFSETS,
  STACK_ORDERS,
  stackFrame,
} from "features/playground/visualization/model/stack";
import styles from "features/playground/visualization/Visualization.module.css";
import { plotAreaStyle } from "features/playground/visualization/viz/figure";
import { useChartWidth, useTransition } from "features/playground/visualization/viz/hooks";
import {
  CsvActions,
  SeriesCursor,
  SeriesToggles,
  Tooltip,
} from "features/playground/visualization/viz/interactive";

const MONTHS = createCashFlow(CASH_FLOW_DATA.seed, CASH_FLOW_DATA.first, CASH_FLOW_DATA.months);
const ROWS = expenseRows(MONTHS);

const StackLab = () => {
  const ref = useRef<HTMLDivElement>(null);
  const width = useChartWidth(ref);
  const [settings, setSettings] = useState<StackSettings>(STACK_DEFAULTS);
  const [cursor, setCursor] = useState<number | null>(null);
  const target = useMemo(
    () => stackFrame(ROWS, EXPENSE_CATEGORIES, settings.visible, settings.offset, settings.order),
    [settings]
  );
  const frame = useTransition(target, interpolateStackFrame);
  const area = plotAreaStyle(width, STACK_HEIGHT, STACK_MARGIN);
  const count = MONTHS.length;

  const update = (next: StackSettings) => {
    setSettings(next);
    announce(STACK_COPY.announce(STACK_OFFSET_LABELS[next.offset], stackSummary(MONTHS, next)));
  };

  return (
    <div ref={ref} className={styles.stack}>
      <StackView
        months={MONTHS}
        settings={settings}
        frame={frame}
        width={width}
        cursor={cursor}
        controls={
          <div className={styles.controlRow}>
            <SegmentedControl
              legend={STACK_COPY.offset}
              name="stack-offset"
              value={settings.offset}
              options={STACK_OFFSETS.map((value) => ({ value, label: STACK_OFFSET_LABELS[value] }))}
              onChange={(offset) => update({ ...settings, offset })}
            />
            <SegmentedControl
              legend={STACK_COPY.order}
              name="stack-order"
              value={settings.offset === "stream" ? null : settings.order}
              options={STACK_ORDERS.map((value) => ({ value, label: STACK_ORDER_LABELS[value] }))}
              onChange={(order) => update({ ...settings, order })}
            />
            <SeriesToggles
              legend={STACK_COPY.categories}
              kind="area"
              prefix="stack-toggle"
              items={EXPENSE_CATEGORIES.map((key) => ({
                key,
                label: CATEGORY_LABELS[key],
                index: CATEGORY_INDEX[key],
              }))}
              visible={settings.visible}
              onChange={(key, on) =>
                update({ ...settings, visible: { ...settings.visible, [key]: on } })
              }
            />
          </div>
        }
        tableActions={
          <CsvActions
            header={STACK_COPY.csvHeader}
            rows={stackCsv(MONTHS)}
            filename={STACK_COPY.fileName}
          />
        }
        overlay={
          <>
            <SeriesCursor
              label={COMMON.explore(STACK_COPY.chart)}
              index={cursor}
              length={count}
              valueText={(index) => stackPointText(MONTHS[index], settings)}
              onMove={setCursor}
              indexAt={(fraction) => Math.round(fraction * (count - 1))}
              style={area}
            />
            {cursor !== null ? (
              <Tooltip
                x={cursor / (count - 1)}
                y={0.15}
                style={area}
                lines={stackPointText(MONTHS[cursor], settings).split(/: |, |; /)}
              />
            ) : null}
          </>
        }
      />
    </div>
  );
};

export default StackLab;
