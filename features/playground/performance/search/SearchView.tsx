import { formatCount, formatMs } from "data/performanceLab/lab";
import {
  SEARCH_COPY,
  SEARCH_MODEL_DEFAULTS,
  SEARCH_STRATEGY_LABELS,
} from "data/performanceLab/search";
import {
  type BarTone,
  Timeline,
  type TimelineRow,
} from "features/playground/architecture/viz/Timeline";
import { formatAmount, type PerfRecord } from "features/playground/performance/model/dataset";
import {
  SEARCH_STRATEGIES,
  type SearchResult,
  simulateTyping,
  type TimelineKind,
  type TypingSimulation,
  typingSchedule,
} from "features/playground/performance/model/search";
import styles from "features/playground/performance/Performance.module.css";
import { TableScroll } from "features/playground/performance/viz/Tables";

const KIND_TONES: Record<TimelineKind, BarTone> = {
  input: "outline",
  search: "solid",
  render: "dashed",
  discarded: "hatched",
};

const LEGEND = (Object.keys(KIND_TONES) as TimelineKind[]).map((kind) => ({
  tone: KIND_TONES[kind],
  label: SEARCH_COPY.modelKinds[kind],
}));

const simulateAll = (searchMs: number): TypingSimulation[] => {
  const { keystrokes, intervalMs, inputMs, renderMs } = SEARCH_MODEL_DEFAULTS;
  const schedule = typingSchedule(keystrokes, intervalMs);
  return SEARCH_STRATEGIES.map((strategy) =>
    simulateTyping(strategy, { keystrokes: schedule, searchMs, inputMs, renderMs })
  );
};

const timelineRows = (simulations: readonly TypingSimulation[]): TimelineRow[] =>
  simulations.flatMap((simulation) => {
    const lanes =
      simulation.strategy === "worker" ? (["main", "worker"] as const) : (["main"] as const);
    return lanes.map((lane) => ({
      id: `${simulation.strategy}-${lane}`,
      label: `${SEARCH_STRATEGY_LABELS[simulation.strategy]}, ${SEARCH_COPY.lanes[lane]}`,
      bars: simulation.spans
        .filter((span) => span.lane === lane)
        .map((span) => ({
          start: span.start,
          end: span.end,
          tone: KIND_TONES[span.kind],
          label: SEARCH_COPY.modelBar(SEARCH_COPY.modelKinds[span.kind], span.keystroke),
        })),
    }));
  });

const timelineEnd = (simulations: readonly TypingSimulation[]) =>
  Math.ceil(
    Math.max(...simulations.flatMap((simulation) => simulation.spans.map((span) => span.end))) / 100
  ) * 100;

/** The typing model for every strategy at once, given how long one search takes. */
export const SearchModel = ({ searchMs, measured }: { searchMs: number; measured: boolean }) => {
  const simulations = simulateAll(searchMs);
  return (
    <div className={styles.stack}>
      <h4 className={styles.modelTitle}>{SEARCH_COPY.modelTitle}</h4>
      <p className={styles.note}>
        {SEARCH_COPY.modelInputs(
          formatMs(searchMs),
          measured ? SEARCH_COPY.modelMeasured : SEARCH_COPY.modelAssumed
        )}
      </p>
      <Timeline
        caption={SEARCH_COPY.modelCaption}
        rows={timelineRows(simulations)}
        end={timelineEnd(simulations)}
        legend={LEGEND}
        headers={SEARCH_COPY.modelHeaders}
        format={formatMs}
      />
      <TableScroll caption={SEARCH_COPY.summaryCaption} captionId="search-model-summary">
        <thead>
          <tr>
            <th scope="col">{SEARCH_COPY.summaryHeaders.strategy}</th>
            <th scope="col">{SEARCH_COPY.summaryHeaders.worstInput}</th>
            <th scope="col">{SEARCH_COPY.summaryHeaders.searches}</th>
            <th scope="col">{SEARCH_COPY.summaryHeaders.discarded}</th>
            <th scope="col">{SEARCH_COPY.summaryHeaders.final}</th>
            <th scope="col">{SEARCH_COPY.summaryHeaders.longest}</th>
          </tr>
        </thead>
        <tbody>
          {simulations.map((simulation) => (
            <tr key={simulation.strategy}>
              <th scope="row">{SEARCH_STRATEGY_LABELS[simulation.strategy]}</th>
              <td className={styles.number}>{formatMs(simulation.worstInputDelay)}</td>
              <td className={styles.number}>{simulation.searchesRun}</td>
              <td className={styles.number}>{simulation.searchesDiscarded}</td>
              <td className={styles.number}>{formatMs(simulation.finalResultsAt)}</td>
              <td className={styles.number}>{formatMs(simulation.longestMainTask)}</td>
            </tr>
          ))}
        </tbody>
      </TableScroll>
    </div>
  );
};

const ResultItem = ({ record }: { record: PerfRecord }) => (
  <li className={styles.resultItem}>
    <span>{record.title}</span>
    <span className={styles.resultVendor}>{record.vendor}</span>
    <span className={styles.number}>{formatAmount(record.amountCents)}</span>
  </li>
);

/** The visible part of a search: the count, and the first matches. */
export const SearchResults = ({
  result,
  pending = false,
}: {
  result: SearchResult;
  pending?: boolean;
}) => {
  const rows = result.rows;
  return (
    <div className={styles.results} data-pending={pending ? "" : undefined}>
      <p className={styles.resultCount}>
        {SEARCH_COPY.results(formatCount(result.total), result.query.trim())}
        {pending ? <span className={styles.rowNote}>{SEARCH_COPY.pending}</span> : null}
      </p>
      {rows.length > 0 ? (
        <ol className={styles.resultList}>
          {rows.map((record) => (
            <ResultItem key={record.id} record={record} />
          ))}
        </ol>
      ) : null}
      {result.total > rows.length ? (
        <p className={styles.note}>{SEARCH_COPY.showing(rows.length)}</p>
      ) : null}
    </div>
  );
};
