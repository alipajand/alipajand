import type { ComponentGroup } from "data/designSystem/types";

export const DESIGN_SYSTEM_LAB_SLUG = "design-system";

export const DESIGN_SYSTEM_TITLE = "Design system";

export const DESIGN_SYSTEM_META_TITLE = "Design system lab | Ali Pajand";

export const DESIGN_SYSTEM_META_DESCRIPTION =
  "The components and tokens this site is built from: a workbench with live props and type-checked usage code, colour contrast in both themes, accessibility examples and compositions.";

export const DESIGN_SYSTEM_OVERLINE = "Playground / Lab";

export const DESIGN_SYSTEM_LEDE = [
  "The components and tokens this site runs on, documented from the same typed metadata that drives the controls. Nothing here is a copy: every preview imports the real component, and the usage code is compiled against it in the test suite.",
  "Example content is made up and says so. Contrast ratios are computed from the token values in the stylesheet, which a test keeps in step with the JavaScript mirror.",
];

export const WORKBENCH_SECTION = {
  id: "workbench",
  title: "Workbench",
  lede: [
    "Pick a component, change its props, and change the conditions around it: theme, text direction, width and motion. The usage code updates with it and only writes props that differ from the defaults.",
  ],
};

export const WORKBENCH_TITLE = "Component workbench";
export const WORKBENCH_SUMMARY =
  "The preview, the props controls and the usage code all read from one typed description of the component.";
export const WORKBENCH_EVIDENCE_SOURCE = "example content";

/** Query parameter that opens the workbench on a component, so a link can point at one. */
export const WORKBENCH_PARAM = "component";

/** The component the workbench starts on; the server renders its static version. */
export const WORKBENCH_DEFAULT_COMPONENT = "button";

export const WORKBENCH_COMPONENT_LABEL = "Component";
export const WORKBENCH_PROPS_HEADING = "Props";
export const WORKBENCH_NO_PROPS = "This component has no props to change here.";
export const WORKBENCH_PREVIEW_LABEL = "Preview";
export const WORKBENCH_CODE_HEADING = "Usage";
export const WORKBENCH_CODE_LABEL = "Generated usage code";
export const WORKBENCH_API_SUMMARY = "Props reference";
export const WORKBENCH_A11Y_HEADING = "Accessibility";

export const WORKBENCH_VIEWPORT_LEGEND = "Width";
export const WORKBENCH_VIEWPORTS = [
  { value: "mobile", label: "375", width: 375 },
  { value: "tablet", label: "768", width: 768 },
  { value: "full", label: "Full", width: null },
  { value: "custom", label: "Custom", width: null },
] as const;
export type WorkbenchViewport = (typeof WORKBENCH_VIEWPORTS)[number]["value"];
export const WORKBENCH_CUSTOM_WIDTH_LABEL = "Custom width";
export const WORKBENCH_CUSTOM_WIDTH = { min: 280, max: 1280, step: 8, initial: 520 } as const;

export const WORKBENCH_THEME_LEGEND = "Theme";
export const WORKBENCH_THEMES = [
  { value: "page", label: "Page" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] as const;
export type WorkbenchTheme = (typeof WORKBENCH_THEMES)[number]["value"];

export const WORKBENCH_DIRECTION_LEGEND = "Direction";
export const WORKBENCH_DIRECTIONS = [
  { value: "ltr", label: "LTR" },
  { value: "rtl", label: "RTL" },
] as const;
export type WorkbenchDirection = (typeof WORKBENCH_DIRECTIONS)[number]["value"];

export const WORKBENCH_MOTION_LEGEND = "Motion";
export const WORKBENCH_MOTIONS = [
  { value: "page", label: "Page" },
  { value: "reduce", label: "Reduce" },
] as const;
export type WorkbenchMotion = (typeof WORKBENCH_MOTIONS)[number]["value"];

export const WORKBENCH_RESET_LABEL = "Reset workbench";
export const WORKBENCH_RESET_ANNOUNCEMENT = "Workbench reset to its starting state.";
export const workbenchComponentAnnouncement = (name: string) => `Showing ${name}.`;

export const COPY_CODE_LABEL = "Copy code";
export const COPY_CODE_DONE = "Copied";
export const COPY_CODE_SELECTED = "Selected";
export const copyCodeAnnouncement = (name: string) => `${name} usage code copied to the clipboard.`;
export const copyCodeSelectedAnnouncement = (name: string) =>
  `Clipboard unavailable. ${name} usage code is selected; press Control or Command and C to copy it.`;

export const WORKBENCH_NOTES = [
  "Each component's description is typed against its real props, so offering an option the component doesn't accept is a compile error, not a stale doc.",
  "A Jest test compiles the generated code for every component in its starting state, each control moved on its own, and every option together, against the real components with the TypeScript compiler.",
  "Theme is applied by redeclaring every colour token on the preview from the same palette the stylesheet uses, so the whole kit follows without a second stylesheet. Setting color-scheme alone isn't enough, because the tokens resolve once at the page root.",
  "Width constrains the preview box. Components that change layout at viewport breakpoints still follow the window, so resize the window to see those.",
  "Reduce motion stops CSS animation and transition inside the preview. Script-driven motion reads the system setting, which a page can't override.",
  "Forced colours (Windows contrast themes) can't be switched on from a page. Emulate them in Chrome DevTools under Rendering. Only some components have forced-colours rules so far, the switch and tooltip among them; the rest have not been checked there.",
];

export const REFERENCE_SECTION = {
  id: "components",
  title: "Components",
  lede: [
    "Every component in the kit: what it is for, its props, and what it does for keyboard and screen reader users. This part needs no JavaScript.",
  ],
};

export const REFERENCE_GROUP_ORDER: readonly ComponentGroup[] = [
  "Actions",
  "Forms",
  "Overlays",
  "Feedback",
  "Data",
  "Labels",
];

export const REFERENCE_IMPORT_LABEL = "Import";
export const referencePropsCaption = (name: string) => `${name} props`;
export const REFERENCE_PASSES_THROUGH = "Also accepts";
export const referenceOpenInWorkbench = (name: string) => `Open ${name} in the workbench`;
export const REFERENCE_USAGE_SUMMARY = "Usage";
export const referenceUsageLabel = (name: string) => `${name} usage code`;
export const REFERENCE_PLANNED_HEADING = "Not built yet";
export const REFERENCE_PLANNED = [
  "Command palette: no page on this site needs one yet. It gets a slot here when one does.",
];

export const PROPS_TABLE_HEADERS = {
  name: "Prop",
  type: "Type",
  defaultValue: "Default",
  description: "Description",
};
export const PROPS_TABLE_REQUIRED = "required";
export const PROPS_TABLE_NONE = "none";
