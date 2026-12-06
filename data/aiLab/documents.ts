import type { SourceSpan } from "features/playground/ai/model/extraction";
import type { PipelineDocument } from "features/playground/ai/model/pipeline";

/*
 * Synthetic documents for the AI lab. Every company, clause and amount is invented; none of it
 * comes from a real contract or from LedgerGuard's data.
 */

const span = (page: number, clause: string, text: string, words: string): SourceSpan => {
  const start = text.indexOf(words);
  return { page, clause, text, match: [start, start < 0 ? -1 : start + words.length] };
};

const FEES =
  "The annual subscription fee is CAD $48,000, payable over a twelve-month contractual term.";
const TERM =
  "This agreement starts on 1 March 2027 and continues for an initial term of twenty-four (24) months, then renews for successive twelve-month terms.";
const RENEWAL = "Either party may prevent renewal by written notice to the other party.";

export interface LabDocument extends PipelineDocument {
  title: string;
  vendor: string;
  description: string;
}

/** The contract the review experiment opens; the pipeline's first document is the same file. */
export const SUBSCRIPTION: LabDocument = {
  id: "subscription",
  title: "Subscription agreement",
  vendor: "Larkspur Data Services",
  description: "Three-page PDF with a text layer, so OCR is skipped.",
  textLayer: true,
  pages: 3,
  lines: [
    { page: 1, text: `§ 1 Fees. ${FEES}` },
    { page: 3, text: `§ 9 Term. ${TERM}` },
    { page: 3, text: `§ 10 Renewal. ${RENEWAL}` },
  ],
  normalizations: [
    { field: "annualCommitment", raw: "CAD $48,000", normalized: "48,000", rule: "amount" },
    { field: "currency", raw: "CAD", normalized: "CAD", rule: "currency-code" },
    { field: "termMonths", raw: "twelve-month", normalized: "12", rule: "number-words" },
  ],
  fields: [
    {
      id: "annualCommitment",
      raw: "48,000",
      sources: [span(1, "§ 1", FEES, "CAD $48,000")],
      signals: ["verbatim"],
    },
    {
      id: "currency",
      raw: "CAD",
      sources: [span(1, "§ 1", FEES, "CAD")],
      signals: ["verbatim"],
    },
    {
      id: "termMonths",
      raw: "12",
      sources: [
        span(1, "§ 1", FEES, "twelve-month contractual term"),
        span(3, "§ 9", TERM, "initial term of twenty-four (24) months"),
      ],
      signals: ["conflicting", "inferred"],
    },
    {
      id: "noticeDays",
      raw: null,
      sources: [span(3, "§ 10", RENEWAL, "written notice")],
      signals: ["not-found"],
    },
  ],
};

const ORDER_FEE = "Annual fee: USD 3l,500";
const ORDER_TERM = "Term: 12 months from the renewal date.";
const ORDER_NOTICE = "Notice of non-renewal: 60 days before the renewal date.";

const QUOTE_FEE = "Annual support: $12,000 per year, billed monthly.";
const QUOTE_TERM = "Commitment: 36 months from signature.";

export const PIPELINE_DOCUMENTS: readonly LabDocument[] = [
  SUBSCRIPTION,
  {
    id: "renewal-order",
    title: "Scanned renewal order",
    vendor: "Quillon Mapping",
    description: "One scanned page with no text layer, so every word comes from OCR.",
    textLayer: false,
    pages: 1,
    lines: [
      { page: 1, text: "Renewal order: Quillon Mapping" },
      {
        page: 1,
        text: ORDER_FEE,
        uncertain: [[ORDER_FEE.indexOf("3l"), ORDER_FEE.indexOf("3l") + 2]],
      },
      { page: 1, text: ORDER_TERM },
      { page: 1, text: ORDER_NOTICE },
    ],
    normalizations: [
      { field: "annualCommitment", raw: "3l,500", normalized: "31,500", rule: "ocr-repair" },
      { field: "currency", raw: "USD", normalized: "USD", rule: "currency-code" },
    ],
    fields: [
      {
        id: "annualCommitment",
        raw: "31,500",
        sources: [span(1, "Fee line", ORDER_FEE, "USD 3l,500")],
        signals: ["ocr-uncertain"],
      },
      {
        id: "currency",
        raw: "USD",
        sources: [span(1, "Fee line", ORDER_FEE, "USD")],
        signals: ["verbatim"],
      },
      {
        id: "termMonths",
        raw: "12",
        sources: [span(1, "Term line", ORDER_TERM, "12 months")],
        signals: ["verbatim"],
      },
      {
        id: "noticeDays",
        raw: "60",
        sources: [span(1, "Notice line", ORDER_NOTICE, "60 days")],
        signals: ["verbatim"],
      },
    ],
  },
  {
    id: "services-quote",
    title: "Support quote",
    vendor: "Tamsin Robotics",
    description: "One-page PDF with a text layer and no currency code.",
    textLayer: true,
    pages: 1,
    lines: [
      { page: 1, text: "Quote: Tamsin Robotics support" },
      { page: 1, text: QUOTE_FEE },
      { page: 1, text: QUOTE_TERM },
    ],
    normalizations: [
      { field: "annualCommitment", raw: "$12,000", normalized: "12,000", rule: "amount" },
    ],
    fields: [
      {
        id: "annualCommitment",
        raw: "12,000",
        sources: [span(1, "Support line", QUOTE_FEE, "$12,000 per year")],
        signals: ["verbatim"],
      },
      {
        id: "currency",
        raw: "$",
        sources: [span(1, "Support line", QUOTE_FEE, "$")],
        signals: ["inferred"],
      },
      {
        id: "termMonths",
        raw: "36",
        sources: [span(1, "Commitment line", QUOTE_TERM, "36 months")],
        signals: ["verbatim"],
      },
      { id: "noticeDays", raw: null, sources: [], signals: ["not-found"] },
    ],
  },
];
