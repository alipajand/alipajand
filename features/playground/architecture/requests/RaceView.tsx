import {
  RACE_COPY,
  RACE_EVENT_TEXT,
  RACE_POLICY_LABELS,
  RACE_POLICY_SHORT,
} from "data/architectureLab/requests";
import { formatMs } from "data/architectureLab/lab";
import {
  isMismatch,
  RACE_POLICIES,
  type RacePolicy,
  type RaceScreen,
} from "features/playground/architecture/model/requests";
import styles from "features/playground/architecture/Architecture.module.css";
import {
  framesUntil,
  raceEnd,
  raceTimelineRows,
  type RaceTraces,
  screenAt,
} from "features/playground/architecture/requests/race";
import { EventLog } from "features/playground/architecture/viz/EventLog";
import { Timeline } from "features/playground/architecture/viz/Timeline";

const SearchScreen = ({ policy, screen }: { policy: RacePolicy; screen: RaceScreen }) => {
  const wrong = isMismatch(screen);
  return (
    <section
      className={styles.screen}
      data-wrong={wrong ? "" : undefined}
      aria-label={RACE_POLICY_LABELS[policy]}
    >
      <h4 className={styles.screenTitle}>{RACE_POLICY_LABELS[policy]}</h4>
      <dl className={styles.facts}>
        <div>
          <dt>{RACE_COPY.input}</dt>
          <dd className={styles.mono}>{screen.input ? `“${screen.input}”` : RACE_COPY.nothing}</dd>
        </div>
        <div>
          <dt>{RACE_COPY.status}</dt>
          <dd>
            {screen.status === "error" && screen.errorQuery
              ? RACE_COPY.errorFor(screen.errorQuery)
              : RACE_COPY.statusLabels[screen.status]}
          </dd>
        </div>
        <div>
          <dt>{RACE_COPY.showing}</dt>
          <dd className={styles.mono}>
            {screen.shownQuery === null
              ? RACE_COPY.nothing
              : `“${screen.shownQuery}”, ${RACE_COPY.results(screen.results.length)}`}
          </dd>
        </div>
      </dl>
      <p className={styles.verdict} data-tone={wrong ? "warning" : "ok"}>
        {wrong ? RACE_COPY.mismatch : RACE_COPY.match}
      </p>
    </section>
  );
};

interface RaceViewProps {
  traces: RaceTraces;
  time: number;
  detail: RacePolicy;
}

/** The three policies' screens at one moment, and the selected policy's requests and events. */
export const RaceView = ({ traces, time, detail }: RaceViewProps) => {
  const trace = traces[detail];
  return (
    <div className={styles.stack}>
      <div className={styles.screens}>
        {RACE_POLICIES.map((policy) => (
          <SearchScreen key={policy} policy={policy} screen={screenAt(traces[policy], time)} />
        ))}
      </div>
      <div className={styles.split}>
        <Timeline
          caption={RACE_COPY.timeline(RACE_POLICY_SHORT[detail])}
          rows={raceTimelineRows(trace, time)}
          end={raceEnd(traces)}
          cursor={time < raceEnd(traces) ? time : null}
          legend={(["solid", "outline", "hatched", "dashed"] as const).map((tone) => ({
            tone,
            label: RACE_COPY.legend[tone],
          }))}
          headers={RACE_COPY.headers}
          format={formatMs}
        />
        <EventLog
          name={`race-${detail}`}
          entries={framesUntil(trace, time).map((frame, index) => ({
            id: index,
            time: formatMs(frame.time),
            text: RACE_EVENT_TEXT[frame.event.kind](frame.event.query ?? "", frame.event.attempt),
            tone:
              frame.event.kind === "discard" || frame.event.kind === "abort"
                ? "ok"
                : frame.event.kind === "apply" && isMismatch(frame.screen)
                  ? "warning"
                  : undefined,
          }))}
        />
      </div>
      <p className={styles.panelNote}>
        {RACE_COPY.stats(trace.stats.sent, trace.stats.discarded, trace.stats.aborted)}
      </p>
    </div>
  );
};
