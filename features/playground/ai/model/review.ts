import { classify, type ExtractedField } from "features/playground/ai/model/extraction";
import {
  type FieldId,
  type FieldValue,
  installments,
  type Installments,
  parseField,
  schemaFor,
  termTotal,
  type ValidationCode,
} from "features/playground/ai/model/schema";

export type AuditKind =
  "suggested" | "accepted" | "corrected" | "not-stated" | "reverted" | "committed";

/**
 * The review is an append-only log. Nothing is edited in place: a correction is a new event, an
 * undo is a "reverted" event pointing at what it undoes, and the extractor's suggestion stays in
 * the log as the first event for its field, whatever happens to it later.
 */
export interface AuditEvent {
  seq: number;
  actor: "extractor" | "reviewer";
  kind: AuditKind;
  field?: FieldId;
  /** The canonical value the event recorded, or the raw suggestion for "suggested". */
  value?: string | null;
  revertsSeq?: number;
}

export type Decision =
  | { status: "suggested" }
  | { status: "accepted" | "corrected"; value: FieldValue; canonical: string; seq: number }
  | { status: "not-stated"; seq: number };

export type ReviewAction =
  | { type: "accept"; field: FieldId }
  | { type: "correct"; field: FieldId; input: string }
  | { type: "not-stated"; field: FieldId }
  | { type: "undo" }
  | { type: "commit" };

export type ReviewError =
  | { code: "committed" }
  | { code: "nothing-to-accept" }
  | { code: "unchanged" }
  | { code: "required" }
  | { code: "invalid"; validation: ValidationCode }
  | { code: "nothing-to-undo" }
  | { code: "incomplete"; remaining: number };

export type ReviewResult =
  { ok: true; events: readonly AuditEvent[] } | { ok: false; error: ReviewError };

export interface ReviewState {
  decisions: Readonly<Record<FieldId, Decision>>;
  reviewed: number;
  total: number;
  committed: boolean;
  /** The decision an undo would take back, if any. */
  undoable: AuditEvent | null;
}

const DECISIONS: ReadonlySet<AuditKind> = new Set(["accepted", "corrected", "not-stated"]);

export const initialEvents = (fields: readonly ExtractedField[]): AuditEvent[] =>
  fields.map((field, index) => ({
    seq: index + 1,
    actor: "extractor",
    kind: "suggested",
    field: field.id,
    value: field.raw,
  }));

export const deriveReview = (
  fields: readonly ExtractedField[],
  events: readonly AuditEvent[]
): ReviewState => {
  const reverted = new Set(
    events.flatMap((event) => (event.kind === "reverted" ? [event.revertsSeq!] : []))
  );
  const active = events.filter((event) => DECISIONS.has(event.kind) && !reverted.has(event.seq));
  const decisions = Object.fromEntries(
    fields.map((field) => {
      const last = active.findLast((event) => event.field === field.id);
      if (!last) return [field.id, { status: "suggested" }];
      if (last.kind === "not-stated") return [field.id, { status: "not-stated", seq: last.seq }];
      const parsed = parseField(schemaFor(field.id), last.value ?? null);
      if (!parsed.ok) throw new Error(`Audit event ${last.seq} holds an invalid value`);
      return [
        field.id,
        {
          status: last.kind as "accepted" | "corrected",
          value: parsed.value,
          canonical: parsed.canonical,
          seq: last.seq,
        },
      ];
    })
  ) as Record<FieldId, Decision>;
  const committed = events.some((event) => event.kind === "committed");
  return {
    decisions,
    reviewed: fields.filter((field) => decisions[field.id].status !== "suggested").length,
    total: fields.length,
    committed,
    undoable: committed ? null : (active.at(-1) ?? null),
  };
};

const append = (
  events: readonly AuditEvent[],
  event: Omit<AuditEvent, "seq" | "actor">
): ReviewResult => ({
  ok: true,
  events: [...events, { seq: events.length + 1, actor: "reviewer", ...event }],
});

const sameDecision = (decision: Decision, status: Decision["status"], canonical?: string) =>
  decision.status === status && (!("canonical" in decision) || decision.canonical === canonical);

export const applyReview = (
  fields: readonly ExtractedField[],
  events: readonly AuditEvent[],
  action: ReviewAction
): ReviewResult => {
  const state = deriveReview(fields, events);
  if (state.committed) return { ok: false, error: { code: "committed" } };

  switch (action.type) {
    case "accept": {
      const field = fields.find((candidate) => candidate.id === action.field)!;
      const { parsed } = classify(field);
      if (!parsed.ok) return { ok: false, error: { code: "nothing-to-accept" } };
      if (sameDecision(state.decisions[field.id], "accepted", parsed.canonical)) {
        return { ok: false, error: { code: "unchanged" } };
      }
      return append(events, { kind: "accepted", field: field.id, value: parsed.canonical });
    }
    case "correct": {
      const parsed = parseField(schemaFor(action.field), action.input);
      if (!parsed.ok) return { ok: false, error: { code: "invalid", validation: parsed.code } };
      if (sameDecision(state.decisions[action.field], "corrected", parsed.canonical)) {
        return { ok: false, error: { code: "unchanged" } };
      }
      return append(events, { kind: "corrected", field: action.field, value: parsed.canonical });
    }
    case "not-stated": {
      if (schemaFor(action.field).required) return { ok: false, error: { code: "required" } };
      if (state.decisions[action.field].status === "not-stated") {
        return { ok: false, error: { code: "unchanged" } };
      }
      return append(events, { kind: "not-stated", field: action.field, value: null });
    }
    case "undo":
      if (!state.undoable) return { ok: false, error: { code: "nothing-to-undo" } };
      return append(events, {
        kind: "reverted",
        field: state.undoable.field,
        revertsSeq: state.undoable.seq,
      });
    case "commit":
      if (state.reviewed < state.total) {
        return {
          ok: false,
          error: { code: "incomplete", remaining: state.total - state.reviewed },
        };
      }
      return append(events, { kind: "committed" });
  }
};

export type Provenance =
  | { kind: "source"; field: ExtractedField }
  | { kind: "reviewer"; suggestion: string | null }
  | { kind: "not-stated" };

export interface LedgerEntry {
  field: FieldId;
  value: string | null;
  provenance: Provenance;
}

/** What the commit wrote: only reviewed values, each with where it came from. */
export const ledger = (
  fields: readonly ExtractedField[],
  events: readonly AuditEvent[]
): LedgerEntry[] => {
  const state = deriveReview(fields, events);
  if (!state.committed) return [];
  return fields.map((field) => {
    const decision = state.decisions[field.id];
    switch (decision.status) {
      case "accepted":
        return {
          field: field.id,
          value: decision.canonical,
          provenance: { kind: "source", field },
        };
      case "corrected":
        return {
          field: field.id,
          value: decision.canonical,
          provenance: { kind: "reviewer", suggestion: field.raw },
        };
      default:
        return { field: field.id, value: null, provenance: { kind: "not-stated" } };
    }
  });
};

export type Calculation =
  | { status: "waiting"; missing: readonly FieldId[] }
  | { status: "ready"; installments: Installments; total: number; currency: string };

/**
 * Money is calculated by code from reviewed values only. A suggestion never reaches a
 * calculation, so an unreviewed amount can't hide inside a total.
 */
export const calculate = (state: ReviewState): Calculation => {
  const inputs: FieldId[] = ["annualCommitment", "currency", "termMonths"];
  const missing = inputs.filter((id) => {
    const decision = state.decisions[id];
    return decision.status !== "accepted" && decision.status !== "corrected";
  });
  if (missing.length) return { status: "waiting", missing };
  const value = (id: FieldId) => (state.decisions[id] as { value: FieldValue }).value;
  const annual = value("annualCommitment") as number;
  return {
    status: "ready",
    installments: installments(annual, 12),
    total: termTotal(annual, value("termMonths") as number),
    currency: value("currency") as string,
  };
};
