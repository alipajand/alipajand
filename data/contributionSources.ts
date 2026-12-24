/** Shared by the refresh script and the site. Keep this module free of imports. */
export const OPEN_SOURCE_LOGIN = "alipajand";

/** Only these original repositories have public contribution anchors without an owner. */
export const LEGACY_ANCHOR_REPOSITORIES = [
  "vercel/next.js",
  "vercel/ai",
  "storybookjs/storybook",
  "career-ops-hq/career-ops",
  "gitbot-hq/Library",
  "VoltAgent/awesome-design-md",
] as const;

/** Display order and typed keys for hand-written project copy. Discovery is independent. */
export const CURATED_UPSTREAM_REPOSITORIES = [
  ...LEGACY_ANCHOR_REPOSITORIES,
  "tt-a1i/archify",
  "meshery/meshery",
  "amannn/next-intl",
  "supabase/supabase",
] as const;

/** The owner's own repositories: only their visibility and latest release are recorded. */
export const MAINTAINED_REPOSITORIES = [
  "alipajand/ci-kit",
  "alipajand/agent-readiness-action",
  "alipajand/agent-context-doctor",
  "alipajand/agent-pr-reviewer-lite",
  "alipajand/agent-readiness-kit",
] as const;

export type UpstreamRepository = (typeof CURATED_UPSTREAM_REPOSITORIES)[number];
export type MaintainedRepository = (typeof MAINTAINED_REPOSITORIES)[number];
