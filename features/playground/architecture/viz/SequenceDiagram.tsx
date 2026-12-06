import type { CSSProperties } from "react";

import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import styles from "features/playground/architecture/viz/Viz.module.css";

export interface SequenceMessage {
  id: string | number;
  from: string;
  to: string;
  label: string;
  /** Shown before the label, such as the time. */
  meta?: string;
  /** A message that was dropped or ignored is drawn dashed. */
  muted?: boolean;
}

export interface SequenceDiagramProps {
  caption: string;
  participants: readonly { id: string; label: string }[];
  messages: readonly SequenceMessage[];
  /** Highlights the most recent message. */
  highlightLast?: boolean;
  empty: string;
  describe: (from: string, to: string) => string;
}

/**
 * A sequence diagram as an ordered list: each message is a list item with its text, and the
 * arrow between lifelines is decoration. Screen readers get the list, with who sent what to whom.
 */
export const SequenceDiagram = ({
  caption,
  participants,
  messages,
  highlightLast = false,
  empty,
  describe,
}: SequenceDiagramProps) => {
  const column = (id: string) => participants.findIndex((participant) => participant.id === id);
  const label = (id: string) =>
    participants.find((participant) => participant.id === id)?.label ?? id;
  return (
    <figure className={styles.sequence}>
      <figcaption className={styles.caption}>{caption}</figcaption>
      <div
        className={styles.sequenceScroll}
        role="region"
        aria-label={caption}
        tabIndex={0}
        style={{ "--lanes": participants.length } as CSSProperties}
      >
        <div className={styles.sequenceHead} aria-hidden="true">
          {participants.map((participant) => (
            <span key={participant.id}>{participant.label}</span>
          ))}
        </div>
        {messages.length === 0 ? (
          <p className={styles.sequenceEmpty}>{empty}</p>
        ) : (
          <ol className={styles.sequenceList}>
            {messages.map((message, index) => {
              const from = column(message.from);
              const to = column(message.to);
              const self = from === to;
              return (
                <li
                  key={message.id}
                  className={styles.message}
                  data-current={highlightLast && index === messages.length - 1 ? "" : undefined}
                  data-muted={message.muted ? "" : undefined}
                  style={
                    {
                      "--from": Math.min(from, to),
                      "--to": Math.max(from, to),
                    } as CSSProperties
                  }
                >
                  <span
                    className={styles.arrow}
                    data-direction={self ? "self" : to > from ? "right" : "left"}
                    aria-hidden="true"
                  />
                  <span className={styles.messageText}>
                    {message.meta ? (
                      <span className={styles.messageMeta}>{message.meta}</span>
                    ) : null}
                    <VisuallyHidden>{`${describe(label(message.from), label(message.to))}: `}</VisuallyHidden>
                    {message.label}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </figure>
  );
};
