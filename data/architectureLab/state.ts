import type { InboxMessage, StateStrategy } from "features/playground/architecture/model/renders";

export const STATE_EXPERIMENT = {
  id: "state-renders",
  title: "What re-renders, and why",
  summary:
    "An inbox with a filter, an unread count and a list. Pick where its state lives, then type in the filter or mark a message read. The tree beside it counts every render this browser commits.",
  evidenceSource: "render counts from this browser",
  notes: [
    "Counts come from an effect with no dependency list in each component, which runs once per committed render. Nothing is sampled or estimated.",
    "A Jest test renders all six wirings, performs both actions, and checks every count against a model of React's rules. The table under the demo is that model's prediction.",
    "Memoisation only pays when props are stable: one inline callback or freshly built array in the parent and every memo() below it renders anyway.",
    "Context re-renders every consumer when its value changes, including the header that only reads the unread count. Splitting the context or moving to selectors fixes that; adding useMemo around the value does not.",
    "Copying derived data into state with an effect costs a second render and shows one frame of stale rows. Derive it during render instead.",
    "Development builds render twice on mount under Strict Mode, so counts there start higher. This page is a production build.",
  ],
};

export const STATE_STRATEGY_LEGEND = "Where the state lives";

export const STATE_STRATEGY_LABELS: Record<StateStrategy, string> = {
  local: "Local",
  lifted: "Lifted",
  memo: "Lifted + memo",
  context: "Context",
  store: "Store + selectors",
  effect: "Effect copy",
};

export const STATE_STRATEGY_DESCRIPTIONS: Record<StateStrategy, string> = {
  local:
    "The filter is useState inside the input. Cheapest, but nothing else can see it, so the list doesn't filter.",
  lifted:
    "Filter and messages are useState in the App, passed down as props. Every change renders the whole tree.",
  memo: "Lifted, with memo() on the children, useMemo for the visible rows and useCallback for handlers. Children with equal props are skipped.",
  context:
    "Lifted into a context provider. Memoised children read what they need with useContext, and every reader renders on any change.",
  store:
    "An external store read through useSyncExternalStore with a selector per component. Only components whose selected value changed render; the App never does.",
  effect:
    "Lifted, but the list copies its visible rows into its own state from a useEffect. A common pattern, and a costly one.",
};

export const STATE_ACTIONS = {
  filter: "Type “f” in the filter",
  toggle: "Mark “Review requested” read",
};

export const INBOX_MESSAGES: readonly InboxMessage[] = [
  { id: "1", title: "Build failed on main", read: false },
  { id: "2", title: "Review requested: checkout form", read: false },
  { id: "3", title: "Deploy finished for docs", read: true },
  { id: "4", title: "Weekly usage report", read: false },
];

export const INBOX_COPY = {
  label: "Example inbox",
  heading: "Inbox",
  unread: (count: number) => `${count} unread`,
  filter: "Filter messages",
  shown: (shown: number, total: number) => `${shown} of ${total} shown`,
  markRead: "Mark read",
  markUnread: "Mark unread",
  toggleName: (title: string, read: boolean) => `${read ? "Mark unread" : "Mark read"}: ${title}`,
  readState: (read: boolean) => (read ? "Read" : "Unread"),
  empty: "No messages match.",
  localNote: "The list can't see a filter that lives inside the input.",
};

export const RENDER_TREE_LABEL = "Component tree with render counts";
export const RENDER_TREE_STATIC_LABEL = "Component tree";
export const renderCountLabel = (count: number) => `${count} ${count === 1 ? "render" : "renders"}`;
export const RENDER_CHANGE_LABELS = {
  rendered: (times: number) => (times > 1 ? `rendered ×${times}` : "rendered"),
  skipped: "skipped",
  mounted: "mounted",
  unmounted: (times: number) => (times > 0 ? `rendered ×${times}, then unmounted` : "unmounted"),
};
export const RENDER_TREE_HINT = "Highlighted: rendered by the last action.";
export const stateStrategyAnnouncement = (label: string) =>
  `${label}. Counts reset; the tree shows what the next action renders.`;

export const RENDER_COMPONENT_NOTES: Record<StateStrategy, Record<string, string>> = {
  local: {
    App: "owns messages",
    Header: "props: unread",
    FilterInput: "owns filter",
    MessageList: "props: all messages",
    Footer: "props: count",
  },
  lifted: {
    App: "owns filter, messages",
    Header: "props: unread",
    Toolbar: "props: filter",
    FilterInput: "props: filter",
    MessageList: "props: visible rows",
    Footer: "props: count",
  },
  memo: {
    App: "owns filter, messages",
    Header: "memo · props: unread",
    Toolbar: "memo · props: filter",
    FilterInput: "memo · props: filter",
    MessageList: "memo · props: useMemo rows",
    Footer: "memo · props: count",
  },
  context: {
    App: "provides filter, messages",
    Header: "memo · useContext",
    Toolbar: "memo · no props",
    FilterInput: "memo · useContext",
    MessageList: "memo · useContext",
    Footer: "memo · useContext",
  },
  store: {
    App: "no state",
    Header: "selects unread",
    Toolbar: "no props",
    FilterInput: "selects filter",
    MessageList: "selects visible ids",
    Footer: "selects count",
  },
  effect: {
    App: "owns filter, messages",
    Header: "props: unread",
    Toolbar: "props: filter",
    FilterInput: "props: filter",
    MessageList: "copies rows into state in an effect",
    Footer: "props: count",
  },
};

export const ROW_NOTES: Record<StateStrategy, string> = {
  local: "props: message",
  lifted: "props: message",
  memo: "memo · props: message",
  context: "memo · props: message",
  store: "memo · selects its message",
  effect: "props: message",
};

export const PREDICTION_CAPTION =
  "Predicted renders per action, from the model the test suite checks";
export const PREDICTION_HEADERS = {
  strategy: "State lives in",
  total: "Renders",
};
export const predictionCell = (names: readonly string[]) =>
  names.length ? names.join(", ") : "nothing";

export const STATE_REFERENCE = {
  id: "state-reference",
  title: "Where state can live",
  caption: "Kinds of state, where each belongs and what it costs",
  headers: { kind: "State", lives: "Lives in", when: "Use it for", cost: "Cost" },
  rows: [
    {
      kind: "Local",
      lives: "useState in the component",
      when: "UI state one component owns: an open menu, an input draft",
      cost: "None, until a sibling needs it",
    },
    {
      kind: "Lifted",
      lives: "The nearest common parent",
      when: "State two or three nearby components share",
      cost: "Renders everything under the owner",
    },
    {
      kind: "Derived",
      lives: "Computed during render",
      when: "Anything that follows from other state: filtered rows, totals",
      cost: "The computation; useMemo when it is measurably slow",
    },
    {
      kind: "Context",
      lives: "A provider high in the tree",
      when: "Values that change rarely: theme, locale, the signed-in user",
      cost: "Every consumer renders on every change",
    },
    {
      kind: "External store",
      lives: "A module-level store read with useSyncExternalStore",
      when: "Shared client state that changes often and is read in many places",
      cost: "A dependency or a small store to own; selectors to keep stable",
    },
    {
      kind: "URL",
      lives: "Path and search params",
      when: "Anything a link should reproduce: filters, tabs, pagination",
      cost: "Serialisation, and a navigation per change",
    },
    {
      kind: "Server",
      lives: "A query cache, or Server Components",
      when: "Data the server owns. The client holds a cached copy, never the truth",
      cost: "Staleness, invalidation and loading states (see Caching)",
    },
  ],
};
