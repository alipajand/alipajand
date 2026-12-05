import type { EvidenceKind } from "data/evidence";

export const ACCESSIBILITY_SECTION = {
  id: "accessibility",
  title: "Accessibility lab",
  lede: [
    "Working examples of the patterns the kit relies on, each with the reasoning behind it. Use a keyboard, and a screen reader if you have one; that is the test that matters.",
  ],
};

export const ACCESSIBILITY_DISCLAIMER_TITLE = "What the automated checks prove";
export const ACCESSIBILITY_DISCLAIMER = [
  "Every page on this site, this one included, runs through axe in Playwright in both themes, and a keyboard walk checks that focus is visible and lands where it should. Those checks catch a subset of problems: missing names, broken ARIA, contrast on the rendered colours.",
  "They do not prove WCAG conformance. They can't tell whether a name makes sense, whether focus order matches the reading order, or whether an announcement is useful. That takes manual testing with a keyboard and screen readers, which is not claimed here as an audit.",
];

export interface LabExperimentCopy {
  id: string;
  title: string;
  evidence: EvidenceKind;
  evidenceSource?: string;
  summary: string;
  notes: readonly string[];
}

export const ACCESSIBILITY_EXPERIMENTS = [
  {
    id: "a11y-keyboard",
    title: "Keyboard navigation",
    evidence: "illustrative",
    summary:
      "Tab through the controls. The log shows each stop in order: a radio group is one stop, and arrow keys move inside it.",
    notes: [
      "Native controls bring their keyboard model with them, so the kit adds no key handling to buttons, links, checkboxes or radios.",
      "Tab order follows the DOM. Nothing here uses a positive tabindex.",
      "Composite widgets such as tabs use a roving tabindex, so the group is one stop and arrows move inside it.",
    ],
  },
  {
    id: "a11y-focus-restore",
    title: "Focus restoration",
    evidence: "illustrative",
    summary:
      "Remove an item. Focus moves to the next item's button, or to the list heading when the list is empty, instead of falling back to the top of the page.",
    notes: [
      "When the focused element disappears, browsers move focus to the body. A keyboard user then has to start again from the top.",
      "The next item, then the previous one, then the heading: always somewhere near what was removed.",
      "The removal is also announced, because a moved focus alone doesn't say what happened.",
    ],
  },
  {
    id: "a11y-dialog",
    title: "Dialog focus management",
    evidence: "illustrative",
    summary:
      "Open the dialog, Tab around it, then close it with Escape, the close button or the backdrop. Focus stays inside while it is open and returns to the opener.",
    notes: [
      "dialog.showModal() makes the rest of the page inert, which traps focus and hides the page from screen readers without a focus-trap script.",
      "Focus starts on the field rather than the close button, and the opener gets it back on every way of closing.",
      "The status line below is written from focus events, so it reports what the browser actually did.",
    ],
  },
  {
    id: "a11y-names",
    title: "Accessible names",
    evidence: "illustrative",
    summary:
      "What a screen reader announces for each control, and where the name comes from. The controls are real; the names column states what they compute to.",
    notes: [
      "A visible label is the best name: everyone sees what voice control users have to say.",
      "When the visible text is short, such as an icon button or a repeated “Edit”, extra words go in visually hidden text inside the control, so the visible words stay at the start of the name.",
      "aria-label replaces the content entirely; it is the last resort here.",
    ],
  },
  {
    id: "a11y-validation",
    title: "Validation errors",
    evidence: "illustrative",
    summary:
      "Submit the empty form. An error summary takes focus and links to each field; each field is marked invalid and has its message attached.",
    notes: [
      "Errors are checked on submit, not on every keystroke, so nobody is told off for a field they haven't finished.",
      "The summary is a heading-led list of links. Focusing it reads the count, and each link moves focus to its field.",
      "Each field gets aria-invalid and its message through aria-describedby, after the hint, so the message is read with the field.",
    ],
  },
  {
    id: "a11y-live",
    title: "Live regions",
    evidence: "illustrative",
    summary:
      "Each button changes something away from your focus. The log shows the exact text sent to the polite live region.",
    notes: [
      "The region is in the page before anything changes; screen readers ignore regions inserted with their content.",
      "Polite messages wait for the screen reader to finish. Nothing here uses assertive, which interrupts.",
      "Repeating a message clears the region first, so the same “Saved” is announced twice.",
    ],
  },
  {
    id: "a11y-contrast",
    title: "Contrast checker",
    evidence: "measured",
    evidenceSource: "WCAG 2 formula on the token values",
    summary:
      "Pick any two colour tokens and a theme. The ratio is computed from the token values and compared with the WCAG 2 minimums.",
    notes: [
      "4.5:1 for body text, 3:1 for large text and for the parts of a control you need to see to use it.",
      "The palette has no accent colour, so state never depends on hue: selected things invert instead.",
      "A pairing can pass and still be hard to read at small sizes or thin weights; the ratio is the floor.",
    ],
  },
  {
    id: "a11y-motion",
    title: "Reduced motion",
    evidence: "illustrative",
    summary:
      "The site reads prefers-reduced-motion. This example shows what it reads on your device and moves a marker the way the components do.",
    notes: [
      "With reduced motion requested, the global stylesheet turns off every CSS animation and transition. Scripted motion asks for a duration and gets zero.",
      "Reduced motion means less movement, not no feedback: state still changes, it just doesn't travel.",
    ],
  },
  {
    id: "a11y-wrapping",
    title: "Long text wrapping",
    evidence: "illustrative",
    summary:
      "Narrow the box. Long words and long labels wrap inside their fields instead of overflowing or being cut off.",
    notes: [
      "Field labels, hints and errors and checkbox and switch labels use overflow-wrap: anywhere, so an unbroken word or URL can't push the layout sideways.",
      "The controls grow in height with their text instead of clipping it.",
      "Buttons and badges are not in this example: they size to their text, so a single very long word widens them. Their labels are kept short instead.",
    ],
  },
  {
    id: "a11y-rtl",
    title: "Right-to-left",
    evidence: "illustrative",
    summary:
      "Switch the direction. Layout, arrows and arrow-key behaviour follow it; the text is the same so the mirroring is easy to compare.",
    notes: [
      "The kit uses logical properties (inline-start, inline-end), so dir=rtl mirrors layout without a second stylesheet.",
      "Direction-bearing icons such as the pagination arrows turn round; symmetric ones don't.",
      "Arrow keys follow the reading direction in tabs and radio groups, because the browser and the kit read the computed direction.",
    ],
  },
] as const satisfies readonly LabExperimentCopy[];

export type AccessibilityExampleId = (typeof ACCESSIBILITY_EXPERIMENTS)[number]["id"];

export const KEYBOARD_COPY = {
  link: "A link",
  button: "A button",
  legend: "A radio group",
  options: [
    { value: "one", label: "First" },
    { value: "two", label: "Second" },
    { value: "three", label: "Third" },
  ],
  switchLabel: "A switch",
  logHeading: "Focus log",
  logEmpty: "Nothing focused yet. Press Tab.",
  clear: "Clear log",
};

export const FOCUS_RESTORE_COPY = {
  heading: "Saved filters",
  items: ["Open incidents", "Failing builds", "Waiting for review", "Stale branches"],
  remove: "Remove",
  removed: (name: string) => `${name} removed.`,
  empty: "No saved filters.",
  reset: "Restore the list",
};

export const DIALOG_COPY = {
  open: "Rename project",
  title: "Rename project",
  field: "Project name",
  initial: "billing-api",
  save: "Save",
  cancel: "Cancel",
  statusIdle: "Dialog closed. Focus is wherever you left it.",
  statusOpen: (name: string) => `Dialog open. Focus is on: ${name}.`,
  statusReturned: (name: string) => `Dialog closed. Focus returned to: ${name}.`,
};

export const NAMES_COPY = {
  caption: "Accessible names",
  headers: { control: "Control", name: "Announced name", source: "Source" },
  rows: [
    {
      kind: "label",
      name: "Email, edit text",
      source: "The visible label, linked with for and id.",
    },
    {
      kind: "icon",
      name: "Copy, button",
      source: "Visually hidden text inside the button; the icon is hidden.",
    },
    {
      kind: "context",
      name: "Edit billing-api, button",
      source: "Visible “Edit” plus hidden context, so a list of these is distinguishable.",
    },
    {
      kind: "group",
      name: "Email digest, group",
      source: "The fieldset's legend names the group of radios.",
    },
  ],
  emailLabel: "Email",
  copyHidden: "Copy",
  edit: "Edit",
  editContext: " billing-api",
  legend: "Email digest",
  options: [
    { value: "daily", label: "Daily" },
    { value: "weekly", label: "Weekly" },
  ],
};

export const VALIDATION_COPY = {
  name: "Full name",
  email: "Email",
  emailHint: "We only use it to reply.",
  terms: "I agree to be contacted about this request",
  submit: "Send",
  reset: "Start again",
  summaryTitle: (count: number) => `${count} ${count === 1 ? "problem" : "problems"} to fix`,
  nameError: "Enter your full name.",
  emailMissing: "Enter an email address.",
  emailInvalid: "Enter an email address like name@example.com.",
  termsError: "Tick the box to agree to be contacted.",
  success: "Sent. Nothing left the page; this form is an example.",
};

export const LIVE_COPY = {
  actions: [
    { label: "Save draft", message: "Draft saved." },
    { label: "Add to queue", message: "Added to the queue. 3 items waiting." },
    { label: "Run checks", message: "Checks finished: 12 passed, 0 failed." },
  ],
  logHeading: "Sent to the live region",
  logEmpty: "Nothing announced yet.",
  clear: "Clear log",
};

export const CONTRAST_LAB_COPY = {
  foreground: "Foreground",
  background: "Background",
  theme: "Theme",
  themes: [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ] as const,
  sample: "The quick check before a release",
  ratio: "Contrast ratio",
  thresholds: [
    { label: "Body text", minimum: 4.5 },
    { label: "Large text", minimum: 3 },
    { label: "Controls and graphics", minimum: 3 },
  ],
  pass: "Meets",
  fail: "Below",
};

export const MOTION_LAB_COPY = {
  query: "prefers-reduced-motion on this device",
  reduce: "reduce",
  noPreference: "no-preference",
  move: "Move the marker",
  explanation: (reduce: boolean) =>
    reduce
      ? "Reduced motion is on: the marker jumps to its new place."
      : "No preference: the marker slides with the component duration and the standard curve.",
};

export const WRAPPING_COPY = {
  width: "Box width",
  label: "Notifications for Donaudampfschifffahrtsgesellschaftskapitänsmütze updates",
  hint: "Sent to incident-response-and-reliability-engineering@example.com when anything changes.",
  checkbox: "Include Donaudampfschifffahrtsgesellschaft maintenance windows",
  url: "https://example.com/a/very/long/path/that/never/breaks/on/its/own/without/help",
};

export const RTL_COPY = {
  direction: "Direction",
  directions: [
    { value: "ltr", label: "Left to right" },
    { value: "rtl", label: "Right to left" },
  ] as const,
  field: "Search services",
  switchLabel: "Only mine",
  tabsLabel: "Service views",
  paginationLabel: "Right-to-left example pages",
};
