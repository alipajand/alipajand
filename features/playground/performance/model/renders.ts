export type RenderVariant =
  | "plain"
  | "memo-unstable"
  | "memo-stable"
  | "context-object"
  | "context-split"
  | "selector"
  | "derived-effect"
  | "derived-render";

export const RENDER_VARIANTS: readonly RenderVariant[] = [
  "plain",
  "memo-unstable",
  "memo-stable",
  "context-object",
  "context-split",
  "selector",
  "derived-effect",
  "derived-render",
];

/** "parent": state the cells don't read changes in their parent. "item": one cell's item changes. */
export type RenderAction = "parent" | "item";

export const RENDER_ACTIONS: readonly RenderAction[] = ["parent", "item"];

export const CELL_COUNT = 48;

export interface RenderPrediction {
  /** The component that owns the unrelated state. */
  board: number;
  /** How many of the CELL_COUNT cells commit. */
  cells: number;
  /** Commits of the summary that counts finished items. */
  summary: number;
}

/**
 * What React commits for one action under each wiring, from its bail-out rules: a component
 * re-renders when its parent does unless it is memoized and every prop is the same object;
 * a context consumer re-renders when the provider's value changes identity, memoized or not;
 * a useSyncExternalStore subscriber re-renders only when its selected snapshot changes; and
 * state set in an effect costs a second commit.
 */
export const predictRenders = (variant: RenderVariant, action: RenderAction): RenderPrediction => {
  const all = CELL_COUNT;
  switch (variant) {
    case "plain":
    case "memo-unstable":
    case "context-object":
      return { board: 1, cells: all, summary: 1 };
    case "memo-stable":
    case "derived-render":
      return { board: 1, cells: action === "item" ? 1 : 0, summary: 1 };
    case "context-split":
      return action === "item"
        ? { board: 1, cells: all, summary: 1 }
        : { board: 1, cells: 0, summary: 0 };
    case "selector":
      return action === "item"
        ? { board: 0, cells: 1, summary: 1 }
        : { board: 1, cells: 0, summary: 0 };
    case "derived-effect":
      return action === "item"
        ? { board: 1, cells: 1, summary: 2 }
        : { board: 1, cells: 0, summary: 1 };
  }
};

export const renderTotal = ({ board, cells, summary }: RenderPrediction): number =>
  board + cells + summary;
