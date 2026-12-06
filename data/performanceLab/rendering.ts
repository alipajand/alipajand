import type { RenderAction, RenderVariant } from "features/playground/performance/model/renders";

export const RENDER_EXPERIMENT = {
  id: "render-cost",
  title: "What commits, and what it costs",
  summary:
    "A board of 48 cells and a summary that counts finished items, wired eight ways. Re-render the parent with state the cells don't read, or change one item, and see how many components commit. Add work to each cell to see what an unnecessary render costs.",
  evidenceSource: "commit counts and timestamps in your browser",
  notes: [
    "memo() only helps when every prop keeps its identity. An inline arrow function or object literal is a new value on every render, so a memoized child re-renders anyway, and now also pays for the comparison.",
    "useCallback and useMemo are for keeping props stable for a memoized child, not a general speed-up. Without the memo() on the other end they add work and noise.",
    "A context consumer re-renders whenever the provider's value changes identity, memoized or not. Splitting rarely changing values into their own context helps; context still has no selectors, so one changed item re-renders every consumer of the list.",
    "A store read with useSyncExternalStore and a selector re-renders only the components whose selected value changed. That is the pattern behind most state libraries.",
    "State copied from props in an effect costs a second commit with stale values in between. Derive it during render, and memoize only if the calculation is measurably slow.",
    "With no work per cell, all of this is a few milliseconds. Optimise the renders that are measurably slow, not every render.",
  ],
};

export const RENDER_VARIANT_LABELS: Record<RenderVariant, string> = {
  plain: "Plain children",
  "memo-unstable": "memo() with inline props",
  "memo-stable": "memo() with stable props",
  "context-object": "One context object",
  "context-split": "Split contexts",
  selector: "Store with selectors",
  "derived-effect": "Summary synced in an effect",
  "derived-render": "Summary derived in render",
};

export const RENDER_VARIANT_DESCRIPTIONS: Record<RenderVariant, string> = {
  plain: "Cells are ordinary components; the board passes each its item.",
  "memo-unstable":
    "Cells are wrapped in memo(), but receive onToggle={() => toggle(id)} and style={{…}}.",
  "memo-stable":
    "Cells are memoized; the callback comes from useCallback and unchanged items keep their identity.",
  "context-object": "The board provides { items, tick, toggle } as one new object each render.",
  "context-split":
    "Items and the toggle are in separate contexts; the parent's unrelated state is in neither.",
  selector:
    "Items live in an external store; each cell selects its own item with useSyncExternalStore.",
  "derived-effect": "The summary copies the finished count into state with useEffect.",
  "derived-render": "The summary counts finished items while rendering.",
};

export const RENDER_ACTION_LABELS: Record<RenderAction, string> = {
  parent: "Re-render the parent",
  item: "Change one item",
};

export const RENDER_WORK = [
  { value: "0", label: "None", iterations: 0 },
  { value: "1", label: "Light", iterations: 4_000 },
  { value: "2", label: "Heavy", iterations: 40_000 },
] as const;

export const RENDER_COPY = {
  variant: "Wiring",
  work: "Work per cell render",
  reset: "Reset counts",
  board: "Board",
  cells: "Cells",
  summary: "Summary",
  cellName: (index: number, done: boolean) =>
    `Item ${index + 1}, ${done ? "finished" : "open"}, commits: `,
  summaryText: (done: number, total: number) => `${done} of ${total} finished`,
  summaryCommits: " · summary commits: ",
  gridLabel: "Cells, with how many times each has committed",
  lastAction: "Last action",
  measured: "Measured",
  predicted: "Model",
  match: "matches the model",
  mismatch: "differs from the model",
  duration: "Update to commit",
  durationNote: "Timed around the update in this production build.",
  metric: "Update to commit",
  runLabel: (variant: string, action: string) => `${variant}: ${action.toLowerCase()}`,
  predictionCaption: "Commits per action, from React's bail-out rules",
  predictionHeaders: { variant: "Wiring", parent: "Re-render the parent", item: "Change one item" },
  cell: (board: number, cells: number, summary: number) =>
    `board ${board} · cells ${cells} · summary ${summary}`,
  announce: (variant: string, total: number, ms: string) =>
    `${variant}: ${total} ${total === 1 ? "commit" : "commits"}, ${ms}.`,
  nothingYet: "Choose an action to count commits.",
  chartCaption: "Commits for the last action, measured",
};
