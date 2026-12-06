import type { LabExperimentCopy } from "data/designSystem/accessibilityLab";

export const COMPOSITIONS_SECTION = {
  id: "compositions",
  title: "Compositions",
  lede: [
    "Screens assembled only from the kit, to show the parts work together: shared spacing, one focus model, states that announce themselves. The data is made up and nothing is sent anywhere.",
  ],
};

export const COMPOSITION_EXPERIMENTS = [
  {
    id: "composition-settings",
    title: "Account settings form",
    evidence: "illustrative",
    evidenceSource: "simulated save",
    summary:
      "Validation on submit, a saving state on the button, then a success or failure message. Turn on “Fail the next save” to see the error path.",
    notes: [
      "The button keeps its place and its label while saving; aria-busy and a hidden “(Working)” say what is happening.",
      "A failed save keeps everything that was typed and says what to do next.",
      "Success is a polite toast; failure is a message next to the form, because it needs action.",
    ],
  },
  {
    id: "composition-search",
    title: "Search and filtering",
    evidence: "illustrative",
    summary:
      "Filter a list of services by text and owner. The result count is announced politely, and an empty result says why and offers a way back.",
    notes: [
      "Filtering happens as you type, so there is no submit button and the count is the feedback.",
      "The count is announced after typing settles, not on every keystroke.",
      "The empty state's button clears the filters and returns focus to the search field.",
    ],
  },
  {
    id: "composition-table",
    title: "Data table with pagination",
    evidence: "illustrative",
    summary: "Sort any column and page through the results. Sorting returns to the first page.",
    notes: [
      "Sorting is stable and applies before pagination, so a page always shows a slice of the sorted list.",
      "The caption says how the rows are ordered, which a screen reader reads with the table.",
      "Page buttons are a labelled nav after the table, in reading order.",
    ],
  },
  {
    id: "composition-confirm",
    title: "Confirmation dialog",
    evidence: "illustrative",
    summary:
      "Delete a project, confirm in the dialog, then undo from the toast. Cancel and Escape leave everything as it was.",
    notes: [
      "The dialog names the project and the consequence, and the destructive button repeats the verb: “Delete project”, not “OK”.",
      "Focus starts on Cancel, the safe choice, and returns to the trigger, or to the list heading once the project is gone.",
      "Undo in the toast restores the project, which makes the confirmation a speed bump rather than the only safety net.",
    ],
  },
  {
    id: "composition-notifications",
    title: "Notification center",
    evidence: "illustrative",
    summary:
      "Send notifications of each tone. They stack in a polite region, pause while hovered or focused, and can be dismissed one by one or all at once.",
    notes: [
      "One region holds every toast, so announcements don't overlap.",
      "Tone is in the text as well as the styling, so it doesn't rest on colour.",
      "Toasts with an action stay until dismissed; a timer must never take away something you need to press.",
    ],
  },
  {
    id: "composition-dashboard",
    title: "Responsive dashboard",
    evidence: "illustrative",
    evidenceSource: "made-up figures",
    summary:
      "Stat tiles, progress and a table that reflow with the width of the box, not the window. Toggle the loading state to see the skeletons.",
    notes: [
      "The tiles use a container query, so the same dashboard fits a side panel and a full page.",
      "Loading keeps the layout: skeletons have the shape of what they replace and one spoken label.",
      "Every figure is labelled as made up; a dashboard in a portfolio shouldn't imply real numbers.",
    ],
  },
] as const satisfies readonly LabExperimentCopy[];

export type CompositionExampleId = (typeof COMPOSITION_EXPERIMENTS)[number]["id"];

export const SETTINGS_COPY = {
  name: "Display name",
  email: "Email",
  timeZone: "Time zone",
  digest: "Email digest",
  mentions: "Notify me when I'm mentioned",
  fail: "Fail the next save",
  save: "Save changes",
  saving: "Saving",
  saved: "Settings saved.",
  failedTitle: "Your changes were not saved",
  failedBody: "The server didn't answer. Everything you typed is still here; try again.",
  retry: "Try again",
  nameError: "Enter a display name.",
  emailError: "Enter an email address like name@example.com.",
  initialName: "Sam Rivera",
  initialEmail: "sam@example.com",
  regionLabel: "Settings notifications",
};

export const SEARCH_COPY = {
  search: "Search services",
  owner: "Owner",
  allOwners: "All owners",
  count: (shown: number, total: number) => `${shown} of ${total} services`,
  emptyTitle: "No services match",
  emptyBody: (query: string) =>
    query ? `Nothing matches “${query}” with these filters.` : "Nothing matches these filters.",
  clear: "Clear filters",
  resultsLabel: "Services",
};

export const TABLE_COPY = {
  caption: "Deploys",
  paginationLabel: "Deploy pages",
  pageSize: 6,
  columns: {
    service: "Service",
    environment: "Environment",
    duration: "Duration (s)",
    status: "Status",
  },
};

export const CONFIRM_COPY = {
  heading: "Projects",
  delete: (name: string) => `Delete ${name}`,
  title: "Delete project?",
  body: (name: string) =>
    `${name} and its deploy history will be removed. You can undo this for a few seconds.`,
  confirm: "Delete project",
  cancel: "Cancel",
  deleted: (name: string) => `${name} deleted.`,
  undo: "Undo",
  restored: (name: string) => `${name} restored.`,
  empty: "No projects left.",
  reset: "Restore all projects",
  projects: ["web-app", "billing-api", "docs-site"],
  regionLabel: "Project notifications",
};

export const NOTIFICATION_COPY = {
  send: { info: "Send info", success: "Send success", error: "Send error" },
  messages: {
    info: "A new version of the docs is building.",
    success: "Deploy finished on web-app.",
    error: "billing-api failed its health check.",
  },
  withAction: "Add an action",
  clear: "Dismiss all",
  regionLabel: "Notification center",
  action: "View",
};

export const DASHBOARD_COPY = {
  loading: "Show loading state",
  loadingLabel: "Loading dashboard",
  tiles: [
    { label: "Deploys this week", value: "42" },
    { label: "Median build", value: "3m 10s" },
    { label: "Open incidents", value: "1" },
    { label: "Checks passing", value: "97%" },
  ],
  progressHeading: "Migration progress",
  progress: [
    { label: "Components moved to the kit", value: 18, max: 22 },
    { label: "Pages on the new layout", value: 9, max: 14 },
  ],
  tableCaption: "Recent deploys",
};
