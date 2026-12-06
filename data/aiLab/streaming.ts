import type {
  Recovery,
  ScriptedPart,
  StreamFault,
  StreamStatus,
  WireEventKind,
} from "features/playground/ai/model/stream";
import type {
  FieldProgress,
  IssueCode,
  StructuredKey,
} from "features/playground/ai/model/structured";

const TERM_CLAUSE =
  "This agreement starts on 1 March 2027 and continues for an initial term of twenty-four (24) months, then renews for successive twelve-month terms.";
const RENEWAL_CLAUSE = "Either party may prevent renewal by written notice to the other party.";

export const ANSWER_QUESTION = "When is the last day to give notice on the Larkspur agreement?";

const ANSWER =
  "The Larkspur Data Services agreement does not state a notice period [1]. Its initial term runs for 24 months from 1 March 2027 [2], so the first renewal is on 1 March 2029. Section 10 asks only for written notice, so confirm a deadline with the vendor in writing before relying on one.";

/** Splits text into parts of a few words, the way a model streams tokens in small groups. */
const chunk = (text: string, size: number): string[] =>
  text.match(new RegExp(`\\S+(\\s+\\S+){0,${size - 1}}\\s*`, "g")) ?? [];

/** Parts arrive in bursts of three, a few ms apart, as several events often share one network read. */
const textParts = (text: string, startAt: number, every: number, size: number): ScriptedPart[] =>
  chunk(text, size).map((piece, index) => ({
    at: startAt + Math.floor(index / 3) * every + (index % 3) * 3,
    part: { type: "text", text: piece },
  }));

const answerText = textParts(ANSWER, 700, 200, 2);
const answerEnd = answerText.at(-1)!.at;

export const ANSWER_SCRIPT: readonly ScriptedPart[] = [
  {
    at: 0,
    part: { type: "tool-call", id: "call-1", name: "get_contract", input: '{"id":"larkspur"}' },
  },
  {
    at: 500,
    part: {
      type: "tool-result",
      id: "call-1",
      output:
        '{"vendor":"Larkspur Data Services","start":"2027-03-01","term_months":24,"notice_days":null,"review":"confirmed"}',
    },
  },
  ...answerText,
  {
    at: answerEnd + 120,
    part: { type: "source", id: "1", label: "§ 10 Renewal, page 3", excerpt: RENEWAL_CLAUSE },
  },
  {
    at: answerEnd + 160,
    part: { type: "source", id: "2", label: "§ 9 Term, page 3", excerpt: TERM_CLAUSE },
  },
  { at: answerEnd + 240, part: { type: "finish", reason: "stop" } },
];

export const STREAM_EXPERIMENT = {
  id: "streamed-answer",
  title: "A streamed answer with a tool call and sources",
  summary:
    "The answer arrives as parts: a tool call, its result, text in small groups of words, the sources it cites, and a finish marker. Stop it, break the connection, or slow the first part down, then choose how to recover.",
  notes: [
    "Each request gets an id, and the client applies parts only from the current one. Parts already on the wire when you press Cancel still arrive; the log shows them dropped instead of appended to the next answer.",
    "Resume asks the server to continue after the last part the client applied, the way an event stream's Last-Event-ID does, so nothing is shown twice. Start over discards the partial answer. Resume needs a server that keeps the stream for a while; start over needs nothing.",
    "The answer text is not a live region. A screen reader hears whole sentences from the page's single polite announcer as they complete, or the whole answer at the end, never one announcement per part.",
    "With reduced motion the answer grows a sentence at a time instead of part by part, so nothing types itself out on screen. The finished text is the same.",
    "Rendering every part as it arrives costs one commit per part. Batching the parts that land in the same animation frame keeps the work per second bounded however fast they arrive; the counts beside the answer are computed from this script's timing.",
  ],
};

export const STREAM_FAULT_LABELS: Readonly<Record<StreamFault, string>> = {
  none: "No fault",
  drop: "Connection drops",
  slow: "Slow first part",
};

export const RECOVERY_LABELS: Readonly<Record<Recovery, string>> = {
  resume: "Resume after the last part",
  restart: "Start over",
};

export const ANNOUNCE_MODES = {
  sentences: "Each sentence",
  end: "When finished",
} as const;

export type AnnounceMode = keyof typeof ANNOUNCE_MODES;

export const STREAM_STATUS_LABELS: Readonly<Record<StreamStatus, string>> = {
  idle: "Not asked yet",
  waiting: "Waiting for the first part",
  streaming: "Answering",
  done: "Finished",
  error: "Connection lost",
  cancelled: "Stopped",
};

export const WIRE_LABELS: Readonly<Record<WireEventKind, string>> = {
  request: "request",
  part: "applied",
  ignored: "dropped (not the current request)",
  disconnected: "connection lost",
  cancelled: "cancel sent",
};

export const STREAM_COPY = {
  question: "Question",
  ask: "Ask",
  askAgain: "Ask again",
  fault: "Fault",
  recovery: "Recover by",
  announce: "Read aloud",
  status: "Status",
  answer: "Answer",
  empty: "No answer yet. Ask the question to start the scripted stream.",
  waiting: "Waiting for the first part of the answer…",
  stopped: "Stopped by you. The text above is incomplete and is not used.",
  lost: "The connection dropped. The text above is incomplete; recover to finish it.",
  toolCall: (name: string) => `Tool call: ${name}`,
  toolStatus: { running: "running", done: "returned", interrupted: "interrupted" },
  toolInput: "Input",
  toolOutput: "Result",
  sources: "Sources",
  noSources: "No sources yet.",
  wire: "Wire log",
  wireEntry: (request: number, label: string, index?: number, from?: number) =>
    index !== undefined
      ? `Request ${request}: part ${index + 1} ${label}`
      : from !== undefined
        ? `Request ${request}: ${label} from part ${from + 1}`
        : `Request ${request}: ${label}`,
  rendering: "Screen updates for this answer",
  perPart: "One per part",
  perFrame: "Batched per 16 ms frame",
  partsCount: (parts: number) => `${parts} parts applied`,
  announceStart: "Answer started.",
  announceDone: (sources: number) =>
    `Answer finished, citing ${sources} ${sources === 1 ? "source" : "sources"}.`,
  announceStopped: "Answer stopped.",
  announceLost: "Connection lost. The answer is incomplete.",
  announceResumed: "Reconnecting.",
};

const STRUCTURED_VALID = JSON.stringify({
  vendor: "Larkspur Data Services",
  annual_commitment: 48000,
  currency: "CAD",
  term_months: 24,
  renewal: "automatic",
  obligations: ["Written notice to prevent renewal", "Fees payable over twelve months"],
});

const STRUCTURED_INVALID = JSON.stringify({
  vendor: "Larkspur Data Services",
  annual_commitment: "forty-eight thousand",
  currency: "CAD",
  term_months: 24,
  renewal: "automatic",
  obligations: ["Written notice to prevent renewal"],
  confirmed: true,
});

const jsonParts = (json: string, cutAt?: number): ScriptedPart[] => {
  const text = cutAt === undefined ? json : json.slice(0, cutAt);
  const pieces = text.match(/[\s\S]{1,7}/g) ?? [];
  const parts: ScriptedPart[] = pieces.map((piece, index) => ({
    at: index * 60,
    part: { type: "text", text: piece },
  }));
  return [
    ...parts,
    {
      at: pieces.length * 60 + 80,
      part: { type: "finish", reason: cutAt === undefined ? "stop" : "length" },
    },
  ];
};

export type StructuredScenario = "valid" | "invalid" | "cut-off";

export const STRUCTURED_SCRIPTS: Readonly<Record<StructuredScenario, readonly ScriptedPart[]>> = {
  valid: jsonParts(STRUCTURED_VALID),
  invalid: jsonParts(STRUCTURED_INVALID),
  "cut-off": jsonParts(STRUCTURED_VALID, Math.floor(STRUCTURED_VALID.length * 0.62)),
};

export const STRUCTURED_SCENARIO_LABELS: Readonly<Record<StructuredScenario, string>> = {
  valid: "Valid output",
  invalid: "Wrong type and an extra key",
  "cut-off": "Cut off at the output limit",
};

export const STRUCTURED_EXPERIMENT = {
  id: "structured-output",
  title: "Structured output while it streams",
  summary:
    "The model writes a JSON object a few characters at a time. A tolerant parser shows each field as soon as it can be read, and the whole object is checked against the schema only when the stream finishes.",
  notes: [
    "The parser accepts any prefix of valid JSON and marks what is still open. A number counts as complete only when something follows it, because 48 may still become 480; a key appears only once its closing quote has arrived.",
    "Fields that looked fine while streaming are not used when the object as a whole fails the schema. A record with one wrong field and five plausible ones is the easiest kind to trust by mistake.",
    "An extra key is an error, not something to ignore. Here the invalid output carries confirmed: true, which no extraction step is allowed to decide.",
    "A stream that stops at the output limit ends with a finish reason saying so. Its fields stay visible as incomplete, and nothing is saved.",
  ],
};

export const STRUCTURED_FIELD_LABELS: Readonly<Record<StructuredKey, string>> = {
  vendor: "Vendor",
  annual_commitment: "Annual commitment",
  currency: "Currency",
  term_months: "Term in months",
  renewal: "Renewal",
  obligations: "Obligations",
};

export const PROGRESS_LABELS: Readonly<Record<FieldProgress, string>> = {
  waiting: "Waiting",
  partial: "Arriving",
  complete: "Read, not yet validated",
};

export const ISSUE_LABELS: Readonly<Record<IssueCode, string>> = {
  missing: "is missing",
  "wrong-type": "has the wrong type",
  "not-allowed": "is not an allowed value",
  "unexpected-key": "is not in the schema",
  "not-object": "is not an object",
};

export const STRUCTURED_COPY = {
  scenario: "Model output",
  run: "Stream output",
  runAgain: "Stream again",
  fields: "Fields",
  raw: "Raw text received",
  rawEmpty: "Nothing received yet.",
  verdict: "Schema check",
  pending: "Runs when the stream finishes.",
  valid: "Valid. The record can go to review as a set of suggestions.",
  invalid: "Rejected. Nothing from this output is used:",
  cutOff:
    "Cut off at the output limit. The fields above are incomplete and nothing is used. Retry, or ask for fewer fields per call.",
  malformed: (error: string) => `Not JSON (${error}). Nothing is used.`,
  cancelled: "Stopped before the output finished. Nothing is used.",
  issue: (key: string, label: string) => `${key} ${label}`,
  announceValid: "Output finished and passed the schema check.",
  announceRejected: "Output finished and failed the schema check. Nothing is used.",
  announceCutOff: "Output was cut off at the limit. Nothing is used.",
  announceStopped: "Output stopped.",
};
