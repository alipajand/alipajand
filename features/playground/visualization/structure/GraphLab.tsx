"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "components/hairline/Button/Button";
import { Checkbox } from "components/hairline/Checkbox/Checkbox";
import { announce } from "components/lab/announcer";
import {
  GRAPH_COPY,
  GRAPH_GROUP_LABELS,
  GRAPH_GROUPS,
  type GraphGroup,
} from "data/visualizationLab/structure";
import {
  type CompactGraph,
  createForceRun,
  expandGraph,
  interpolatePositions,
  type LayerCheck,
  type Positions,
  settledLayout,
  subgraph,
} from "features/playground/visualization/model/graph";
import {
  forceOptions,
  graphSummary,
  groupIndex,
  moduleText,
  orderedModules,
  GraphView,
} from "features/playground/visualization/structure/GraphView";
import styles from "features/playground/visualization/Visualization.module.css";
import { Marker, seriesClass } from "features/playground/visualization/viz/figure";
import {
  useChartWidth,
  useStillMotion,
  useTransition,
} from "features/playground/visualization/viz/hooks";
import { CsvActions } from "features/playground/visualization/viz/interactive";
import { ListExplorer } from "features/playground/visualization/viz/ListExplorer";
import { type Tween, tween } from "utils/motion/tween";
import { chartSeriesStyle } from "utils/theme/palette";

const REPLAY_MS = 3_000;
const REPLAY_TICKS = 300;

const GraphLab = ({
  graph: compact,
  checks,
}: {
  graph: CompactGraph<GraphGroup>;
  checks: LayerCheck[];
}) => {
  const plotRef = useRef<HTMLDivElement>(null);
  const width = useChartWidth(plotRef);
  const still = useStillMotion();
  const full = useMemo(() => expandGraph(compact), [compact]);
  const present = useMemo(
    () => GRAPH_GROUPS.filter((group) => compact.groups.includes(group)),
    [compact.groups]
  );
  const [shown, setShown] = useState<readonly GraphGroup[]>(present);
  const [selected, setSelected] = useState<string | null>(null);
  const [replay, setReplay] = useState<Positions | null>(null);
  const running = useRef<Tween | null>(null);
  const graph = useMemo(() => subgraph(full, new Set(shown)), [full, shown]);
  const settled = useMemo(
    () => settledLayout(graph, forceOptions(width, shown)),
    [graph, width, shown]
  );
  const moved = useTransition(settled, interpolatePositions);

  useEffect(() => () => running.current?.cancel(), []);

  const toggle = (group: GraphGroup, on: boolean) => {
    const next = GRAPH_GROUPS.filter((entry) =>
      entry === group ? on : shown.includes(entry)
    ).filter((entry) => present.includes(entry));
    if (!next.length) return;
    running.current?.cancel();
    setReplay(null);
    setShown(next);
    announce(graphSummary(subgraph(full, new Set(next)), next.length));
  };

  const startReplay = () => {
    running.current?.cancel();
    const run = createForceRun(graph, forceOptions(width, shown));
    let done = 0;
    setReplay(run.positions());
    running.current = tween({
      duration: REPLAY_MS,
      easing: (t) => t,
      onUpdate: (_, progress) => {
        const target = Math.round(progress * REPLAY_TICKS);
        setReplay(run.step(target - done));
        done = target;
      },
      onComplete: () => {
        setReplay(null);
        announce(GRAPH_COPY.settled);
      },
    });
  };

  const visible =
    selected !== null && graph.nodes.some((node) => node.id === selected) ? selected : null;

  return (
    <GraphView
      graph={graph}
      groups={shown}
      positions={replay ?? moved}
      width={width}
      checks={checks}
      selected={visible}
      plotRef={plotRef}
      controls={
        <div className={styles.controlRow}>
          <fieldset className={styles.toggles}>
            <legend className={styles.controlLegend}>{GRAPH_COPY.layers}</legend>
            <div className={styles.toggleList}>
              {present.map((group) => (
                <Checkbox
                  key={group}
                  checked={shown.includes(group)}
                  onChange={(event) => toggle(group, event.currentTarget.checked)}
                  label={
                    <span className={styles.toggleLabel}>
                      <svg
                        className={styles.swatch}
                        viewBox="0 0 28 14"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <g className={seriesClass(groupIndex(group))}>
                          <Marker
                            shape={chartSeriesStyle(groupIndex(group)).marker}
                            x={14}
                            y={7}
                            size={4}
                            className={styles.seriesMarker}
                          />
                        </g>
                      </svg>
                      {GRAPH_GROUP_LABELS[group]}
                    </span>
                  }
                />
              ))}
            </div>
          </fieldset>
          <div className={styles.stack}>
            <Button size="sm" onClick={startReplay} disabled={still || replay !== null}>
              {replay !== null ? GRAPH_COPY.replaying : GRAPH_COPY.replay}
            </Button>
            {still ? <p className={styles.mute}>{GRAPH_COPY.stillMotion}</p> : null}
          </div>
        </div>
      }
      explorer={
        <ListExplorer
          label={GRAPH_COPY.modules}
          options={orderedModules(graph).map((node) => ({
            key: node.id,
            text: moduleText(graph, node),
          }))}
          active={visible}
          onActive={setSelected}
        />
      }
      tableActions={
        <CsvActions
          header={GRAPH_COPY.csvHeader}
          rows={graph.edges.map((edge) => [edge.source, edge.target])}
          filename={GRAPH_COPY.fileName}
        />
      }
    />
  );
};

export default GraphLab;
