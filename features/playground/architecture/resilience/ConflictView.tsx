import { Button } from "components/hairline/Button/Button";
import { TextArea } from "components/hairline/TextField/TextField";
import { CONFLICT_COPY, CONFLICT_EVENT_TEXT } from "data/architectureLab/resilience";
import styles from "features/playground/architecture/Architecture.module.css";
import {
  type ConflictAction,
  type ConflictWorld,
  isStale,
  TAB_IDS,
} from "features/playground/architecture/model/conflict";
import { EventLog } from "features/playground/architecture/viz/EventLog";

interface ConflictViewProps {
  world: ConflictWorld;
  dispatch?: (action: ConflictAction) => void;
}

export const ConflictView = ({ world, dispatch }: ConflictViewProps) => (
  <div className={styles.stack}>
    <div className={styles.screens} data-columns="3">
      {TAB_IDS.map((tab) => {
        const state = world.tabs[tab];
        const stale = isStale(world, tab);
        return (
          <section
            key={tab}
            className={styles.screen}
            data-wrong={state.result === "overwrote" ? "" : undefined}
            aria-labelledby={`conflict-${tab}`}
          >
            <h4 id={`conflict-${tab}`} className={styles.screenTitle}>
              {CONFLICT_COPY.tab(tab)}
            </h4>
            {stale && world.notify ? (
              <p className={styles.verdict} data-tone="warning" role="note">
                {CONFLICT_COPY.stale}
              </p>
            ) : null}
            <TextArea
              label={CONFLICT_COPY.field(tab)}
              hint={CONFLICT_COPY.basedOn(state.base.version)}
              size="sm"
              rows={3}
              value={state.draft}
              readOnly={!dispatch}
              onChange={
                dispatch
                  ? (event) => dispatch({ type: "edit", tab, value: event.target.value })
                  : undefined
              }
            />
            {dispatch ? (
              <div className={styles.buttonRow}>
                <Button
                  size="sm"
                  variant="solid"
                  onClick={() => dispatch({ type: "save", tab })}
                  aria-label={CONFLICT_COPY.saveName(tab)}
                >
                  {CONFLICT_COPY.save}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => dispatch({ type: "reload", tab })}
                  aria-label={CONFLICT_COPY.reloadName(tab)}
                >
                  {CONFLICT_COPY.reload}
                </Button>
              </div>
            ) : null}
            {state.result ? (
              <p className={styles.verdict} data-tone={state.result === "saved" ? "ok" : "warning"}>
                {CONFLICT_COPY.result[state.result]}
              </p>
            ) : null}
          </section>
        );
      })}
      <section className={styles.screen} aria-labelledby="conflict-server">
        <h4 id="conflict-server" className={styles.screenTitle}>
          {CONFLICT_COPY.server}
        </h4>
        <p className={styles.mono}>{CONFLICT_COPY.serverValue(world.server.version)}</p>
        <p>{world.server.value}</p>
        <p className={styles.verdict} data-tone={world.lostUpdates ? "warning" : undefined}>
          {CONFLICT_COPY.lost(world.lostUpdates)}
        </p>
      </section>
    </div>
    <EventLog
      name="conflict"
      entries={world.log.map((event) => ({
        id: event.step,
        text: CONFLICT_EVENT_TEXT[event.kind](event.tab, event.version),
        tone:
          event.kind === "lost-update" ? "warning" : event.kind === "conflict" ? "ok" : undefined,
      }))}
    />
  </div>
);
