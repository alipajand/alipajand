"use client";

import { useMemo, useRef, useState } from "react";

import { Select } from "components/hairline/Select/Select";
import { announce } from "components/lab/announcer";
import { WATERFALL_COPY } from "data/visualizationLab/composition";
import { COMMON } from "data/visualizationLab/lab";
import { CASH_FLOW_DATA } from "data/visualizationLab/time";
import {
  latestQuarter,
  quarterSteps,
  stepText,
  WATERFALL_HEIGHT,
  WATERFALL_MARGIN,
  waterfallCsv,
  waterfallSummary,
  WaterfallView,
} from "features/playground/visualization/composition/WaterfallView";
import {
  completeQuarters,
  createCashFlow,
  interpolateWaterfall,
  waterfallFrame,
} from "features/playground/visualization/model/cashFlow";
import styles from "features/playground/visualization/Visualization.module.css";
import { plotAreaStyle } from "features/playground/visualization/viz/figure";
import { useChartWidth, useTransition } from "features/playground/visualization/viz/hooks";
import {
  CsvActions,
  SeriesCursor,
  Tooltip,
} from "features/playground/visualization/viz/interactive";

const MONTHS = createCashFlow(CASH_FLOW_DATA.seed, CASH_FLOW_DATA.first, CASH_FLOW_DATA.months);
const QUARTERS = completeQuarters(MONTHS);

const WaterfallLab = () => {
  const ref = useRef<HTMLDivElement>(null);
  const width = useChartWidth(ref);
  const [quarter, setQuarter] = useState(latestQuarter(MONTHS).key);
  const [cursor, setCursor] = useState<number | null>(null);
  const steps = useMemo(
    () => quarterSteps(MONTHS, QUARTERS.find((entry) => entry.key === quarter) ?? QUARTERS[0]),
    [quarter]
  );
  const frame = useTransition(
    useMemo(() => waterfallFrame(steps), [steps]),
    interpolateWaterfall
  );
  const area = plotAreaStyle(width, WATERFALL_HEIGHT, WATERFALL_MARGIN);

  return (
    <div ref={ref} className={styles.stack}>
      <WaterfallView
        steps={steps}
        quarter={quarter}
        frame={frame}
        width={width}
        cursor={cursor}
        controls={
          <div className={styles.controlRow}>
            <Select
              label={WATERFALL_COPY.quarter}
              size="sm"
              value={quarter}
              options={QUARTERS.map((entry) => ({
                value: entry.key,
                label: WATERFALL_COPY.quarterLabel(entry.key),
              }))}
              onChange={(event) => {
                const key = event.currentTarget.value;
                const next = QUARTERS.find((entry) => entry.key === key);
                if (!next) return;
                setQuarter(key);
                announce(waterfallSummary(quarterSteps(MONTHS, next), key));
              }}
            />
          </div>
        }
        tableActions={
          <CsvActions
            header={WATERFALL_COPY.csvHeader}
            rows={waterfallCsv(steps)}
            filename={WATERFALL_COPY.fileName(quarter)}
          />
        }
        overlay={
          <>
            <SeriesCursor
              label={COMMON.explore(WATERFALL_COPY.chart)}
              index={cursor}
              length={steps.length}
              valueText={(index) => stepText(steps[index])}
              onMove={setCursor}
              indexAt={(fraction) =>
                Math.min(steps.length - 1, Math.max(0, Math.floor(fraction * steps.length)))
              }
              style={area}
            />
            {cursor !== null ? (
              <Tooltip
                x={(cursor + 0.5) / steps.length}
                y={0.15}
                style={area}
                lines={stepText(steps[cursor]).split(/: |, /)}
              />
            ) : null}
          </>
        }
      />
    </div>
  );
};

export default WaterfallLab;
