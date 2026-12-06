import type { Confidence, Signal } from "features/playground/ai/model/extraction";
import type { FieldId, ValidationCode } from "features/playground/ai/model/schema";

export const AI_LAB_SLUG = "ai";

export const AI_TITLE = "AI engineering";

export const AI_META_TITLE = "AI engineering lab | Ali Pajand";

export const AI_META_DESCRIPTION =
  "Scripted, deterministic simulations of the software around a language model: document extraction with human review, streamed answers that can be cancelled and resumed, tool calls behind approval gates, evaluation against labelled data, and boundaries for untrusted content.";

export const AI_OVERLINE = "Playground / Lab";

export const AI_LEDE = [
  "The engineering around a model rather than the model: how extracted values stay suggestions until a person confirms them, how a streamed answer survives cancel and reconnect, how tool calls are validated and approved, how output is scored, and how untrusted text is kept from steering any of it.",
  "No model runs on this page. Every response, extraction and tool call is scripted in the page's source and played on a virtual clock, so the same choices always give the same result. There are no API keys and no network calls, nothing you type leaves the page, and each experiment is labelled simulated or illustrative.",
];

export const SCRIPTED_SOURCE = "scripted fixture on a virtual clock, no model";

export const EXTRACTION_SECTION = {
  id: "extraction",
  title: "Extraction pipeline",
  lede: [
    "A document becomes structured data in stages, and each stage can be slow, fail or be retried on its own. The interface has to show which one the work is in, and the data model has to keep the output a suggestion until someone has checked it.",
  ],
};

export const REVIEW_SECTION = {
  id: "human-review",
  title: "Human review",
  lede: [
    "Where the model's output meets a person. Suggested and confirmed values look different and are stored differently, every change is an event in an append-only log, and money is calculated by code from reviewed values only.",
  ],
};

export const STREAMING_SECTION = {
  id: "streaming",
  title: "Streaming responses",
  lede: [
    "A streamed answer has more states than a request: waiting for the first part, partly shown, interrupted, cancelled, resumed. Each one needs a defined screen, and late parts from an abandoned request must never land in the new one.",
  ],
  payloadLink: {
    label: "What a stream costs when each chunk resends the whole message",
    href: "/playground/performance#streaming-payloads",
  },
  payloadNote:
    "How payload size grows when every chunk carries the whole message so far is measured in the performance lab, beside the Vercel AI SDK reproduction it comes from.",
};

export const TOOLS_SECTION = {
  id: "tools",
  title: "Tool calls",
  lede: [
    "Letting a model call functions is an authorization problem first. The model's arguments are untrusted input, the agent acts with a narrower role than the person using it, and anything that writes waits for a person.",
  ],
};

export const EVALUATION_SECTION = {
  id: "evaluation",
  title: "Evaluation",
  lede: [
    "Whether extraction is good enough is a question for labelled data, not for a demo. A small synthetic set, scored field by field, shows the method and what a review policy would let through.",
  ],
};

export const BOUNDARIES_SECTION = {
  id: "boundaries",
  title: "Untrusted content",
  lede: [
    "A document can contain text written to steer the model that reads it. The defence is a set of ordinary checks in code, each of which holds whether or not the model was fooled.",
  ],
};

export const PROVENANCE_SECTION = {
  id: "where-this-comes-from",
  title: "Where this comes from",
  lede: [
    "These patterns come from shipped work. Each link below goes to the case study or contribution with the details and their sources.",
  ],
};

export const FIELD_LABELS: Readonly<Record<FieldId, string>> = {
  annualCommitment: "Annual commitment",
  currency: "Currency",
  termMonths: "Contract term",
  noticeDays: "Notice period",
};

export const FIELD_UNITS: Readonly<Record<FieldId, (value: string) => string>> = {
  annualCommitment: (value) => value,
  currency: (value) => value,
  termMonths: (value) => `${value} ${value === "1" ? "month" : "months"}`,
  noticeDays: (value) => `${value} ${value === "1" ? "day" : "days"}`,
};

export const CONFIDENCE_LABELS: Readonly<Record<Confidence, string>> = {
  high: "High confidence",
  review: "Review required",
  missing: "Not found",
};

export const CONFIDENCE_NOTE =
  "Confidence here is a class with its reasons, not a percentage. A model's score is not a calibrated probability, so the lab never prints one.";

export const SIGNAL_LABELS: Readonly<Record<Signal, string>> = {
  verbatim: "Stated once, in the words extracted",
  "ocr-uncertain": "OCR marked characters in this value as uncertain",
  conflicting: "The document states more than one value",
  inferred: "Worked out from wording rather than stated as a value",
  "not-found": "No clause states this value",
  invalid: "The value fails the schema",
};

export const VALIDATION_MESSAGES: Readonly<Record<ValidationCode, string>> = {
  required: "Enter a value.",
  "not-a-number": "Enter a number, such as 48,000.",
  "too-many-decimals": "Use at most two decimal places.",
  "not-positive": "Enter an amount above zero.",
  "not-whole": "Enter a whole number.",
  "out-of-range": "That is outside the allowed range.",
  "unknown-currency": "Use a currency code: CAD, USD, EUR or GBP.",
};

export const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

export const COMMON = {
  reset: "Reset",
  cancel: "Cancel",
  retry: "Retry",
  pause: "Pause",
  resume: "Continue",
  next: "Next event",
  clock: (ms: number) => `t = ${formatSeconds(ms)}`,
  log: "Event log",
  logEmpty: "Nothing has happened yet.",
  showJson: "Show as JSON",
};

interface ProvenanceItem {
  title: string;
  body: string;
  link: { label: string; href: string };
}

export const PROVENANCE_ITEMS: readonly ProvenanceItem[] = [
  {
    title: "LedgerGuard",
    body: "A Python worker reads embedded PDF text first and falls back to AWS Textract OCR, then OpenAI models extract against a schema; every value is stored with a confidence score, a source page and a citation excerpt. Every field starts as suggested, and automatic confirmation above a confidence threshold was deliberately not built.",
    link: { label: "Read the LedgerGuard case study", href: "/portfolio/ledgerguard" },
  },
  {
    title: "Agent engineering tools",
    body: "Three TypeScript CLIs and a GitHub Action that check agent instructions, repository readiness and pull-request risk with deterministic rules. They treat the repository under audit as untrusted input and leave the final decision to a person.",
    link: { label: "Read the agent tooling case study", href: "/portfolio/agent-tooling" },
  },
  {
    title: "ci-kit",
    body: "Change-aware CI that treats everything read from a pull request as untrusted and runs no language model in normal CI operation. Its case study has an interactive simulation of the planner.",
    link: { label: "Open the ci-kit planner simulation", href: "/portfolio/ci-kit#simulation" },
  },
];

export const PROVENANCE_STREAMING = {
  title: "Vercel AI SDK streaming",
  body: "Pull request #25862 reproduces the quadratic payload growth reported in issue #25838 and adds regression tests a fix must keep. It proposes no fix. The performance lab models and measures that growth.",
  status: (status: string, when: string) =>
    `Status on GitHub at the last snapshot (${when}): ${status.toLowerCase()}.`,
  repository: "vercel/ai",
  number: 25862,
  links: [
    { label: "vercel/ai pull request #25862", href: "https://github.com/vercel/ai/pull/25862" },
    {
      label: "Streaming payloads in the performance lab",
      href: "/playground/performance#streaming-payloads",
    },
  ],
};

export const PROVENANCE_WRITING = {
  title: "Writing",
  slugs: [
    "ledgerguard-truth-between-extraction-and-finance",
    "how-i-would-design-a-document-review-workspace",
    "how-i-use-ai-in-my-frontend-engineering-workflow",
  ],
};
