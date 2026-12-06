import type { AuditKind, ReviewError } from "features/playground/ai/model/review";

export const REVIEW_EXPERIMENT = {
  id: "contract-review",
  title: "Contract extraction review",
  summary:
    "Four values extracted from a synthetic subscription agreement, each with its confidence class, its reasons and the clause it came from. Confirm, correct or mark each one, then save. Only saved values reach the record, and only reviewed values reach the calculations.",
  notes: [
    "A suggested value and a reviewed one are different types, not the same value with a flag. The record and the calculations accept only reviewed values, so a suggestion can't slip into a total by accident.",
    "The review is an append-only log. A correction is a new event, an undo is an event that points at what it reverses, and the extractor's original suggestion stays in the log for good.",
    "Saving is the approval boundary: it is refused until every field has a decision, and after it the review is locked. In LedgerGuard the same write also compares versions, so two reviewers can't silently overwrite each other.",
    "Corrections pass the same schema as the extractor's output, so a person can't save a value the pipeline would have rejected. Errors are shown beside the field and announced.",
    "Monthly payments and the term total are calculated in code, in whole cents, from reviewed values. The last payment carries the rounding remainder, so the payments always add up to the reviewed amount.",
  ],
  footer:
    "No model inference, real financial transaction, document upload or persistent storage happens in this demonstration.",
};

export const AUDIT_LABELS: Readonly<Record<AuditKind, string>> = {
  suggested: "suggested",
  accepted: "confirmed as extracted",
  corrected: "corrected",
  "not-stated": "marked not stated",
  reverted: "undone",
  committed: "saved reviewed values",
};

export const REVIEW_ERRORS: Readonly<Record<Exclude<ReviewError["code"], "invalid">, string>> = {
  committed: "The review has been saved and is locked.",
  "nothing-to-accept": "There is no valid suggestion to confirm. Enter a value instead.",
  unchanged: "That is already the recorded decision.",
  required: "This field is required, so it can't be marked not stated.",
  "nothing-to-undo": "There is nothing to undo.",
  incomplete: "Review every field before saving.",
};

export const REVIEW_COPY = {
  source: "Source",
  sourceTitle: "Subscription agreement, Larkspur Data Services",
  page: (page: number, clause: string) => `Page ${page}, ${clause}`,
  pageOnly: (page: number) => `Page ${page}`,
  fields: "Extracted fields",
  reviewed: (done: number, total: number) => `${done} of ${total} extracted fields reviewed`,
  suggestion: "Suggestion",
  noSuggestion: "No value found",
  decision: "Decision",
  status: {
    suggested: "Not reviewed",
    accepted: "Confirmed",
    corrected: "Corrected",
    "not-stated": "Not stated",
  },
  why: "Why",
  showSource: "Show source",
  shownSource: "Source shown",
  confirm: "Confirm",
  correctLabel: (field: string) => `Corrected ${field.toLowerCase()}`,
  correct: "Save correction",
  notStated: "Not stated",
  undo: "Undo last decision",
  commit: "Save reviewed values",
  reset: "Reset simulation",
  calculations: "Calculated from reviewed values",
  calculationWaiting: (fields: string) => `Waiting for reviewed values: ${fields}.`,
  monthly: "Monthly payments",
  monthlyValue: (count: number, regular: string, final: string, currency: string) =>
    regular === final
      ? `${count} × ${currency} ${regular}`
      : `${count - 1} × ${currency} ${regular}, then ${currency} ${final}`,
  termTotal: "Total over the term",
  calculatedNote: "Calculated in code, in whole cents. Not extracted.",
  draftNote: "From reviewed values that are not saved yet.",
  savedNote: "From saved values.",
  audit: "Audit log",
  auditEntry: (seq: number, actor: string, field: string | null, action: string, value?: string) =>
    `${seq}. ${actor}${field ? `, ${field}` : ""}: ${action}${value ? ` (${value})` : ""}`,
  actors: { extractor: "Extractor", reviewer: "You" },
  undid: (seq: number) => `event ${seq}`,
  ledger: "Saved record",
  ledgerEmpty: "Nothing saved. Values reach the record only when you save the review.",
  provenance: {
    source: (page: number, clause: string) =>
      `From the document, page ${page}, ${clause}; confirmed by you`,
    reviewer: (suggestion: string | null) =>
      suggestion === null
        ? "Entered by you; nothing was extracted"
        : `Corrected by you; the extractor suggested ${suggestion}`,
    "not-stated": "Recorded as not stated in the document",
  },
  announceDecision: (field: string, status: string, done: number, total: number) =>
    `${field}: ${status}. ${done} of ${total} reviewed.`,
  announceUndo: (field: string) => `Undid the last decision on ${field}.`,
  announceSaved: "Reviewed values saved. The review is locked.",
  announceReset: "Review reset.",
};
