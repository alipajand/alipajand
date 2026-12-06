import { Fragment, type ReactNode } from "react";

import { Button } from "components/hairline/Button/Button";
import { TextField } from "components/hairline/TextField/TextField";
import type { LabDocument } from "data/aiLab/documents";
import { CONFIDENCE_NOTE, FIELD_LABELS, FIELD_UNITS, SIGNAL_LABELS } from "data/aiLab/lab";
import { AUDIT_LABELS, REVIEW_COPY, REVIEW_EXPERIMENT } from "data/aiLab/review";
import styles from "features/playground/ai/Ai.module.css";
import { ConfidenceTag } from "features/playground/ai/ConfidenceTag";
import { Log } from "features/playground/ai/Log";
import { classify, type SourceSpan } from "features/playground/ai/model/extraction";
import {
  type AuditEvent,
  calculate,
  deriveReview,
  type Decision,
  ledger,
} from "features/playground/ai/model/review";
import { type FieldId, formatCents, schemaFor } from "features/playground/ai/model/schema";

export interface ReviewActions {
  select: (field: FieldId) => void;
  accept: (field: FieldId) => void;
  correct: (field: FieldId) => void;
  notStated: (field: FieldId) => void;
  setDraft: (field: FieldId, value: string) => void;
  undo: () => void;
  commit: () => void;
  reset: () => void;
}

interface ReviewViewProps {
  document: LabDocument;
  events: readonly AuditEvent[];
  selected: FieldId;
  actions?: ReviewActions;
  drafts?: Partial<Record<FieldId, string>>;
  errors?: Partial<Record<FieldId, string>>;
  /** A message about the last refused action, such as saving too early. */
  notice?: string | null;
}

const show = (field: FieldId, value: string | null) =>
  value === null ? REVIEW_COPY.noSuggestion : FIELD_UNITS[field](value);

const decisionText = (field: FieldId, decision: Decision) =>
  decision.status === "accepted" || decision.status === "corrected"
    ? `${REVIEW_COPY.status[decision.status]}: ${FIELD_UNITS[field](decision.canonical)}`
    : REVIEW_COPY.status[decision.status];

const Highlighted = ({ text, spans }: { text: string; spans: readonly SourceSpan[] }) => {
  const ranges = spans
    .map((span) => {
      const at = text.indexOf(span.text);
      return at < 0 ? null : ([at + span.match[0], at + span.match[1]] as const);
    })
    .filter((range): range is readonly [number, number] => range !== null)
    .sort((a, b) => a[0] - b[0]);
  const pieces: ReactNode[] = [];
  let cursor = 0;
  ranges.forEach(([start, end], index) => {
    pieces.push(text.slice(cursor, start));
    pieces.push(
      <mark key={index} className={styles.highlight}>
        {text.slice(start, end)}
      </mark>
    );
    cursor = end;
  });
  pieces.push(text.slice(cursor));
  return <>{pieces}</>;
};

export const ReviewView = ({
  document,
  events,
  selected,
  actions,
  drafts = {},
  errors = {},
  notice = null,
}: ReviewViewProps) => {
  const fields = document.fields;
  const state = deriveReview(fields, events);
  const calculation = calculate(state);
  const saved = ledger(fields, events);
  const selectedField = fields.find((field) => field.id === selected)!;

  return (
    <div className={styles.stack}>
      <p className={styles.status} id="review-progress">
        <b>{REVIEW_COPY.reviewed(state.reviewed, state.total)}</b>
      </p>
      <div className={styles.split}>
        <section className={styles.panel} aria-labelledby="review-source">
          <h4 className={styles.panelTitle} id="review-source">
            {REVIEW_COPY.source} · {FIELD_LABELS[selected]}
          </h4>
          <p className={styles.mute}>{REVIEW_COPY.sourceTitle}</p>
          {document.lines.map((line, index) => (
            <blockquote key={index} className={styles.clause}>
              <span className={styles.clauseMeta}>{REVIEW_COPY.pageOnly(line.page)}</span>
              <Highlighted text={line.text} spans={selectedField.sources} />
            </blockquote>
          ))}
        </section>
        <section className={styles.tight} aria-labelledby="review-fields">
          <h4 className={styles.panelTitle} id="review-fields">
            {REVIEW_COPY.fields}
          </h4>
          <p className={styles.mute}>{CONFIDENCE_NOTE}</p>
          <ul className={styles.list}>
            {fields.map((field) => {
              const { confidence, reasons, parsed } = classify(field);
              const decision = state.decisions[field.id];
              const titleId = `review-field-${field.id}`;
              const optional = !schemaFor(field.id).required;
              const locked = state.committed;
              return (
                <li
                  key={field.id}
                  className={styles.fieldCard}
                  data-decided={decision.status !== "suggested" ? "" : undefined}
                >
                  <div className={styles.fieldHead}>
                    <h5 className={styles.fieldTitle} id={titleId}>
                      {FIELD_LABELS[field.id]}
                    </h5>
                    <ConfidenceTag confidence={confidence} />
                  </div>
                  <dl className={styles.facts}>
                    <dt>{REVIEW_COPY.suggestion}</dt>
                    <dd className={styles.mono}>{show(field.id, field.raw)}</dd>
                    <dt>{REVIEW_COPY.why}</dt>
                    <dd>{reasons.map((reason) => SIGNAL_LABELS[reason]).join("; ")}</dd>
                    <dt>{REVIEW_COPY.source}</dt>
                    <dd>
                      {field.sources
                        .map((source) => REVIEW_COPY.page(source.page, source.clause))
                        .join("; ") || "—"}
                    </dd>
                    <dt>{REVIEW_COPY.decision}</dt>
                    <dd>
                      <b>{decisionText(field.id, decision)}</b>
                    </dd>
                  </dl>
                  {actions && !locked ? (
                    <>
                      <div className={styles.buttonRow}>
                        <Button
                          size="sm"
                          variant="quiet"
                          aria-pressed={selected === field.id}
                          onClick={() => actions.select(field.id)}
                          aria-describedby={titleId}
                        >
                          {selected === field.id ? REVIEW_COPY.shownSource : REVIEW_COPY.showSource}
                        </Button>
                        {parsed.ok ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => actions.accept(field.id)}
                            aria-describedby={titleId}
                          >
                            {REVIEW_COPY.confirm}
                          </Button>
                        ) : null}
                        {optional ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => actions.notStated(field.id)}
                            aria-describedby={titleId}
                          >
                            {REVIEW_COPY.notStated}
                          </Button>
                        ) : null}
                      </div>
                      <form
                        className={styles.correction}
                        onSubmit={(event) => {
                          event.preventDefault();
                          actions.correct(field.id);
                        }}
                      >
                        <TextField
                          size="sm"
                          label={REVIEW_COPY.correctLabel(FIELD_LABELS[field.id])}
                          value={drafts[field.id] ?? ""}
                          error={errors[field.id]}
                          autoComplete="off"
                          onChange={(event) => actions.setDraft(field.id, event.target.value)}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          type="submit"
                          aria-describedby={titleId}
                        >
                          {REVIEW_COPY.correct}
                        </Button>
                      </form>
                    </>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      {actions ? (
        <div className={styles.tight}>
          <div className={styles.buttonRow}>
            <Button
              size="sm"
              variant="solid"
              disabled={state.committed}
              onClick={actions.commit}
              aria-describedby="review-progress"
            >
              {REVIEW_COPY.commit}
            </Button>
            <Button size="sm" variant="outline" disabled={!state.undoable} onClick={actions.undo}>
              {REVIEW_COPY.undo}
            </Button>
            <Button size="sm" variant="quiet" onClick={actions.reset}>
              {REVIEW_COPY.reset}
            </Button>
          </div>
          {notice ? (
            <p className={styles.verdict} data-tone="warning">
              {notice}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className={styles.split}>
        <section className={styles.panel} aria-labelledby="review-calculations">
          <h4 className={styles.panelTitle} id="review-calculations">
            {REVIEW_COPY.calculations}
          </h4>
          {calculation.status === "waiting" ? (
            <p className={styles.text}>
              {REVIEW_COPY.calculationWaiting(
                calculation.missing.map((id) => FIELD_LABELS[id].toLowerCase()).join(", ")
              )}
            </p>
          ) : (
            <>
              <dl className={styles.facts}>
                <dt>{REVIEW_COPY.monthly}</dt>
                <dd className={styles.mono}>
                  {REVIEW_COPY.monthlyValue(
                    calculation.installments.count,
                    formatCents(calculation.installments.regular),
                    formatCents(calculation.installments.final),
                    calculation.currency
                  )}
                </dd>
                <dt>{REVIEW_COPY.termTotal}</dt>
                <dd className={styles.mono}>
                  {calculation.currency} {formatCents(calculation.total)}
                </dd>
              </dl>
              <p className={styles.mute}>
                {REVIEW_COPY.calculatedNote}{" "}
                {state.committed ? REVIEW_COPY.savedNote : REVIEW_COPY.draftNote}
              </p>
            </>
          )}
        </section>
        <section className={styles.panel} aria-labelledby="review-ledger">
          <h4 className={styles.panelTitle} id="review-ledger">
            {REVIEW_COPY.ledger}
          </h4>
          {saved.length === 0 ? (
            <p className={styles.text}>{REVIEW_COPY.ledgerEmpty}</p>
          ) : (
            <dl className={styles.facts}>
              {saved.map((entry) => (
                <Fragment key={entry.field}>
                  <dt>{FIELD_LABELS[entry.field]}</dt>
                  <dd>
                    <b>
                      {entry.value === null
                        ? REVIEW_COPY.status["not-stated"]
                        : FIELD_UNITS[entry.field](entry.value)}
                    </b>
                    <br />
                    <span className={styles.mute}>
                      {entry.provenance.kind === "source"
                        ? REVIEW_COPY.provenance.source(
                            entry.provenance.field.sources[0].page,
                            entry.provenance.field.sources[0].clause
                          )
                        : entry.provenance.kind === "reviewer"
                          ? REVIEW_COPY.provenance.reviewer(entry.provenance.suggestion)
                          : REVIEW_COPY.provenance["not-stated"]}
                    </span>
                  </dd>
                </Fragment>
              ))}
            </dl>
          )}
        </section>
      </div>
      <Log
        name="review"
        title={REVIEW_COPY.audit}
        empty=""
        entries={events.map((event) => ({
          id: event.seq,
          text: REVIEW_COPY.auditEntry(
            event.seq,
            REVIEW_COPY.actors[event.actor],
            event.field ? FIELD_LABELS[event.field] : null,
            event.kind === "reverted"
              ? `${AUDIT_LABELS.reverted} ${REVIEW_COPY.undid(event.revertsSeq!)}`
              : AUDIT_LABELS[event.kind],
            event.kind === "reverted" || event.kind === "committed"
              ? undefined
              : event.value === null || event.value === undefined
                ? undefined
                : event.value
          ),
        }))}
      />
      <p className={styles.mute}>{REVIEW_EXPERIMENT.footer}</p>
    </div>
  );
};
