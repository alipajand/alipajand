"use client";

import { type KeyboardEvent, useMemo, useRef, useState } from "react";

import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { Switch } from "components/hairline/Switch/Switch";
import { announce } from "components/lab/announcer";
import {
  BUCKET_LABELS,
  HEATMAP_COPY,
  HEATMAP_SEED,
  ROW_ORDER_LABELS,
} from "data/visualizationLab/distribution";
import {
  HEATMAP_DEFAULTS,
  heatmapCsv,
  heatmapModel,
  type HeatmapSettings,
  heatmapSummary,
  HeatmapView,
} from "features/playground/visualization/distribution/HeatmapView";
import { type Cell, gridStep } from "features/playground/visualization/model/explore";
import {
  BUCKET_HOURS,
  createHourlyErrors,
  ROW_ORDERS,
} from "features/playground/visualization/model/heatmap";
import styles from "features/playground/visualization/Visualization.module.css";
import { CsvActions } from "features/playground/visualization/viz/interactive";

const HOURLY = createHourlyErrors(HEATMAP_SEED);

const HeatmapLab = () => {
  const table = useRef<HTMLTableElement>(null);
  const [settings, setSettings] = useState<HeatmapSettings>(HEATMAP_DEFAULTS);
  const [active, setActive] = useState<Cell>({ row: 0, column: 0 });
  const model = useMemo(() => heatmapModel(HOURLY, settings), [settings]);
  const columns = model.matrix[0]?.length ?? 0;
  const current = {
    row: Math.min(active.row, model.rows.length - 1),
    column: Math.min(active.column, columns - 1),
  };

  const move = (cell: Cell) => {
    setActive(cell);
    table.current?.querySelector<HTMLElement>(`[data-cell="${cell.row}-${cell.column}"]`)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTableElement>) => {
    const next = gridStep(
      event.key,
      current,
      model.rows.length,
      columns,
      event.ctrlKey || event.metaKey
    );
    if (!next) return;
    event.preventDefault();
    move(next);
  };

  const update = (next: HeatmapSettings, say: string) => {
    setSettings(next);
    announce(say);
  };

  return (
    <HeatmapView
      model={model}
      settings={settings}
      grid={{ active: current, onKeyDown, onCell: setActive, tableRef: table }}
      controls={
        <div className={styles.controlRow}>
          <SegmentedControl
            legend={HEATMAP_COPY.bucket}
            name="heatmap-bucket"
            value={settings.bucket}
            options={BUCKET_HOURS.map((value) => ({ value, label: BUCKET_LABELS[value] }))}
            onChange={(bucket) => {
              const next = { ...settings, bucket };
              update(next, heatmapSummary(heatmapModel(HOURLY, next)));
            }}
          />
          <SegmentedControl
            legend={HEATMAP_COPY.order}
            name="heatmap-order"
            value={settings.order}
            options={ROW_ORDERS.map((value) => ({ value, label: ROW_ORDER_LABELS[value] }))}
            onChange={(order) => update({ ...settings, order }, ROW_ORDER_LABELS[order])}
          />
          <Switch
            label={HEATMAP_COPY.values}
            checked={settings.values}
            onChange={(event) => setSettings({ ...settings, values: event.currentTarget.checked })}
          />
        </div>
      }
      tableActions={
        <CsvActions
          header={HEATMAP_COPY.csvHeader}
          rows={heatmapCsv(model)}
          filename={HEATMAP_COPY.fileName}
        />
      }
    />
  );
};

export default HeatmapLab;
