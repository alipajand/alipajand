/**
 * Which GitHub data /open-source may show. The refresh script (`pnpm data:open-source`) reads
 * only these repositories, checks that each one is public before it reads anything else, and
 * refuses to write a snapshot that names any other repository. An authenticated search also
 * returns private repositories, so nothing outside this allowlist ever reaches the site.
 *
 * Kept free of imports: Node runs the refresh script directly with type stripping.
 */
export const OPEN_SOURCE_LOGIN = "alipajand";

/** Repositories maintained by others where the owner's pull requests and issues are listed. */
export const UPSTREAM_REPOSITORIES = [
  "vercel/next.js",
  "vercel/ai",
  "storybookjs/storybook",
  "career-ops-hq/career-ops",
  "gitbot-hq/Library",
  "VoltAgent/awesome-design-md",
] as const;

/** The owner's own repositories: only their visibility and latest release are recorded. */
export const MAINTAINED_REPOSITORIES = [
  "alipajand/ci-kit",
  "alipajand/agent-readiness-action",
  "alipajand/agent-context-doctor",
  "alipajand/agent-pr-reviewer-lite",
  "alipajand/agent-readiness-kit",
] as const;

export type UpstreamRepository = (typeof UPSTREAM_REPOSITORIES)[number];
export type MaintainedRepository = (typeof MAINTAINED_REPOSITORIES)[number];
