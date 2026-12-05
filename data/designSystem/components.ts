import type { EvidenceBadgeProps, BadgeProps } from "components/hairline/Badge/Badge";
import type { ButtonProps } from "components/hairline/Button/Button";
import type { CheckboxProps } from "components/hairline/Checkbox/Checkbox";
import type { DataTableProps } from "components/hairline/DataTable/DataTable";
import type { DialogProps } from "components/hairline/Dialog/Dialog";
import type { DisclosureProps } from "components/hairline/Disclosure/Disclosure";
import type { PaginationProps } from "components/hairline/Pagination/Pagination";
import type { PopoverProps } from "components/hairline/Popover/Popover";
import type { ProgressProps } from "components/hairline/Progress/Progress";
import type { RadioGroupProps } from "components/hairline/RadioGroup/RadioGroup";
import type { SegmentedControlProps } from "components/hairline/SegmentedControl/SegmentedControl";
import type { SelectProps } from "components/hairline/Select/Select";
import type { SkeletonProps } from "components/hairline/Skeleton/Skeleton";
import type { SliderProps } from "components/hairline/Slider/Slider";
import type { EmptyStateProps, ErrorStateProps } from "components/hairline/StatePanel/StatePanel";
import type { SwitchProps } from "components/hairline/Switch/Switch";
import type { TabsProps } from "components/hairline/Tabs/Tabs";
import type { TextFieldProps } from "components/hairline/TextField/TextField";
import type { ToastRegionProps } from "components/hairline/Toast/Toast";
import type { TooltipProps } from "components/hairline/Tooltip/Tooltip";
import { EVIDENCE_KINDS } from "data/evidence";
import {
  EXAMPLE_DIGEST_OPTIONS,
  EXAMPLE_SEGMENTS,
  EXAMPLE_SERVICE_COLUMNS,
  EXAMPLE_SERVICES,
  EXAMPLE_TABS,
  EXAMPLE_TIME_ZONES,
  type ExampleService,
} from "data/designSystem/examples";
import type { AnyComponentDoc, ComponentDoc } from "data/designSystem/types";
import { formatLiteral } from "utils/designSystem/codegen";

const KIT = "components/hairline";
const literal = (value: unknown) => JSON.stringify(value);
const constant = (name: string, records: readonly object[]) =>
  `const ${name} = ${formatLiteral(records)} as const;`;
const define = <P>(doc: ComponentDoc<P>): AnyComponentDoc => doc as unknown as AnyComponentDoc;

const FIELD_PROPS = [
  {
    name: "label",
    type: "string",
    required: true,
    description: "Visible label and the control's accessible name.",
    control: { kind: "text", maxLength: 80 },
    initial: "Email",
  },
  {
    name: "hint",
    type: "string",
    description: "Help text under the control, linked with aria-describedby.",
    control: { kind: "text", maxLength: 160 },
    initial: "We only use it to reply.",
  },
  {
    name: "error",
    type: "string",
    description: "Error text. Sets aria-invalid and is read after the hint.",
    control: { kind: "text", maxLength: 160 },
  },
  {
    name: "required",
    type: "boolean",
    defaultValue: false,
    description: 'Native required, with "(required)" spelled out in the label.',
    control: { kind: "boolean" },
  },
  {
    name: "disabled",
    type: "boolean",
    defaultValue: false,
    description: "Native disabled: skipped by Tab and not submitted.",
    control: { kind: "boolean" },
  },
  {
    name: "size",
    type: '"sm" | "md"',
    defaultValue: "md",
    description: "Density. sm: 32px controls for toolbars and dense tables. md: 44px.",
    control: { kind: "select", options: ["sm", "md"] },
  },
  {
    name: "hideLabel",
    type: "boolean",
    defaultValue: false,
    description: "Keeps the label for screen readers only, when a heading already names it.",
    control: { kind: "boolean" },
  },
] as const;

const button = define<ButtonProps>({
  id: "button",
  name: "Button",
  importPath: `${KIT}/Button/Button`,
  group: "Actions",
  summary:
    'Actions. Defaults to type="button" so it never submits a form by accident; LinkButton shares the styles for navigation.',
  passesThrough: "<button> attributes except disabled",
  childrenProp: "children",
  props: [
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The label. Say what happens: “Save changes”, not “OK”.",
      control: { kind: "text", maxLength: 80 },
      initial: "Save changes",
    },
    {
      name: "variant",
      type: '"outline" | "solid" | "quiet"',
      defaultValue: "outline",
      description:
        "outline: hairline box that inverts on hover. solid: the inverted fill. quiet: no box until hover.",
      control: { kind: "select", options: ["outline", "solid", "quiet"] },
    },
    {
      name: "size",
      type: '"sm" | "md"',
      defaultValue: "md",
      description: "Density. sm: 24px tall for toolbars. md: 44px tall for primary actions.",
      control: { kind: "select", options: ["sm", "md"] },
    },
    {
      name: "disabled",
      type: "boolean",
      defaultValue: false,
      description:
        "Unavailable but still focusable (aria-disabled), so its label can be found and read.",
      control: { kind: "boolean" },
    },
    {
      name: "loading",
      type: "boolean",
      defaultValue: false,
      description:
        "Work in progress: aria-busy, clicks ignored, and the loading label read after the text.",
      control: { kind: "boolean" },
    },
    {
      name: "block",
      type: "boolean",
      defaultValue: false,
      description: "Stretches to the container's width.",
      control: { kind: "boolean" },
    },
    {
      name: "loadingLabel",
      type: "string",
      defaultValue: "Working",
      description: "Read after the label while loading.",
      control: { kind: "text", maxLength: 40 },
    },
    {
      name: "type",
      type: '"button" | "submit" | "reset"',
      defaultValue: "button",
      description: "Native button type.",
    },
    {
      name: "onClick",
      type: "(event) => void",
      description: "Not called while disabled or loading.",
    },
  ],
  accessibility: [
    "Disabled and loading buttons stay in the tab order with aria-disabled, so a keyboard or screen reader user can still find them; clicks are ignored in code.",
    "Loading adds aria-busy and appends the loading label to the accessible name.",
    "The pressed scale (0.98) uses the instant duration and stops under reduced motion.",
    "Focus is the 2px line-colour ring; on a solid button it turns to the ground colour inside the edge.",
  ],
  density: true,
});

const textField = define<TextFieldProps>({
  id: "text-field",
  name: "TextField",
  importPath: `${KIT}/TextField/TextField`,
  group: "Forms",
  summary:
    "A labelled single-line input with hint and error wired by id. TextArea takes the same field props for multi-line text.",
  passesThrough: "<input> attributes, including ref, value and onChange",
  props: [
    ...FIELD_PROPS,
    {
      name: "type",
      type: '"text" | "email" | "search" | "url" | "tel" | "password" | "number"',
      defaultValue: "text",
      description: "Input type; it picks the on-screen keyboard on phones.",
      control: {
        kind: "select",
        options: ["text", "email", "search", "url", "tel", "password", "number"],
      },
      initial: "email",
    },
    {
      name: "placeholder",
      type: "string",
      description: "An example value. Never a replacement for the label.",
      control: { kind: "text", maxLength: 80 },
    },
    {
      name: "showOptional",
      type: "boolean",
      defaultValue: false,
      description: 'Spells out "(optional)" when most fields in a form are required.',
      control: { kind: "boolean" },
    },
  ],
  accessibility: [
    "The label is a real <label for>, so clicking it focuses the input and it is the accessible name.",
    "aria-describedby lists the hint, then the error, then any id the caller passes; an error also sets aria-invalid.",
    "Required is spelled out in the label text, not shown with an asterisk or colour.",
    "The error is marked with a cross and weight, never colour alone; forms announce errors through a summary, not per field.",
  ],
  density: true,
});

const select = define<SelectProps>({
  id: "select",
  name: "Select",
  importPath: `${KIT}/Select/Select`,
  group: "Forms",
  summary:
    "A native select with the field's label, hint and error. Type-ahead and the phone picker come from the platform.",
  passesThrough: "<select> attributes, including ref, value and onChange",
  example: () => ({
    setup: [constant("timeZones", EXAMPLE_TIME_ZONES)],
    fixed: { options: "timeZones" },
  }),
  props: [
    {
      name: "options",
      type: "{ value; label; disabled? }[]",
      required: true,
      description: "The choices, in order.",
    },
    {
      name: "emptyOption",
      type: "string",
      description: 'A first option with an empty value, such as "Choose a time zone".',
      control: { kind: "text", maxLength: 60 },
    },
    ...FIELD_PROPS.map((prop) =>
      prop.name === "label" ? { ...prop, initial: "Time zone" } : prop
    ),
  ],
  accessibility: [
    "A native <select> is announced as a combo box with its value, and works with every input method without script.",
    "Hint and error are wired the same way as TextField.",
  ],
  density: true,
});

const checkbox = define<CheckboxProps>({
  id: "checkbox",
  name: "Checkbox",
  importPath: `${KIT}/Checkbox/Checkbox`,
  group: "Forms",
  summary:
    "A native checkbox. The description sits outside the label so the accessible name stays short.",
  passesThrough: "<input> attributes, including checked, defaultChecked and onChange",
  props: [
    {
      name: "label",
      type: "ReactNode",
      required: true,
      description: "What checking it means.",
      control: { kind: "text", maxLength: 80 },
      initial: "Send me a copy",
    },
    {
      name: "description",
      type: "string",
      description: "Secondary text, linked with aria-describedby.",
      control: { kind: "text", maxLength: 160 },
      initial: "To the address above.",
    },
    {
      name: "defaultChecked",
      type: "boolean",
      description: "Starting state when uncontrolled.",
      control: { kind: "boolean" },
    },
    {
      name: "disabled",
      type: "boolean",
      defaultValue: false,
      description: "Native disabled.",
      control: { kind: "boolean" },
    },
  ],
  accessibility: [
    "The native box keeps the platform's focus, checked and forced-colours rendering; accent-color themes it.",
    "The label is part of the pointer target, so the target is the whole row, not the 18px box.",
  ],
});

const radioGroup = define<RadioGroupProps<(typeof EXAMPLE_DIGEST_OPTIONS)[number]["value"]>>({
  id: "radio-group",
  name: "RadioGroup",
  importPath: `${KIT}/RadioGroup/RadioGroup`,
  group: "Forms",
  summary: "One choice from a short list, on native radios in a fieldset with a legend.",
  example: () => ({
    setup: [constant("digestOptions", EXAMPLE_DIGEST_OPTIONS)],
    fixed: { options: "digestOptions" },
  }),
  props: [
    {
      name: "legend",
      type: "string",
      required: true,
      description: "Names the group; read when focus enters it.",
      control: { kind: "text", maxLength: 60 },
      initial: "Email digest",
    },
    {
      name: "name",
      type: "string",
      required: true,
      description: "Shared radio name, unique within the form.",
      control: { kind: "text", maxLength: 40 },
      initial: "digest",
    },
    {
      name: "options",
      type: "{ value; label; description?; disabled? }[]",
      required: true,
      description: "The choices.",
    },
    {
      name: "defaultValue",
      type: "V",
      description: "Starting choice when uncontrolled; works without JavaScript.",
      control: { kind: "select", options: ["daily", "weekly", "never"] },
      initial: "weekly",
    },
    {
      name: "orientation",
      type: '"vertical" | "horizontal"',
      defaultValue: "vertical",
      description:
        "vertical for options with descriptions; horizontal for two or three short labels.",
      control: { kind: "select", options: ["vertical", "horizontal"] },
    },
    {
      name: "hint",
      type: "string",
      description: "Linked to the fieldset.",
      control: { kind: "text", maxLength: 120 },
    },
    {
      name: "error",
      type: "string",
      description: "Linked to the fieldset after the hint.",
      control: { kind: "text", maxLength: 120 },
    },
    {
      name: "disabled",
      type: "boolean",
      defaultValue: false,
      description: "Disables the whole fieldset.",
      control: { kind: "boolean" },
    },
    {
      name: "hideLegend",
      type: "boolean",
      defaultValue: false,
      description: "Screen readers only.",
      control: { kind: "boolean" },
    },
    { name: "value", type: "V", description: "Controlled choice; pass onChange with it." },
    {
      name: "onChange",
      type: "(value: V) => void",
      description: "Called with the option's typed value.",
    },
  ],
  accessibility: [
    "Tab enters the group once, on the checked radio; arrow keys move and select.",
    "Each option's description is its own aria-describedby, so it is read with that option only.",
  ],
});

const switchDoc = define<SwitchProps>({
  id: "switch",
  name: "Switch",
  importPath: `${KIT}/Switch/Switch`,
  group: "Forms",
  summary: 'An on/off setting that applies at once: a native checkbox with role="switch".',
  passesThrough: "<input> attributes, including checked, defaultChecked and onChange",
  props: [
    {
      name: "label",
      type: "string",
      required: true,
      description: "Names the setting, never the state.",
      control: { kind: "text", maxLength: 80 },
      initial: "Email notifications",
    },
    {
      name: "description",
      type: "string",
      description: "What turning it on does.",
      control: { kind: "text", maxLength: 160 },
      initial: "One message a week, never more.",
    },
    {
      name: "defaultChecked",
      type: "boolean",
      description: "Starting state when uncontrolled.",
      control: { kind: "boolean" },
    },
    {
      name: "disabled",
      type: "boolean",
      defaultValue: false,
      description: "Native disabled.",
      control: { kind: "boolean" },
    },
  ],
  accessibility: [
    "Announced as a switch that is on or off; Space toggles it.",
    "The track and thumb carry the state with position and fill, not colour; the thumb travels on the inline axis, so it mirrors in right-to-left text.",
    "Use a checkbox instead when the choice only applies after a form is submitted.",
  ],
});

const slider = define<SliderProps>({
  id: "slider",
  name: "Slider",
  importPath: `${KIT}/Slider/Slider`,
  group: "Forms",
  summary: "A native range input with its value always visible beside the label.",
  props: [
    {
      name: "label",
      type: "string",
      required: true,
      description: "Accessible name.",
      control: { kind: "text", maxLength: 60 },
      initial: "Preview width",
    },
    {
      name: "min",
      type: "number",
      defaultValue: 0,
      description: "Lowest value.",
      control: { kind: "number", min: 0, max: 400, step: 10 },
      initial: 320,
    },
    {
      name: "max",
      type: "number",
      defaultValue: 100,
      description: "Highest value.",
      control: { kind: "number", min: 100, max: 2000, step: 10 },
      initial: 1440,
    },
    {
      name: "step",
      type: "number",
      defaultValue: 1,
      description: "Step for arrow keys.",
      control: { kind: "number", min: 1, max: 100, step: 1 },
      initial: 10,
    },
    {
      name: "defaultValue",
      type: "number",
      description: "Starting value when uncontrolled.",
      control: { kind: "number", min: 0, max: 2000, step: 10 },
      initial: 768,
    },
    {
      name: "unit",
      type: "string",
      defaultValue: "",
      description: "Shown after the value and read in aria-valuetext.",
      control: { kind: "text", maxLength: 8 },
      initial: "px",
    },
    {
      name: "hint",
      type: "string",
      description: "Help text, linked with aria-describedby.",
      control: { kind: "text", maxLength: 120 },
    },
    {
      name: "disabled",
      type: "boolean",
      defaultValue: false,
      description: "Native disabled.",
      control: { kind: "boolean" },
    },
    { name: "value", type: "number", description: "Controlled value; pass onChange with it." },
    {
      name: "onChange",
      type: "(value: number) => void",
      description: "Called with the new number.",
    },
  ],
  accessibility: [
    "Arrow keys step, Page Up and Page Down jump, Home and End go to the ends: all native.",
    "The visible value is aria-hidden because the input already exposes it; aria-valuetext adds the unit.",
  ],
});

const segmented = define<SegmentedControlProps<(typeof EXAMPLE_SEGMENTS)[number]["value"]>>({
  id: "segmented-control",
  name: "SegmentedControl",
  importPath: `${KIT}/SegmentedControl/SegmentedControl`,
  group: "Forms",
  summary: "One of a few options side by side, on native radios. The theme switch uses it.",
  example: () => ({
    imports: [{ from: "react", names: ["useState"] }],
    setup: [
      constant("views", EXAMPLE_SEGMENTS),
      'const [view, setView] = useState<(typeof views)[number]["value"]>("list");',
    ],
    fixed: { options: "views", value: "view", onChange: "setView" },
  }),
  props: [
    {
      name: "legend",
      type: "string",
      required: true,
      description: "Names the group.",
      control: { kind: "text", maxLength: 40 },
      initial: "View",
    },
    {
      name: "name",
      type: "string",
      required: true,
      description: "Shared radio name.",
      control: { kind: "text", maxLength: 40 },
      initial: "view",
    },
    {
      name: "options",
      type: "{ value; label }[]",
      required: true,
      description: "Two to four short options.",
    },
    {
      name: "value",
      type: "V | null",
      required: true,
      description: "Selected option; null before it is known.",
    },
    {
      name: "onChange",
      type: "(value: V) => void",
      required: true,
      description: "Called with the typed value.",
    },
    {
      name: "size",
      type: '"sm" | "md"',
      defaultValue: "sm",
      description: "Density. sm: 28px segments. md: 44px.",
      control: { kind: "select", options: ["sm", "md"] },
    },
    {
      name: "hideLegend",
      type: "boolean",
      defaultValue: false,
      description: "Screen readers only.",
      control: { kind: "boolean" },
    },
  ],
  accessibility: [
    "Tab enters once; arrow keys move and select, as with any radio group.",
    "The checked segment is an inversion of fill and text, readable without colour.",
  ],
  density: true,
});

const tabs = define<TabsProps<(typeof EXAMPLE_TABS)[number]["value"]>>({
  id: "tabs",
  name: "Tabs",
  importPath: `${KIT}/Tabs/Tabs`,
  group: "Data",
  summary:
    "Panels behind a row of tabs with a roving tabindex. Avoid them for content that must read without JavaScript.",
  example: () => ({
    setup: [
      [
        "const items = [",
        ...EXAMPLE_TABS.map(
          (tab) =>
            `  {\n    value: ${literal(tab.value)},\n    label: ${literal(tab.label)},\n    content: <p>${tab.text}</p>,\n  },`
        ),
        "];",
      ].join("\n"),
    ],
    fixed: { items: "items" },
  }),
  props: [
    {
      name: "label",
      type: "string",
      required: true,
      description: "Names the tab list.",
      control: { kind: "text", maxLength: 40 },
      initial: "Project",
    },
    {
      name: "items",
      type: "{ value; label; content }[]",
      required: true,
      description: "Tabs and their panels.",
    },
    {
      name: "activation",
      type: '"automatic" | "manual"',
      defaultValue: "automatic",
      description:
        "automatic: arrows select as they move. manual: arrows move focus, Enter or Space selects.",
      control: { kind: "select", options: ["automatic", "manual"] },
    },
    {
      name: "size",
      type: '"sm" | "md"',
      defaultValue: "md",
      description: "Density.",
      control: { kind: "select", options: ["sm", "md"] },
    },
    {
      name: "defaultValue",
      type: "V",
      description: "Starting tab when uncontrolled.",
      control: { kind: "select", options: ["overview", "activity", "settings"] },
    },
    { name: "value", type: "V", description: "Controlled tab; pass onChange with it." },
    {
      name: "onChange",
      type: "(value: V) => void",
      description: "Called when the selected tab changes.",
    },
  ],
  accessibility: [
    "Tab reaches only the selected tab; arrow keys move between tabs and wrap; Home and End jump.",
    "Arrow keys follow the text direction, so in right-to-left text the right arrow moves backward.",
    "Each panel is labelled by its tab and focusable, so the next Tab lands in the content.",
  ],
  density: true,
});

const disclosure = define<DisclosureProps>({
  id: "disclosure",
  name: "Disclosure",
  importPath: `${KIT}/Disclosure/Disclosure`,
  group: "Data",
  summary:
    "Show-and-hide on native details and summary; give several the same group for an accordion.",
  childrenProp: "children",
  props: [
    {
      name: "summary",
      type: "ReactNode",
      required: true,
      description: "The always-visible toggle.",
      control: { kind: "text", maxLength: 80 },
      initial: "How the snapshot is refreshed",
    },
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The content.",
      control: { kind: "text", maxLength: 240 },
      initial: "A local script reads public repositories and writes a dated file.",
    },
    {
      name: "defaultOpen",
      type: "boolean",
      defaultValue: false,
      description: "Start open.",
      control: { kind: "boolean" },
    },
    {
      name: "group",
      type: "string",
      description: "Shared name for an exclusive accordion.",
      control: { kind: "text", maxLength: 40 },
    },
  ],
  accessibility: [
    "Keyboard, expanded state and find-in-page come from the browser, before hydration and without JavaScript.",
    "The plus turns into a cross; the state is also exposed by the native control.",
  ],
});

const dialog = define<DialogProps>({
  id: "dialog",
  name: "Dialog",
  importPath: `${KIT}/Dialog/Dialog`,
  group: "Overlays",
  summary:
    "A modal window or a drawer on native dialog.showModal(): the page behind becomes inert and focus is trapped.",
  example: () => ({
    imports: [
      { from: "react", names: ["useState"] },
      { from: `${KIT}/Button/Button`, names: ["Button"] },
    ],
    setup: ["const [open, setOpen] = useState(false);"],
    before: ["<Button onClick={() => setOpen(true)}>Open</Button>"],
    fixed: { open: "open", onClose: "() => setOpen(false)" },
    children: ["<p>Archiving hides the project from the dashboard. You can restore it later.</p>"],
  }),
  props: [
    {
      name: "open",
      type: "boolean",
      required: true,
      description: "Shows it with showModal() when true.",
    },
    {
      name: "onClose",
      type: "() => void",
      required: true,
      description: "Called for every close: the button, Escape, the backdrop.",
    },
    {
      name: "title",
      type: "string",
      required: true,
      description: "Accessible name, shown in the bar.",
      control: { kind: "text", maxLength: 60 },
      initial: "Archive project",
    },
    {
      name: "variant",
      type: '"modal" | "drawer"',
      defaultValue: "modal",
      description: "modal: centred. drawer: full height against the inline end.",
      control: { kind: "select", options: ["modal", "drawer"] },
    },
    {
      name: "size",
      type: '"md" | "wide"',
      defaultValue: "md",
      description: "Modal width: md up to 720px, wide up to 1600px.",
      control: { kind: "select", options: ["md", "wide"] },
    },
    {
      name: "closeLabel",
      type: "string",
      defaultValue: "Close",
      description: "Text of the close button.",
      control: { kind: "text", maxLength: 20 },
    },
    {
      name: "returnFocusRef",
      type: "RefObject<HTMLElement>",
      description: "Where focus goes after closing; defaults to the element that opened it.",
    },
  ],
  accessibility: [
    "showModal() makes everything behind the dialog inert, so Tab cycles inside it and screen readers can't wander out.",
    "Escape, the close button and a backdrop click all close it; focus returns to the opener.",
    "Scrolling the page is locked without a layout shift; enter and exit motion stops under reduced motion.",
  ],
});

const tooltip = define<TooltipProps>({
  id: "tooltip",
  name: "Tooltip",
  importPath: `${KIT}/Tooltip/Tooltip`,
  group: "Overlays",
  summary:
    "Supplementary text on hover and focus. Never the only place essential information lives.",
  example: () => ({
    imports: [{ from: `${KIT}/Button/Button`, names: ["Button"] }],
    children: ["<Button>Copy</Button>"],
  }),
  props: [
    {
      name: "content",
      type: "string",
      required: true,
      description: "The text.",
      control: { kind: "text", maxLength: 120 },
      initial: "Copies the snippet to the clipboard",
    },
    {
      name: "children",
      type: "ReactElement",
      required: true,
      description: "One focusable element.",
    },
    {
      name: "placement",
      type: '"top" | "bottom"',
      defaultValue: "top",
      description: "Side of the trigger.",
      control: { kind: "select", options: ["top", "bottom"] },
    },
    {
      name: "delay",
      type: "number",
      defaultValue: 300,
      description: "Hover delay in ms; focus shows it at once.",
      control: { kind: "number", min: 0, max: 1000, step: 50 },
    },
  ],
  accessibility: [
    "Shows on keyboard focus as well as hover; Escape hides it without moving focus.",
    "The pointer can move onto the text, and it stays until pointer or focus leaves (WCAG 1.4.13).",
    "The text is always in the DOM and linked as the trigger's description, so screen readers get it without the tooltip showing.",
  ],
});

const popover = define<PopoverProps>({
  id: "popover",
  name: "Popover",
  importPath: `${KIT}/Popover/Popover`,
  group: "Overlays",
  summary:
    "Non-modal content on the native popover attribute: it opens without script and light-dismisses.",
  childrenProp: "children",
  props: [
    {
      name: "trigger",
      type: "string",
      required: true,
      description: "Text of the button that opens it.",
      control: { kind: "text", maxLength: 40 },
      initial: "Token details",
    },
    {
      name: "title",
      type: "string",
      required: true,
      description: "Heading and accessible name.",
      control: { kind: "text", maxLength: 60 },
      initial: "--color-line",
    },
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The content.",
      control: { kind: "text", maxLength: 240 },
      initial: "Text on the ground. #ecece6 in dark, #141413 in light.",
    },
    {
      name: "variant",
      type: '"outline" | "solid" | "quiet"',
      defaultValue: "outline",
      description: "Trigger style, as Button.",
      control: { kind: "select", options: ["outline", "solid", "quiet"] },
    },
    {
      name: "size",
      type: '"sm" | "md"',
      defaultValue: "md",
      description: "Trigger density.",
      control: { kind: "select", options: ["sm", "md"] },
    },
  ],
  accessibility: [
    "The button toggles it through popovertarget; Escape and a click outside close it and focus returns to the button.",
    "It comes next in the tab order after its button, so keyboard users reach its content.",
    "It is placed with CSS anchor positioning where supported, and centred by the browser elsewhere.",
  ],
  density: true,
});

const badge = define<BadgeProps>({
  id: "badge",
  name: "Badge",
  importPath: `${KIT}/Badge/Badge`,
  group: "Labels",
  summary: "A short, non-interactive label. Use Button for anything that acts.",
  childrenProp: "children",
  props: [
    {
      name: "children",
      type: "ReactNode",
      required: true,
      description: "The label.",
      control: { kind: "text", maxLength: 40 },
      initial: "TypeScript",
    },
    {
      name: "variant",
      type: '"outline" | "solid" | "chip"',
      defaultValue: "outline",
      description: "outline: mono in a hairline box. solid: inverted. chip: sentence-case pill.",
      control: { kind: "select", options: ["outline", "solid", "chip"] },
    },
  ],
  accessibility: [
    "A plain span: no role, no focus. If the badge carries meaning a sighted reader gets from its shape, add it as text.",
  ],
});

const evidenceBadge = define<EvidenceBadgeProps>({
  id: "evidence-badge",
  name: "EvidenceBadge",
  importPath: `${KIT}/Badge/Badge`,
  group: "Labels",
  summary: "How a figure was produced. Every number on the site carries one.",
  props: [
    {
      name: "kind",
      type: '"measured" | "reported" | "simulated" | "illustrative"',
      required: true,
      description: "The kind of evidence.",
      control: { kind: "select", options: EVIDENCE_KINDS },
      initial: "simulated",
    },
    {
      name: "source",
      type: "string",
      description: "Where it comes from, read after the meaning.",
      control: { kind: "text", maxLength: 120 },
      initial: "Synthetic data in the playground",
    },
  ],
  accessibility: [
    "The kind is spelled out and has its own mark shape, so it never depends on colour.",
    "Screen readers also hear the full meaning and the source.",
  ],
});

const toast = define<ToastRegionProps>({
  id: "toast",
  name: "ToastRegion",
  importPath: `${KIT}/Toast/Toast`,
  group: "Feedback",
  summary:
    "Brief confirmations in a polite live region that is always in the page. useToasts keeps the list.",
  inputs: [
    {
      name: "message",
      label: "Message",
      control: { kind: "text", maxLength: 120 },
      initial: "Settings saved",
    },
    {
      name: "tone",
      label: "Tone",
      control: { kind: "select", options: ["info", "success", "error"] },
      initial: "success",
    },
    { name: "withAction", label: "Undo action", control: { kind: "boolean" }, initial: false },
  ],
  example: (values) => ({
    imports: [
      { from: `${KIT}/Button/Button`, names: ["Button"] },
      { from: `${KIT}/Toast/Toast`, names: ["useToasts"] },
    ],
    setup: [
      "const { toasts, push, dismiss } = useToasts();",
      [
        "const notify = () =>",
        "  push({",
        `    message: ${literal(String(values.message ?? ""))},`,
        `    tone: ${literal(values.tone ?? "info")},`,
        ...(values.withAction ? ['    action: { label: "Undo", onAction: () => {} },'] : []),
        "  });",
      ].join("\n"),
    ],
    before: ["<Button onClick={notify}>Show toast</Button>"],
    fixed: { toasts: "toasts", onDismiss: "dismiss" },
  }),
  props: [
    { name: "toasts", type: "ToastMessage[]", required: true, description: "From useToasts()." },
    {
      name: "onDismiss",
      type: "(id: string) => void",
      required: true,
      description: "From useToasts().",
    },
    {
      name: "placement",
      type: '"fixed" | "inline"',
      defaultValue: "fixed",
      description: "fixed: the window corner. inline: in the flow.",
      control: { kind: "select", options: ["fixed", "inline"] },
      initial: "inline",
    },
    {
      name: "label",
      type: "string",
      defaultValue: "Notifications",
      description: "Name of the region; unique per page.",
      control: { kind: "text", maxLength: 40 },
      initial: "Workbench notifications",
    },
  ],
  accessibility: [
    "The region exists before any toast, so each new one is announced once, politely, without moving focus.",
    "Timers pause while a toast is hovered or focused (WCAG 2.2.1); a toast with an action stays until it is used or dismissed.",
    "Don't put the only route to an action in a toast.",
  ],
});

const progress = define<ProgressProps>({
  id: "progress",
  name: "Progress",
  importPath: `${KIT}/Progress/Progress`,
  group: "Feedback",
  summary: "A native progress bar with a visible label. Without a value it is indeterminate.",
  props: [
    {
      name: "label",
      type: "string",
      required: true,
      description: "What is progressing.",
      control: { kind: "text", maxLength: 60 },
      initial: "Uploading screenshots",
    },
    {
      name: "value",
      type: "number",
      description: "Leave out for work of unknown length.",
      control: { kind: "number", min: 0, max: 100, step: 5 },
      initial: 40,
    },
    {
      name: "max",
      type: "number",
      defaultValue: 100,
      description: "The value at completion.",
      control: { kind: "number", min: 1, max: 1000, step: 1 },
    },
    {
      name: "showValue",
      type: "boolean",
      defaultValue: true,
      description: "Shows the percentage.",
      control: { kind: "boolean" },
    },
  ],
  accessibility: [
    "Screen readers read the label and the value as a percentage from the native element.",
    "The indeterminate sweep stops under reduced motion and becomes a still, dimmed bar.",
  ],
});

const skeleton = define<SkeletonProps>({
  id: "skeleton",
  name: "Skeleton",
  importPath: `${KIT}/Skeleton/Skeleton`,
  group: "Feedback",
  summary: "Placeholder shapes while content loads. Mark the region it replaces aria-busy.",
  props: [
    {
      name: "shape",
      type: '"text" | "block"',
      defaultValue: "text",
      description: "Lines of text, or a 16:9 block.",
      control: { kind: "select", options: ["text", "block"] },
    },
    {
      name: "lines",
      type: "number",
      defaultValue: 3,
      description: "Number of text lines.",
      control: { kind: "number", min: 1, max: 8, step: 1 },
    },
    {
      name: "label",
      type: "string",
      defaultValue: "Loading",
      description: "Read once instead of the shapes.",
      control: { kind: "text", maxLength: 60 },
    },
  ],
  accessibility: [
    "The shapes are aria-hidden; one visually hidden line says what is loading.",
    "The shimmer stops under reduced motion.",
  ],
});

const emptyState = define<EmptyStateProps>({
  id: "empty-state",
  name: "EmptyState",
  importPath: `${KIT}/StatePanel/StatePanel`,
  group: "Feedback",
  summary: "No results or no data yet: say why and offer the next step.",
  example: () => ({
    imports: [{ from: `${KIT}/Button/Button`, names: ["Button"] }],
    fixed: { action: '<Button size="sm">Clear filters</Button>' },
  }),
  props: [
    {
      name: "title",
      type: "string",
      required: true,
      description: "What is empty.",
      control: { kind: "text", maxLength: 80 },
      initial: "No services match",
    },
    {
      name: "description",
      type: "string",
      description: "Why, and what would change it.",
      control: { kind: "text", maxLength: 200 },
      initial: "Nothing is owned by Payments and built this week.",
    },
    { name: "action", type: "ReactNode", description: "A Button or LinkButton." },
    {
      name: "headingLevel",
      type: "2 | 3 | 4",
      defaultValue: 3,
      description: "Fits the surrounding outline.",
      control: { kind: "number", min: 2, max: 4, step: 1 },
    },
  ],
  accessibility: ["A real heading at the level you choose, so it appears in the page outline."],
});

const errorState = define<ErrorStateProps>({
  id: "error-state",
  name: "ErrorState",
  importPath: `${KIT}/StatePanel/StatePanel`,
  group: "Feedback",
  summary: "Something failed: say what, whether anything was lost, and offer a retry.",
  example: () => ({
    imports: [{ from: `${KIT}/Button/Button`, names: ["Button"] }],
    fixed: { action: '<Button size="sm">Try again</Button>' },
  }),
  props: [
    {
      name: "title",
      type: "string",
      required: true,
      description: "What failed.",
      control: { kind: "text", maxLength: 80 },
      initial: "The build list could not load",
    },
    {
      name: "description",
      type: "string",
      description: "Whether anything was lost.",
      control: { kind: "text", maxLength: 200 },
      initial: "Nothing was changed. The last list is still cached.",
    },
    { name: "action", type: "ReactNode", description: "Usually a retry." },
    {
      name: "announce",
      type: "boolean",
      defaultValue: false,
      description: 'role="alert", for errors that replace content after an action.',
      control: { kind: "boolean" },
    },
    {
      name: "headingLevel",
      type: "2 | 3 | 4",
      defaultValue: 3,
      description: "Fits the surrounding outline.",
      control: { kind: "number", min: 2, max: 4, step: 1 },
    },
  ],
  accessibility: [
    'Opt in to role="alert" only when the error appears after an action; on page load it would interrupt.',
    "The solid border and the word Error mark it; colour is never the only signal.",
  ],
});

const dataTable = define<DataTableProps<ExampleService>>({
  id: "data-table",
  name: "DataTable",
  importPath: `${KIT}/DataTable/DataTable`,
  group: "Data",
  summary:
    "A real table with a caption and optional sorting, scrolling in its own region when wide.",
  example: () => ({
    setup: [
      `const rows = ${formatLiteral(EXAMPLE_SERVICES)};`,
      constant("columns", EXAMPLE_SERVICE_COLUMNS),
    ],
    fixed: { columns: "columns", rows: "rows", rowKey: '"name"' },
  }),
  props: [
    {
      name: "caption",
      type: "string",
      required: true,
      description: "Names the table.",
      control: { kind: "text", maxLength: 60 },
      initial: "Services",
    },
    {
      name: "columns",
      type: "DataTableColumn<Row>[]",
      required: true,
      description: "key, header, align, sortable, cell.",
    },
    { name: "rows", type: "Row[]", required: true, description: "The data." },
    {
      name: "rowKey",
      type: "keyof Row",
      required: true,
      description: "The field that identifies a row.",
    },
    {
      name: "hideCaption",
      type: "boolean",
      defaultValue: false,
      description: "Screen readers only.",
      control: { kind: "boolean" },
    },
    {
      name: "size",
      type: '"sm" | "md"',
      defaultValue: "md",
      description: "Density of the cells.",
      control: { kind: "select", options: ["sm", "md"] },
    },
    {
      name: "defaultSort",
      type: "{ key; direction } | null",
      description: "Starting order when uncontrolled.",
    },
    {
      name: "sort",
      type: "{ key; direction } | null",
      description: "Controlled order; pass onSortChange with it.",
    },
    {
      name: "onSortChange",
      type: "(sort) => void",
      description: "Called when a header is activated.",
    },
    {
      name: "empty",
      type: "ReactNode",
      description: "Shown when there are no rows, such as an EmptyState.",
    },
  ],
  accessibility: [
    "Sortable headers are buttons inside the th; the sorted column carries aria-sort and the caption says how the rows are ordered.",
    "The sort mark is drawn, not a font glyph, and both arrows stay visible so the column reads as sortable.",
    "A wide table scrolls inside a focusable, labelled region instead of widening the page.",
  ],
  density: true,
});

const pagination = define<PaginationProps>({
  id: "pagination",
  name: "Pagination",
  importPath: `${KIT}/Pagination/Pagination`,
  group: "Data",
  summary: "Page navigation as buttons, or as links that work without JavaScript.",
  example: () => ({
    imports: [{ from: "react", names: ["useState"] }],
    setup: ["const [page, setPage] = useState(1);"],
    fixed: { page: "page", onPageChange: "setPage" },
  }),
  props: [
    { name: "page", type: "number", required: true, description: "The current page, from 1." },
    {
      name: "pageCount",
      type: "number",
      required: true,
      description: "How many pages.",
      control: { kind: "number", min: 2, max: 40, step: 1 },
      initial: 12,
    },
    {
      name: "siblings",
      type: "number",
      defaultValue: 1,
      description: "Pages shown each side of the current one.",
      control: { kind: "number", min: 0, max: 3, step: 1 },
    },
    {
      name: "label",
      type: "string",
      defaultValue: "Pagination",
      description: "Names the nav landmark; unique per page.",
      control: { kind: "text", maxLength: 40 },
      initial: "Services pages",
    },
    { name: "onPageChange", type: "(page: number) => void", description: "Renders buttons." },
    {
      name: "hrefForPage",
      type: "(page: number) => string",
      description: "Renders links instead.",
    },
  ],
  accessibility: [
    'A labelled nav landmark; the current page has aria-current="page" and each number is named “Page n”.',
    "Previous and Next stay in place on the first and last page, announced as unavailable, so the layout doesn't jump.",
    "The arrows turn round in right-to-left text.",
  ],
});

/** Every documented component, in catalog order. */
export const COMPONENT_DOCS: readonly AnyComponentDoc[] = [
  button,
  textField,
  select,
  checkbox,
  radioGroup,
  switchDoc,
  slider,
  segmented,
  tabs,
  disclosure,
  dialog,
  tooltip,
  popover,
  badge,
  evidenceBadge,
  toast,
  progress,
  skeleton,
  emptyState,
  errorState,
  dataTable,
  pagination,
];

export const componentDoc = (id: string): AnyComponentDoc | undefined =>
  COMPONENT_DOCS.find((doc) => doc.id === id);
