export const SKIP_TO_CONTENT_LABEL = "Skip to content";

export const BACK_TO_TOP_LABEL = "Back to top";

export const EXTERNAL_LINK_NEW_TAB_HINT = " (opens in new tab)";

export const NOW_PAGE_HEADER_OVERLINE = "Snapshot";

export const MOTION_PAUSE_LABEL = "Pause automatic motion";
export const MOTION_RESUME_LABEL = "Resume automatic motion";
export const MOTION_REDUCED_LABEL = "Automatic motion off";

export const PAGE_NEXT_LINKS_ARIA_LABEL = "More from the site";

export const PAGE_NEXT_LINKS = [
  { eyebrow: "[ Case studies ]", title: "Portfolio", href: "/portfolio" },
  { eyebrow: "[ Notes ]", title: "Writing", href: "/writing" },
  { eyebrow: "[ Contact ]", title: "Get in touch", href: "/#contact" },
] as const;

export const THEME_SWITCH_LEGEND = "Theme";
export const THEME_OPTION_LABELS = {
  light: "Light",
  dark: "Dark",
  system: "System",
} as const;

export const DIALOG_CLOSE_LABEL = "Close";
export const BUTTON_LOADING_LABEL = "Working";

export const FIELD_REQUIRED_MARKER = "(required)";
export const FIELD_OPTIONAL_MARKER = "(optional)";
export const TOAST_REGION_LABEL = "Notifications";
export const TOAST_DISMISS_LABEL = "Dismiss";
export const PAGINATION_LABEL = "Pagination";
export const PAGINATION_PREVIOUS_LABEL = "Previous";
export const PAGINATION_NEXT_LABEL = "Next";
export const paginationPageLabel = (page: number): string => `Page ${page}`;
export const SKELETON_LOADING_LABEL = "Loading";
export const tableSortedBy = (header: string, direction: "ascending" | "descending"): string =>
  ` (sorted by ${header.toLowerCase()}, ${direction})`;
export const EMPTY_STATE_KIND = "Nothing here";
export const ERROR_STATE_KIND = "Error";
