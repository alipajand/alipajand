"use client";

import { useState } from "react";

import { announce } from "components/lab/announcer";
import { SUBSCRIPTION } from "data/aiLab/documents";
import { FIELD_LABELS, VALIDATION_MESSAGES } from "data/aiLab/lab";
import { REVIEW_COPY, REVIEW_ERRORS } from "data/aiLab/review";
import {
  applyReview,
  type AuditEvent,
  deriveReview,
  initialEvents,
  type ReviewAction,
} from "features/playground/ai/model/review";
import type { FieldId } from "features/playground/ai/model/schema";
import { ReviewView } from "features/playground/ai/review/ReviewView";

const FIELDS = SUBSCRIPTION.fields;

const ReviewLab = () => {
  const [events, setEvents] = useState<readonly AuditEvent[]>(() => initialEvents(FIELDS));
  const [selected, setSelected] = useState<FieldId>(FIELDS[0].id);
  const [drafts, setDrafts] = useState<Partial<Record<FieldId, string>>>({});
  const [errors, setErrors] = useState<Partial<Record<FieldId, string>>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const run = (action: ReviewAction): boolean => {
    const result = applyReview(FIELDS, events, action);
    const field = "field" in action ? action.field : null;
    if (!result.ok) {
      const message =
        result.error.code === "invalid"
          ? VALIDATION_MESSAGES[result.error.validation]
          : REVIEW_ERRORS[result.error.code];
      if (field && result.error.code === "invalid") {
        setErrors((current) => ({ ...current, [field]: message }));
      } else {
        setNotice(message);
      }
      announce(field ? `${FIELD_LABELS[field]}: ${message}` : message);
      return false;
    }
    setEvents(result.events);
    setNotice(null);
    if (field) setErrors((current) => ({ ...current, [field]: undefined }));

    const state = deriveReview(FIELDS, result.events);
    if (action.type === "commit") {
      announce(REVIEW_COPY.announceSaved);
    } else if (action.type === "undo") {
      const undone = result.events.at(-1)!.field!;
      announce(REVIEW_COPY.announceUndo(FIELD_LABELS[undone]));
    } else if (field) {
      announce(
        REVIEW_COPY.announceDecision(
          FIELD_LABELS[field],
          REVIEW_COPY.status[state.decisions[field].status],
          state.reviewed,
          state.total
        )
      );
    }
    return true;
  };

  return (
    <ReviewView
      document={SUBSCRIPTION}
      events={events}
      selected={selected}
      drafts={drafts}
      errors={errors}
      notice={notice}
      actions={{
        select: (field) => setSelected(field),
        accept: (field) => {
          setSelected(field);
          run({ type: "accept", field });
        },
        notStated: (field) => {
          setSelected(field);
          run({ type: "not-stated", field });
        },
        correct: (field) => {
          setSelected(field);
          if (run({ type: "correct", field, input: drafts[field] ?? "" })) {
            setDrafts((current) => ({ ...current, [field]: "" }));
          }
        },
        setDraft: (field, value) => {
          setDrafts((current) => ({ ...current, [field]: value }));
          setErrors((current) => ({ ...current, [field]: undefined }));
        },
        undo: () => run({ type: "undo" }),
        commit: () => run({ type: "commit" }),
        reset: () => {
          setEvents(initialEvents(FIELDS));
          setSelected(FIELDS[0].id);
          setDrafts({});
          setErrors({});
          setNotice(null);
          announce(REVIEW_COPY.announceReset);
        },
      }}
    />
  );
};

export default ReviewLab;
