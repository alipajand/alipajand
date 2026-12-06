import type {
  DeletionEventKind,
  DeletionItem,
} from "features/playground/architecture/model/deletion";
import type { OutboxEventKind } from "features/playground/architecture/model/outbox";
import type {
  SaveMode,
  TabId,
  ConflictEventKind,
} from "features/playground/architecture/model/conflict";
import type { SubmitEventKind, SubmitGuard } from "features/playground/architecture/model/submit";

export const DELETION_EXPERIMENT = {
  id: "undo-delete",
  title: "Delete now, send later",
  summary:
    "Delete a row and it disappears at once, with Undo in a toast. The request only goes out when the undo window closes, so Undo never has to reverse anything on the server.",
  evidenceSource: "virtual clock, simulated server",
  notes: [
    "Delaying the request is simpler than an immediate delete plus a compensating restore: there is no second request to fail, and nothing else sees the row vanish and reappear.",
    "If the server refuses, the row comes back where it was and the toast says why, instead of the list silently disagreeing with the server.",
    "Undo that arrives after the request has gone is refused honestly. The toast is withdrawn when the window closes, so the button can't promise what it can't do.",
    "A toast with an action stays until dismissed, and its timer pauses on hover and focus, so there is time to reach Undo with a keyboard or screen reader.",
  ],
};

export const DELETION_ITEMS: readonly DeletionItem[] = [
  { id: "a", label: "Q3 invoice export" },
  { id: "b", label: "Staging deploy key" },
  { id: "c", label: "Old onboarding draft" },
  { id: "d", label: "Unused webhook" },
];

export const DELETION_OPTIONS = { undoMs: 5000, latencyMs: 800 };

export const DELETION_COPY = {
  listTitle: "What the visitor sees",
  serverTitle: "What the server has",
  delete: "Delete",
  deleteName: (label: string) => `Delete ${label}`,
  empty: "Nothing left.",
  deleting: (label: string, seconds: number) => `${label}: sent in ${seconds.toFixed(1)} s`,
  sending: (label: string) => `${label}: sending`,
  toast: (label: string) => `Deleted ${label}.`,
  undo: "Undo",
  failNext: "Server refuses the next delete",
  failHint: "As if the item were locked by someone else.",
  restored: (label: string) => `Couldn't delete ${label}; it's back in the list.`,
  pending: "In the undo window",
};

export const DELETION_EVENT_TEXT: Record<DeletionEventKind, (label: string) => string> = {
  hide: (label) => `${label} hidden; undo window open`,
  undo: (label) => `${label} restored by Undo; no request sent`,
  send: (label) => `DELETE ${label}`,
  deleted: (label) => `server deleted ${label}`,
  rejected: (label) => `server refused; ${label} restored`,
  "too-late": (label) => `Undo for ${label} refused: already sent`,
};

export const SUBMIT_EXPERIMENT = {
  id: "double-submit",
  title: "One click, one order",
  summary:
    "A checkout button against a server that creates an order for every request it doesn't recognise. Double-click it, lose the first response, and compare three guards.",
  evidenceSource: "virtual clock, simulated server",
  notes: [
    "Disabling the button stops the double click but not the retry: when a response is lost, the client can't tell whether the server acted, and a fresh request creates a second order.",
    "An idempotency key, created once per submission and reused by every retry, lets the server answer a retry with the order it already made. Only that guard survives both cases.",
    "The key belongs to the user's intent, not to the request. Generate it when the form is submitted, keep it across retries, and drop it when the outcome is known.",
  ],
};

export const SUBMIT_DEFAULTS = { doubleClick: true, loseFirstResponse: true };
export const SUBMIT_TIMING = {
  latencyMs: 800,
  timeoutMs: 2000,
  maxRetries: 1,
  doubleClickGapMs: 150,
};

export const SUBMIT_GUARD_LABELS: Record<SubmitGuard, string> = {
  none: "No guard",
  lock: "Disable while pending",
  key: "Disable + idempotency key",
};

export const SUBMIT_COPY = {
  doubleClick: "Double-click",
  doubleClickHint: "A second click 150 ms after the first.",
  lose: "Lose the first response",
  loseHint:
    "The server acts, but its reply never arrives; the client times out after 2 s and retries once.",
  orders: (count: number) => `${count} ${count === 1 ? "order" : "orders"} created`,
  ok: "one order, as intended",
  duplicate: (count: number) => `charged ${count} times`,
  announce: (summary: string) => `Orders created: ${summary}.`,
  eventsTitle: (guard: string) => `${guard}: events`,
};

export const SUBMIT_EVENT_TEXT: Record<
  SubmitEventKind,
  (event: {
    submission: number | null;
    attempt: number | null;
    key: string | null;
    order: number | null;
  }) => string
> = {
  click: () => "click",
  ignored: () => "click ignored: already submitting",
  send: ({ submission, attempt, key }) =>
    `POST /orders #${submission}${attempt && attempt > 1 ? ` (retry)` : ""}${key ? ` key ${key}` : ""}`,
  create: ({ order }) => `server creates order ${order}`,
  replay: ({ order }) => `server recognises the key, returns order ${order}`,
  response: ({ order }) => `response: order ${order}`,
  lost: () => "response lost",
  timeout: () => "timed out",
  retry: () => "retrying",
  "gave-up": () => "gave up",
};

export const CONFLICT_EXPERIMENT = {
  id: "stale-tab",
  title: "Two tabs, one document",
  summary:
    "The same document open in two tabs. Edit and save in one, then save the other without reloading. Last write wins, unless the save says which version it was based on.",
  evidenceSource: "simulated server",
  notes: [
    "Overwrite mode loses the first tab's change silently: both saves succeed and nobody is told.",
    "With If-Match, each save carries the version it was edited from. The server refuses a save based on an old version (412 Precondition Failed), and the tab keeps its draft so nothing typed is lost.",
    "Telling other tabs about a save (with a BroadcastChannel, or a storage event) warns before the edit instead of after it. It's a courtesy; the version check is the guarantee.",
  ],
};

export const CONFLICT_INITIAL = "Ship the billing page on Friday.";
export const CONFLICT_SCRIPT = {
  a: "Ship the billing page on Thursday.",
  b: "Ship the billing page on Friday, after review.",
};

export const SAVE_MODE_LABELS: Record<SaveMode, string> = {
  overwrite: "Last write wins",
  "if-match": "If-Match version check",
};

export const CONFLICT_COPY = {
  mode: "On save",
  notify: "Tell other tabs about saves",
  notifyHint: "Like a BroadcastChannel message after each save.",
  tab: (tab: TabId) => `Tab ${tab}`,
  field: (tab: TabId) => `Document in tab ${tab}`,
  basedOn: (version: number) => `Editing version ${version}`,
  save: "Save",
  reload: "Reload",
  saveName: (tab: TabId) => `Save tab ${tab}`,
  reloadName: (tab: TabId) => `Reload tab ${tab}`,
  stale: "Another tab saved a newer version. Reload before editing, or your save will be refused.",
  result: {
    saved: "Saved.",
    conflict:
      "Not saved: the document changed since you opened it. Your draft is kept; reload to see the new version.",
    overwrote: "Saved, over a newer version this tab never saw.",
  },
  server: "Server",
  serverValue: (version: number) => `Version ${version}`,
  lost: (count: number) => `${count} ${count === 1 ? "change" : "changes"} silently overwritten`,
  scripted: "Scripted: tab A saves, then tab B, still on version 1, saves too.",
};

export const CONFLICT_EVENT_TEXT: Record<
  ConflictEventKind,
  (tab: TabId, version: number) => string
> = {
  save: (tab, version) => `tab ${tab} saved version ${version}`,
  conflict: (tab, version) => `tab ${tab} refused: server is at version ${version}`,
  "lost-update": (tab, version) =>
    `tab ${tab} overwrote a change it never saw (now version ${version})`,
  reload: (tab, version) => `tab ${tab} reloaded version ${version}`,
  "stale-notice": (tab, version) => `tab ${tab} told version ${version} exists`,
};

export const OFFLINE_EXPERIMENT = {
  id: "offline-outbox",
  title: "Offline changes and the reply that never came",
  summary:
    "A shopping list that keeps working offline. Changes queue in an outbox, show at once as pending, and are sent in order when the connection returns. Drop the connection while a reply is on its way to see why each change needs a key.",
  evidenceSource: "virtual clock, simulated network",
  notes: [
    "Pending items are shown, and marked. Hiding them until the server confirms would make the app look broken offline; showing them unmarked would hide that they might not be saved.",
    "The outbox sends one change at a time, in order, so the server sees changes in the order they were made.",
    "A lost reply is the hard case: the server stored the change, the client never heard, and the only safe move is to send it again. Without a key the server can recognise, the item is stored twice.",
    "A browser's online event only says a network interface is up, not that the server is reachable. Real code treats a failed or timed-out request as offline too.",
  ],
};

export const OFFLINE_ITEMS = ["Milk", "Eggs", "Coffee", "Bread", "Apples", "Rice"];
export const OFFLINE_LATENCY_MS = 600;

export const OFFLINE_COPY = {
  online: "Online",
  keys: "Idempotency keys",
  keysHint:
    "Each change carries a key; the server ignores one it has seen. Changing this restarts the list.",
  add: (label: string) => `Add ${label}`,
  full: "List full",
  dropReply: "Drop the connection mid-reply",
  dropReplyHint: "Restarts with one item whose reply is lost, then reconnects.",
  listTitle: "What the visitor sees",
  serverTitle: "What the server stored",
  pending: "pending",
  empty: "Nothing yet.",
  duplicates: (count: number) =>
    `${count} ${count === 1 ? "duplicate" : "duplicates"} on the server`,
  outbox: (count: number) => `${count} in the outbox`,
  offlineNotice: "Offline. Changes are kept and will be sent when the connection is back.",
};

export const OFFLINE_EVENT_TEXT: Record<OutboxEventKind, (label: string) => string> = {
  queued: (label) => `${label} queued`,
  send: (label) => `send ${label}`,
  stored: (label) => `server stored ${label}`,
  "duplicate-ignored": (label) => `server recognised ${label}'s key; not stored again`,
  "request-lost": (label) => `request for ${label} lost; requeued`,
  "reply-lost": (label) => `reply for ${label} lost; will resend`,
  acknowledged: (label) => `${label} confirmed`,
  offline: () => "connection lost",
  online: () => "connection back",
};
