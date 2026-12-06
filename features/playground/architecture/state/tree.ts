import {
  INBOX_MESSAGES,
  RENDER_CHANGE_LABELS,
  RENDER_COMPONENT_NOTES,
  ROW_NOTES,
} from "data/architectureLab/state";
import {
  type RenderOutcome,
  rowComponent,
  type StateStrategy,
} from "features/playground/architecture/model/renders";
import type { RenderTreeNode } from "features/playground/architecture/viz/RenderTree";

export interface RenderCounts {
  counts?: ReadonlyMap<string, number>;
  last?: ReadonlyMap<string, RenderOutcome>;
}

/** The inbox's component tree, annotated with what each component reads and, when counted, its renders. */
export const inboxRenderTree = (
  strategy: StateStrategy,
  { counts, last }: RenderCounts = {}
): RenderTreeNode[] => {
  const node = (
    name: string,
    note: string | undefined,
    children?: RenderTreeNode[]
  ): RenderTreeNode => {
    const outcome = last?.get(name);
    return {
      id: name,
      label: name,
      note,
      count: counts ? (counts.get(name) ?? 0) : undefined,
      change: outcome?.change,
      delta: outcome?.renders,
      children,
    };
  };
  const notes = RENDER_COMPONENT_NOTES[strategy];
  const rows = INBOX_MESSAGES.map((message) => rowComponent(message.id))
    .filter((name) => !counts || counts.has(name) || last?.has(name))
    .map((name) => node(name, ROW_NOTES[strategy]));
  return [
    node("App", notes.App, [
      node("Header", notes.Header),
      node("Toolbar", notes.Toolbar, [node("FilterInput", notes.FilterInput)]),
      node("MessageList", notes.MessageList, rows),
      node("Footer", notes.Footer),
    ]),
  ];
};

export const describeRenderChange = (node: RenderTreeNode): string => {
  switch (node.change) {
    case "rendered":
      return RENDER_CHANGE_LABELS.rendered(node.delta ?? 1);
    case "unmounted":
      return RENDER_CHANGE_LABELS.unmounted(node.delta ?? 0);
    case "mounted":
      return RENDER_CHANGE_LABELS.mounted;
    default:
      return RENDER_CHANGE_LABELS.skipped;
  }
};
