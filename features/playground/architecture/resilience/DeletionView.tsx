import { Button } from "components/hairline/Button/Button";
import { CLOCK_LABELS } from "data/architectureLab/lab";
import {
  DELETION_COPY,
  DELETION_EVENT_TEXT,
  DELETION_ITEMS,
} from "data/architectureLab/resilience";
import styles from "features/playground/architecture/Architecture.module.css";
import type { DeletionSnapshot } from "features/playground/architecture/model/deletion";
import { EventLog } from "features/playground/architecture/viz/EventLog";

export const deletionLabel = (id: string) =>
  DELETION_ITEMS.find((item) => item.id === id)?.label ?? id;

interface DeletionViewProps {
  snapshot: DeletionSnapshot;
  onDelete?: (id: string) => void;
}

export const DeletionView = ({ snapshot, onDelete }: DeletionViewProps) => (
  <div className={styles.stack}>
    <div className={styles.screens} data-columns="2">
      <section className={styles.screen} aria-labelledby="deletion-visible">
        <h4 id="deletion-visible" className={styles.screenTitle}>
          {DELETION_COPY.listTitle}
        </h4>
        {snapshot.visible.length === 0 ? (
          <p className={styles.mute}>{DELETION_COPY.empty}</p>
        ) : (
          <ul className={styles.rowList}>
            {snapshot.visible.map((item) => (
              <li key={item.id} className={styles.rowItem}>
                <span>{item.label}</span>
                {onDelete ? (
                  <Button
                    size="sm"
                    variant="quiet"
                    onClick={() => onDelete(item.id)}
                    aria-label={DELETION_COPY.deleteName(item.label)}
                  >
                    {DELETION_COPY.delete}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        {snapshot.deletions.length ? (
          <>
            <p className={styles.panelNote}>{DELETION_COPY.pending}</p>
            <ul className={styles.facts}>
              {snapshot.deletions.map((deletion) => (
                <li key={deletion.id} className={styles.mute}>
                  {deletion.status === "pending"
                    ? DELETION_COPY.deleting(
                        deletionLabel(deletion.id),
                        (deletion.sendAt - snapshot.time) / 1000
                      )
                    : DELETION_COPY.sending(deletionLabel(deletion.id))}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
      <section className={styles.screen} aria-labelledby="deletion-server">
        <h4 id="deletion-server" className={styles.screenTitle}>
          {DELETION_COPY.serverTitle}
        </h4>
        <ul className={styles.facts}>
          {snapshot.server.map((item) => (
            <li key={item.id}>{item.label}</li>
          ))}
        </ul>
        <p className={styles.mute}>{CLOCK_LABELS.time(snapshot.time)}</p>
      </section>
    </div>
    <EventLog
      name="deletion"
      entries={snapshot.events.map((event) => ({
        id: event.step,
        time: `${(event.time / 1000).toFixed(1)} s`,
        text: DELETION_EVENT_TEXT[event.kind](deletionLabel(event.item)),
        tone:
          event.kind === "rejected" || event.kind === "too-late"
            ? "warning"
            : event.kind === "undo"
              ? "ok"
              : undefined,
      }))}
    />
  </div>
);
