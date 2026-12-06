import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import {
  LIFECYCLE_COPY,
  LIFECYCLE_EVENT_LABELS,
  LIFECYCLE_STATUS_LABELS,
} from "data/architectureLab/requests";
import {
  LIFECYCLE_STATUSES,
  LIFECYCLE_TRANSITIONS,
  type LifecycleEvent,
  type LifecycleState,
} from "features/playground/architecture/model/lifecycle";
import styles from "features/playground/architecture/Architecture.module.css";
import { EventLog } from "features/playground/architecture/viz/EventLog";
import { StateDiagram } from "features/playground/architecture/viz/StateDiagram";

const screenText = (state: LifecycleState): string => {
  const { screen } = LIFECYCLE_COPY;
  switch (state.status) {
    case "idle":
      return screen.idle;
    case "loading":
      return state.shownRequestId !== null
        ? `${screen.loading(state.attempt)} ${screen.keeping(state.shownRequestId)}`
        : screen.loading(state.attempt);
    case "success":
      return screen.success(state.shownRequestId ?? state.requestId);
    case "error":
      return state.failure === "timed-out" ? screen.timedOut : screen.rejected;
    case "cancelled":
      return screen.cancelled;
  }
};

export const LifecycleView = ({ state }: { state: LifecycleState }) => (
  <div className={styles.stack}>
    <StateDiagram
      caption={LIFECYCLE_COPY.diagram}
      columns={[["idle"], ["loading"], ["success", "error", "cancelled"]]}
      labels={LIFECYCLE_STATUS_LABELS}
      current={state.status}
      currentLabel={LIFECYCLE_COPY.current}
    />
    <div className={styles.screen}>
      <h4 className={styles.screenTitle}>{LIFECYCLE_COPY.screenTitle}</h4>
      <p>{screenText(state)}</p>
    </div>
    <EventLog
      name="lifecycle"
      title={LIFECYCLE_COPY.history}
      entries={state.history.map((entry) => ({
        id: entry.step,
        time: `${entry.step}.`,
        text: LIFECYCLE_COPY.historyEntry(
          LIFECYCLE_EVENT_LABELS[entry.event],
          entry.from,
          entry.to,
          entry.requestId,
          entry.attempt
        ),
      }))}
    />
    <Disclosure summary={LIFECYCLE_COPY.transitions}>
      <div
        className={styles.tableScroll}
        role="region"
        aria-label={LIFECYCLE_COPY.transitions}
        tabIndex={0}
      >
        <table className={styles.table}>
          <caption className={styles.tableCaption}>{LIFECYCLE_COPY.transitions}</caption>
          <thead>
            <tr>
              <th scope="col">{LIFECYCLE_COPY.transitionHeaders.from}</th>
              <th scope="col">{LIFECYCLE_COPY.transitionHeaders.event}</th>
              <th scope="col">{LIFECYCLE_COPY.transitionHeaders.to}</th>
            </tr>
          </thead>
          <tbody>
            {LIFECYCLE_STATUSES.flatMap((from) =>
              (Object.entries(LIFECYCLE_TRANSITIONS[from]) as [LifecycleEvent, string][]).map(
                ([event, to]) => (
                  <tr
                    key={`${from}-${event}`}
                    data-current={from === state.status ? "" : undefined}
                  >
                    <th scope="row">{LIFECYCLE_STATUS_LABELS[from]}</th>
                    <td>{LIFECYCLE_EVENT_LABELS[event]}</td>
                    <td>{to}</td>
                  </tr>
                )
              )
            )}
          </tbody>
        </table>
      </div>
    </Disclosure>
  </div>
);
