import type { Scheduler, TaskId } from "utils/scheduler";

export type StreamPart =
  | { type: "text"; text: string }
  | { type: "tool-call"; id: string; name: string; input: string }
  | { type: "tool-result"; id: string; output: string }
  | { type: "source"; id: string; label: string; excerpt: string }
  | { type: "finish"; reason: "stop" | "length" };

/** A part of the scripted response and when it leaves the server, in ms after the first part. */
export interface ScriptedPart {
  at: number;
  part: StreamPart;
}

export type StreamStatus = "idle" | "waiting" | "streaming" | "done" | "error" | "cancelled";

export type StreamFault = "none" | "drop" | "slow";

export type Recovery = "resume" | "restart";

export interface ToolActivity {
  id: string;
  name: string;
  input: string;
  output?: string;
  status: "running" | "done" | "interrupted";
}

export interface Source {
  id: string;
  label: string;
  excerpt: string;
}

export interface Message {
  status: StreamStatus;
  text: string;
  tools: readonly ToolActivity[];
  sources: readonly Source[];
  /** Index in the script of the last part applied, so a reconnect can ask for the next one. */
  lastIndex: number;
  /** "length" means the model stopped at its output limit, so the answer is cut off. */
  finishReason: "stop" | "length" | null;
}

const EMPTY_MESSAGE: Message = {
  status: "idle",
  text: "",
  tools: [],
  sources: [],
  lastIndex: -1,
  finishReason: null,
};

const applyPart = (message: Message, part: StreamPart, index: number): Message => {
  const next = { ...message, lastIndex: index };
  switch (part.type) {
    case "text":
      return { ...next, status: "streaming", text: message.text + part.text };
    case "tool-call":
      return {
        ...next,
        status: "streaming",
        tools: [
          ...message.tools,
          { id: part.id, name: part.name, input: part.input, status: "running" },
        ],
      };
    case "tool-result":
      return {
        ...next,
        tools: message.tools.map((tool) =>
          tool.id === part.id ? { ...tool, output: part.output, status: "done" } : tool
        ),
      };
    case "source":
      return {
        ...next,
        sources: [...message.sources, { id: part.id, label: part.label, excerpt: part.excerpt }],
      };
    case "finish":
      return { ...next, status: "done", finishReason: part.reason };
  }
};

const interrupt = (message: Message, status: "error" | "cancelled"): Message => ({
  ...message,
  status,
  tools: message.tools.map((tool) =>
    tool.status === "running" ? { ...tool, status: "interrupted" } : tool
  ),
});

export const FIRST_PART_MS = 400;
export const SLOW_FIRST_PART_MS = 3000;
/** Parts already on the wire when the client aborts still arrive and must be dropped. */
const IN_FLIGHT_MS = 150;
export const DROP_AFTER_PARTS = 9;

export type WireEventKind = "request" | "part" | "ignored" | "disconnected" | "cancelled";

export interface WireEvent {
  at: number;
  request: number;
  kind: WireEventKind;
  index?: number;
  /** For a request: the part it asked to start from. */
  from?: number;
}

export interface StreamSnapshot {
  request: number;
  message: Message;
  wire: readonly WireEvent[];
  /** Clock times at which parts were applied in the current message, for render batching. */
  appliedAt: readonly number[];
  now: number;
}

export interface StreamSession {
  start: () => void;
  cancel: () => boolean;
  retry: (recovery: Recovery) => boolean;
  snapshot: () => StreamSnapshot;
}

/**
 * A scripted response delivered part by part on a virtual clock, with the client logic a real
 * stream needs: one current request, parts from any other request dropped, an abort that leaves
 * a few parts in flight, and a reconnect that either resumes after the last part it applied or
 * starts again. The script is fixed, so every run is the same.
 */
export const createStreamSession = ({
  scheduler,
  script,
  fault,
}: {
  scheduler: Scheduler;
  script: readonly ScriptedPart[];
  fault: StreamFault;
}): StreamSession => {
  let request = 0;
  let message = EMPTY_MESSAGE;
  let appliedAt: number[] = [];
  let pending: { id: TaskId; at: number }[] = [];
  let dropped = false;
  const wire: WireEvent[] = [];

  const log = (event: Omit<WireEvent, "at">) => wire.push({ at: scheduler.now(), ...event });
  const open = () => message.status === "waiting" || message.status === "streaming";

  const send = (from: number) => {
    request += 1;
    const token = request;
    log({ kind: "request", request: token, from });
    const first = fault === "slow" && token === 1 ? SLOW_FIRST_PART_MS : FIRST_PART_MS;
    const dropAt = fault === "drop" && !dropped ? from + DROP_AFTER_PARTS : null;
    pending = [];
    for (let index = from; index < script.length; index += 1) {
      const delay = first + script[index].at - script[from].at;
      if (index === dropAt) {
        dropped = true;
        pending.push({
          at: scheduler.now() + delay,
          id: scheduler.schedule(delay, () => {
            if (token !== request || !open()) return;
            message = interrupt(message, "error");
            log({ kind: "disconnected", request: token, index });
          }),
        });
        break;
      }
      pending.push({
        at: scheduler.now() + delay,
        id: scheduler.schedule(delay, () => {
          if (token !== request || !open()) {
            log({ kind: "ignored", request: token, index });
            return;
          }
          message = applyPart(message, script[index].part, index);
          appliedAt.push(scheduler.now());
          log({ kind: "part", request: token, index });
        }),
      });
    }
  };

  return {
    start: () => {
      message = { ...EMPTY_MESSAGE, status: "waiting" };
      appliedAt = [];
      send(0);
    },
    cancel: () => {
      if (!open()) return false;
      message = interrupt(message, "cancelled");
      log({ kind: "cancelled", request });
      const cutoff = scheduler.now() + IN_FLIGHT_MS;
      for (const task of pending) if (task.at > cutoff) scheduler.cancel(task.id);
      return true;
    },
    retry: (recovery) => {
      if (message.status !== "error" && message.status !== "cancelled") return false;
      if (recovery === "resume" && message.lastIndex >= 0) {
        message = { ...message, status: "waiting" };
        send(message.lastIndex + 1);
      } else {
        message = { ...EMPTY_MESSAGE, status: "waiting" };
        appliedAt = [];
        send(0);
      }
      return true;
    },
    snapshot: () => ({
      request,
      message,
      wire: [...wire],
      appliedAt: [...appliedAt],
      now: scheduler.now(),
    }),
  };
};

const SENTENCE_END = /[.!?](?=\s|$)/g;

const lastSentenceEnd = (text: string, after: number): number => {
  let end = -1;
  for (const match of text.matchAll(SENTENCE_END)) {
    if (match.index + 1 > after) end = match.index + 1;
  }
  return end;
};

export interface Announcement {
  text: string;
  upTo: number;
}

/**
 * The next thing a screen reader should hear: every sentence completed since the last
 * announcement, or the rest of the text once the stream has finished. Announcing per part would
 * interrupt the reader mid-word dozens of times a second.
 */
export const nextAnnouncement = (
  text: string,
  announcedUpTo: number,
  finished: boolean
): Announcement | null => {
  const end = finished ? text.length : lastSentenceEnd(text, announcedUpTo);
  if (end <= announcedUpTo) return null;
  const chunk = text.slice(announcedUpTo, end).trim();
  return chunk ? { text: chunk, upTo: end } : null;
};

/**
 * With reduced motion the answer grows a sentence at a time instead of part by part, so nothing
 * on screen flickers like a typewriter; the finished text is identical.
 */
export const visibleText = (text: string, reduced: boolean, finished: boolean): string => {
  if (!reduced || finished) return text;
  const end = lastSentenceEnd(text, 0);
  return end < 0 ? "" : text.slice(0, end);
};

/** How many screen updates the parts cause if updates are batched into frames of `frameMs`. */
export const screenUpdates = (times: readonly number[], frameMs: number): number =>
  frameMs <= 0 ? times.length : new Set(times.map((time) => Math.floor(time / frameMs))).size;
