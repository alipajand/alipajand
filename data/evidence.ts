/**
 * How a public number or figure was produced. Every figure on the site carries one of these
 * (Portfolio 2.0 evidence rules); EvidenceBadge renders the label and its meaning.
 */
export type EvidenceKind = "measured" | "reported" | "simulated" | "illustrative";

export const EVIDENCE_KINDS: readonly EvidenceKind[] = [
  "measured",
  "reported",
  "simulated",
  "illustrative",
];

export const EVIDENCE_LABELS: Record<EvidenceKind, string> = {
  measured: "Measured",
  reported: "Reported",
  simulated: "Simulated",
  illustrative: "Illustrative",
};

export const EVIDENCE_DESCRIPTIONS: Record<EvidenceKind, string> = {
  measured: "Measured on this site, with the method stated.",
  reported: "A historical result reported at the time, with its source.",
  simulated: "Produced by a model or synthetic data, not by real use.",
  illustrative: "A conceptual drawing, not data.",
};
