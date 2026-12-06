export type PatternId =
  "monolithic" | "composition" | "compound" | "controlled" | "uncontrolled" | "headless" | "hook";

export const PATTERN_IDS: readonly PatternId[] = [
  "monolithic",
  "composition",
  "compound",
  "controlled",
  "uncontrolled",
  "headless",
  "hook",
];

export interface AccordionItemData {
  id: string;
  title: string;
  body: string;
}

export const ACCORDION_ITEMS: readonly AccordionItemData[] = [
  {
    id: "billing",
    title: "Billing",
    body: "Invoices go to the workspace owner on the first of the month. Card changes apply to the next invoice.",
  },
  {
    id: "notifications",
    title: "Notifications",
    body: "Failed builds and review requests email you at once; everything else waits for the daily digest.",
  },
  {
    id: "security",
    title: "Security",
    body: "Sessions expire after 30 days without activity. Signing out here signs out every device.",
  },
];

export const PATTERNS_EXPERIMENT = {
  id: "component-patterns",
  title: "Seven APIs for one accordion",
  summary:
    "Every tab is a working accordion with the same markup and keyboard behaviour. What changes is who owns the open state and how much of the markup the caller decides.",
  evidenceSource: "the source files below",
  notes: [
    "All seven render a button inside a heading with aria-expanded and aria-controls, and a labelled region, following the WAI-ARIA accordion pattern. Only the compound version adds arrow-key movement between headers, because only it knows its siblings.",
    "Start with the simplest shape that covers the real call sites. A monolithic component is fine until the third boolean prop; compound components and hooks earn their weight in a design system with many consumers.",
    "Controlled and uncontrolled are not rivals. Good primitives accept both, as native inputs do with value and defaultValue.",
  ],
};

export const PATTERN_LABELS: Record<PatternId, string> = {
  monolithic: "Monolithic",
  composition: "Composition",
  compound: "Compound",
  controlled: "Controlled",
  uncontrolled: "Uncontrolled",
  headless: "Headless",
  hook: "Hook",
};

export const PATTERN_FILES: Record<PatternId, string> = {
  monolithic: "Monolithic.tsx",
  composition: "Composition.tsx",
  compound: "Compound.tsx",
  controlled: "Controlled.tsx",
  uncontrolled: "Uncontrolled.tsx",
  headless: "Headless.tsx",
  hook: "Hook.tsx",
};

export const PATTERN_SUMMARIES: Record<PatternId, string> = {
  monolithic:
    "One component takes the data and every option as props and renders all the markup. Easy to adopt; each new need becomes another prop.",
  composition:
    "The caller writes the items as children, so a panel can hold any markup. Each item owns its own state, so the items can't coordinate.",
  compound:
    "Accordion, Item, Trigger and Panel share state through context. The caller arranges the parts; the parts still enforce single-open and keyboard movement.",
  controlled:
    "The parent owns which items are open and passes it down with a change handler. It can open everything, sync to the URL or persist it.",
  uncontrolled:
    "The component owns its state and takes only a default. Nothing to wire up, but the parent can't change it afterwards except by remounting it with a new key.",
  headless:
    "A render-prop component that provides state and prop getters and renders no markup of its own. The caller draws whatever it wants.",
  hook: "The same logic as a hook. Smallest surface and easiest to compose with other hooks; the caller wires every element itself.",
};

export const PATTERNS_TABLE = {
  id: "pattern-tradeoffs",
  title: "Trade-offs",
  caption: "What each component API gives the caller, and what it costs",
  headers: {
    pattern: "API",
    state: "Open state lives in",
    markup: "Markup decided by",
    cost: "Cost",
  },
  rows: [
    {
      pattern: "Monolithic",
      state: "The component",
      markup: "The component",
      cost: "Prop sprawl; every variation is a new option",
    },
    {
      pattern: "Composition",
      state: "Each item",
      markup: "Caller, inside items",
      cost: "No coordination between items",
    },
    {
      pattern: "Compound",
      state: "Shared context",
      markup: "Caller arranges the parts",
      cost: "Context plumbing; parts only work inside their parent",
    },
    {
      pattern: "Controlled",
      state: "The parent",
      markup: "The component",
      cost: "Every caller must hold and update state",
    },
    {
      pattern: "Uncontrolled",
      state: "The component",
      markup: "The component",
      cost: "The parent can only reset it by remounting",
    },
    {
      pattern: "Headless",
      state: "The component, exposed",
      markup: "Caller, all of it",
      cost: "Accessibility depends on the caller spreading the props",
    },
    {
      pattern: "Hook",
      state: "The calling component",
      markup: "Caller, all of it",
      cost: "Same as headless, without the extra element",
    },
  ],
};

export const PATTERN_COPY = {
  tabs: "Accordion API",
  sourceTitle: "Source",
  sourceSummary: (file: string) => `Show ${file}`,
  fallbackCaption: "The seven APIs and how a caller uses them",
  openAll: "Open all",
  closeAll: "Close all",
  parentState: "Parent state:",
  reset: "Reset by changing key",
  remounts: (count: number) => `Remounted ${count} ${count === 1 ? "time" : "times"}`,
  showDetails: "Show details",
  hideDetails: "Hide details",
  opened: (count: number, total: number) => `${count} of ${total} open`,
};
