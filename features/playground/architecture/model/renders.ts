/**
 * Which components of a small inbox re-render when its state changes, for six ways of owning
 * that state. The predictions follow React's rules: a component renders when its own state
 * changes, when its parent renders (unless it is memoised and its props are equal), when a
 * context it reads changes, or when the slice it selects from an external store changes.
 */
export type StateStrategy = "local" | "lifted" | "memo" | "context" | "store" | "effect";

export const STATE_STRATEGIES: readonly StateStrategy[] = [
  "local",
  "lifted",
  "memo",
  "context",
  "store",
  "effect",
];

export interface InboxMessage {
  id: string;
  title: string;
  read: boolean;
}

export interface InboxState {
  filter: string;
  messages: readonly InboxMessage[];
}

export type InboxAction = { type: "filter"; value: string } | { type: "toggle"; id: string };

const STATIC_COMPONENTS = [
  "App",
  "Header",
  "Toolbar",
  "FilterInput",
  "MessageList",
  "Footer",
] as const;

export type StaticComponent = (typeof STATIC_COMPONENTS)[number];

export const rowComponent = (id: string) => `Row ${id}`;

export interface RenderOutcome {
  renders: number;
  change: "rendered" | "skipped" | "mounted" | "unmounted";
}

export type RenderReport = ReadonlyMap<string, RenderOutcome>;

export const applyInboxAction = (state: InboxState, action: InboxAction): InboxState =>
  action.type === "filter"
    ? { ...state, filter: action.value }
    : {
        ...state,
        messages: state.messages.map((message) =>
          message.id === action.id ? { ...message, read: !message.read } : message
        ),
      };

export const visibleMessages = (state: InboxState): readonly InboxMessage[] => {
  const needle = state.filter.trim().toLowerCase();
  return needle
    ? state.messages.filter((message) => message.title.toLowerCase().includes(needle))
    : state.messages;
};

export const unreadCount = (state: InboxState): number =>
  state.messages.filter((message) => !message.read).length;

/** With local state the filter lives in the input, so the list never sees it. */
const listedMessages = (strategy: StateStrategy, state: InboxState) =>
  strategy === "local" ? state.messages : visibleMessages(state);

export const predictRenders = (
  strategy: StateStrategy,
  before: InboxState,
  action: InboxAction
): RenderReport => {
  const after = applyInboxAction(before, action);
  const filterChanged = before.filter !== after.filter;
  const messagesChanged = before.messages !== after.messages;
  const unreadChanged = unreadCount(before) !== unreadCount(after);
  const beforeRows = listedMessages(strategy, before);
  const afterRows = listedMessages(strategy, after);
  const countChanged = beforeRows.length !== afterRows.length;
  const idsChanged = beforeRows.map((m) => m.id).join() !== afterRows.map((m) => m.id).join();
  const rowChanged = (id: string) =>
    before.messages.find((m) => m.id === id) !== after.messages.find((m) => m.id === id);

  const report = new Map<string, RenderOutcome>();
  const set = (name: string, renders: number) =>
    report.set(name, { renders, change: renders > 0 ? "rendered" : "skipped" });

  let staticRenders: Record<StaticComponent, number>;
  /** How many times a row that stays on screen renders, given whether its message changed. */
  let rowRenders: (changed: boolean) => number;
  /** Rows that leave still render this many times before they unmount. */
  let leavingRenders = 0;

  switch (strategy) {
    case "local":
      staticRenders = filterChanged
        ? { App: 0, Header: 0, Toolbar: 0, FilterInput: 1, MessageList: 0, Footer: 0 }
        : { App: 1, Header: 1, Toolbar: 1, FilterInput: 1, MessageList: 1, Footer: 1 };
      rowRenders = () => staticRenders.MessageList;
      break;
    case "lifted":
      staticRenders = { App: 1, Header: 1, Toolbar: 1, FilterInput: 1, MessageList: 1, Footer: 1 };
      rowRenders = () => 1;
      break;
    case "memo":
      staticRenders = {
        App: 1,
        Header: unreadChanged ? 1 : 0,
        Toolbar: filterChanged ? 1 : 0,
        FilterInput: filterChanged ? 1 : 0,
        MessageList: filterChanged || messagesChanged ? 1 : 0,
        Footer: countChanged ? 1 : 0,
      };
      rowRenders = (changed) => (changed && staticRenders.MessageList > 0 ? 1 : 0);
      break;
    case "context":
      staticRenders = { App: 1, Header: 1, Toolbar: 0, FilterInput: 1, MessageList: 1, Footer: 1 };
      rowRenders = (changed) => (changed ? 1 : 0);
      break;
    case "store":
      staticRenders = {
        App: 0,
        Header: unreadChanged ? 1 : 0,
        Toolbar: 0,
        FilterInput: filterChanged ? 1 : 0,
        MessageList: idsChanged ? 1 : 0,
        Footer: countChanged ? 1 : 0,
      };
      // Each row selects its own message, so it renders without the list.
      rowRenders = (changed) => (changed ? 1 : 0);
      break;
    case "effect":
      // The list copies its rows into state from an effect, so it renders once with the old rows
      // and again after the effect has stored the new ones.
      staticRenders = { App: 1, Header: 1, Toolbar: 1, FilterInput: 1, MessageList: 2, Footer: 1 };
      rowRenders = () => 2;
      leavingRenders = 1;
      break;
  }

  for (const name of STATIC_COMPONENTS) set(name, staticRenders[name]);
  const beforeIds = new Set(beforeRows.map((message) => message.id));
  const afterIds = new Set(afterRows.map((message) => message.id));
  for (const message of before.messages) {
    const name = rowComponent(message.id);
    const was = beforeIds.has(message.id);
    const is = afterIds.has(message.id);
    if (was && is) set(name, rowRenders(rowChanged(message.id)));
    else if (!was && is) report.set(name, { renders: 1, change: "mounted" });
    else if (was && !is) report.set(name, { renders: leavingRenders, change: "unmounted" });
  }
  return report;
};

export const renderTotal = (report: RenderReport): number =>
  [...report.values()].reduce((sum, outcome) => sum + outcome.renders, 0);
