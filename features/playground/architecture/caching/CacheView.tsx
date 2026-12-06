import {
  CACHE_COPY,
  CACHE_MESSAGE_TEXT,
  CACHE_PARTICIPANT_LABELS,
} from "data/architectureLab/caching";
import { CLOCK_LABELS } from "data/architectureLab/lab";
import {
  CACHE_VIEWERS,
  type CacheSnapshot,
  type Participant,
} from "features/playground/architecture/model/cache";
import styles from "features/playground/architecture/Architecture.module.css";
import { SequenceDiagram } from "features/playground/architecture/viz/SequenceDiagram";

const PARTICIPANTS: readonly Participant[] = ["A", "B", "cache", "server"];

export const CacheView = ({ snapshot }: { snapshot: CacheSnapshot }) => {
  const inFlight = snapshot.inFlight;
  return (
    <div className={styles.stack}>
      <div className={styles.screens} data-columns="4">
        {CACHE_VIEWERS.map((viewer) => {
          const state = snapshot.viewers[viewer];
          const outdated = state.shown !== null && state.shown < snapshot.serverVersion;
          return (
            <section
              key={viewer}
              className={styles.screen}
              data-muted={state.mounted ? undefined : ""}
              aria-label={CACHE_PARTICIPANT_LABELS[viewer]}
            >
              <h4 className={styles.screenTitle}>{CACHE_PARTICIPANT_LABELS[viewer]}</h4>
              {!state.mounted ? (
                <p className={styles.mute}>{CACHE_COPY.unmounted}</p>
              ) : (
                <>
                  <p>
                    {state.shown === null ? CACHE_COPY.nothing : CACHE_COPY.shows(state.shown)}
                    {state.shown !== null ? (
                      <span className={styles.tag} data-tone={outdated ? "warning" : undefined}>
                        {outdated ? CACHE_COPY.outdated : CACHE_COPY.current}
                      </span>
                    ) : null}
                  </p>
                  {state.loading ? <p className={styles.mute}>{CACHE_COPY.loading}</p> : null}
                </>
              )}
            </section>
          );
        })}
        <section className={styles.screen} aria-label={CACHE_COPY.cacheTitle}>
          <h4 className={styles.screenTitle}>{CACHE_COPY.cacheTitle}</h4>
          <p>
            {snapshot.policy === "none" || !snapshot.entry
              ? CACHE_COPY.cacheEmpty
              : CACHE_COPY.entry(
                  snapshot.entry.version,
                  snapshot.time - snapshot.entry.fetchedAt,
                  snapshot.entry.stale
                )}
          </p>
          <p className={styles.mute}>
            {inFlight.length
              ? CACHE_COPY.inFlight(
                  inFlight.length,
                  inFlight.every((request) => request.background)
                )
              : CACHE_COPY.idle}
          </p>
        </section>
        <section className={styles.screen} aria-label={CACHE_COPY.serverTitle}>
          <h4 className={styles.screenTitle}>{CACHE_COPY.serverTitle}</h4>
          <p>{CACHE_COPY.serverVersion(snapshot.serverVersion)}</p>
          <p className={styles.mute}>{CLOCK_LABELS.time(snapshot.time)}</p>
        </section>
      </div>
      <p className={styles.panelNote}>{CACHE_COPY.stats(snapshot.stats)}</p>
      <SequenceDiagram
        caption={CACHE_COPY.sequence}
        participants={PARTICIPANTS.map((id) => ({ id, label: CACHE_PARTICIPANT_LABELS[id] }))}
        messages={snapshot.messages.map((message) => ({
          id: message.step,
          from: message.from,
          to: message.to,
          meta: `${(message.time / 1000).toFixed(1)} s`,
          label: CACHE_MESSAGE_TEXT[message.kind](message.version),
          muted: message.kind === "abort" || message.kind === "evict",
        }))}
        highlightLast
        empty={CACHE_COPY.sequenceEmpty}
        describe={CACHE_COPY.describe}
      />
    </div>
  );
};
