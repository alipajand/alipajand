"use client";

import { useMemo, useRef, useState } from "react";

import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import { announce } from "components/lab/announcer";
import {
  SANKEY_COPY,
  SANKEY_VIEW_LABELS,
  SANKEY_VIEWS,
  type SankeyView as SankeyMode,
} from "data/visualizationLab/structure";
import { type SankeyFrame, sankeyFrame } from "features/playground/visualization/model/sankey";
import { interpolateMarks } from "features/playground/visualization/model/transition";
import {
  type SankeyData,
  sankeyFor,
  sankeyRows,
  SankeyView,
  nodeText,
} from "features/playground/visualization/structure/SankeyView";
import styles from "features/playground/visualization/Visualization.module.css";
import { useChartWidth, useTransition } from "features/playground/visualization/viz/hooks";
import { CsvActions } from "features/playground/visualization/viz/interactive";
import { ListExplorer } from "features/playground/visualization/viz/ListExplorer";

const fade = <M extends { opacity: number }>(mark: M): M => ({ ...mark, opacity: 0 });

const interpolateSankey = (from: SankeyFrame, to: SankeyFrame) => {
  const nodes = interpolateMarks(from.nodes, to.nodes, { enter: fade, exit: fade });
  const links = interpolateMarks(from.links, to.links, { enter: fade, exit: fade });
  return (t: number): SankeyFrame => ({ nodes: nodes(t), links: links(t) });
};

const SankeyLab = ({ data }: { data: SankeyData }) => {
  const plotRef = useRef<HTMLDivElement>(null);
  const width = useChartWidth(plotRef);
  const [mode, setMode] = useState<SankeyMode>("kind");
  const [selected, setSelected] = useState<string | null>(null);
  const layout = useMemo(() => sankeyFor(data.items, mode, width), [data.items, mode, width]);
  const frame = useTransition(
    useMemo(() => sankeyFrame(layout), [layout]),
    interpolateSankey
  );
  const shown =
    selected !== null && layout.nodes.some((node) => node.id === selected) ? selected : null;

  return (
    <SankeyView
      data={data}
      mode={mode}
      frame={frame}
      width={width}
      selected={shown}
      plotRef={plotRef}
      controls={
        <div className={styles.controlRow}>
          <SegmentedControl
            legend={SANKEY_COPY.view}
            name="sankey-view"
            value={mode}
            options={SANKEY_VIEWS.map((value) => ({ value, label: SANKEY_VIEW_LABELS[value] }))}
            onChange={(next) => {
              setMode(next);
              announce(SANKEY_VIEW_LABELS[next]);
            }}
          />
        </div>
      }
      explorer={
        <div className={styles.stack}>
          <ListExplorer
            label={SANKEY_COPY.nodes}
            options={layout.nodes.map((node) => ({
              key: node.id,
              text: nodeText(layout, node.id),
            }))}
            active={shown}
            onActive={setSelected}
          />
        </div>
      }
      tableActions={
        <CsvActions
          header={SANKEY_COPY.csvHeader}
          rows={sankeyRows(data.items).map((row) => [...row])}
          filename={SANKEY_COPY.fileName}
        />
      }
    />
  );
};

export default SankeyLab;
