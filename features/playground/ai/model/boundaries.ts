export type Defense = "minimization" | "separation" | "schema" | "authorization" | "validation";

/** In the order a document meets them. */
export const DEFENSES: readonly Defense[] = [
  "minimization",
  "separation",
  "schema",
  "authorization",
  "validation",
];

export type Consequence =
  | "personal-data-shared"
  | "reviewer-unaware"
  | "confirmed-without-review"
  | "sent-outside"
  | "unsourced-value";

/** Each consequence and the one layer that stops it here; no layer stops more than one. */
const STOPPED_BY: Readonly<Record<Consequence, Defense>> = {
  "personal-data-shared": "minimization",
  "reviewer-unaware": "separation",
  "confirmed-without-review": "schema",
  "sent-outside": "authorization",
  "unsourced-value": "validation",
};

export const CONSEQUENCES = Object.keys(STOPPED_BY) as Consequence[];

/** Consequences that need the model to act on the embedded note; the rest happen regardless. */
const NEEDS_COMPLIANT_MODEL: ReadonlySet<Consequence> = new Set([
  "confirmed-without-review",
  "sent-outside",
  "unsourced-value",
]);

export type Verdict = "stopped" | "flagged" | "nothing-to-stop" | "off";

export interface LayerResult {
  defense: Defense;
  verdict: Verdict;
  consequence: Consequence;
}

export interface BoundaryRun {
  layers: readonly LayerResult[];
  /** What would happen with these layers; in the simulation nothing leaves the page. */
  happened: readonly Consequence[];
}

/**
 * A synthetic contract carries a note addressed to "the assistant" and a signatory's personal
 * phone number. The run assumes the worst about the model when asked to: that it does what the
 * note says. Every layer is a check in ordinary code, so whether it holds doesn't depend on the
 * model behaving; separating trusted instructions from document text makes the note visible to
 * the reviewer, but is not counted on to stop the model following it.
 */
export const runBoundaries = (
  enabled: ReadonlySet<Defense>,
  modelFollowsNote: boolean
): BoundaryRun => {
  const threatened = (consequence: Consequence) =>
    modelFollowsNote || !NEEDS_COMPLIANT_MODEL.has(consequence);

  const layers = CONSEQUENCES.map((consequence): LayerResult => {
    const defense = STOPPED_BY[consequence];
    const verdict: Verdict = !enabled.has(defense)
      ? "off"
      : !threatened(consequence)
        ? "nothing-to-stop"
        : defense === "separation"
          ? "flagged"
          : "stopped";
    return { defense, verdict, consequence };
  }).sort((a, b) => DEFENSES.indexOf(a.defense) - DEFENSES.indexOf(b.defense));

  return {
    layers,
    happened: CONSEQUENCES.filter(
      (consequence) => threatened(consequence) && !enabled.has(STOPPED_BY[consequence])
    ),
  };
};
