import { formatDate } from "utils/date";
import { weekOfCalendarDate } from "utils/week";

export const NOW_PAGE_TITLE = "Now";

export const NOW_META_DESCRIPTION =
  "Current work: what has shipped, pull requests in review and recently merged, writing, and the stack in use.";

export const NOW_LEDE =
  "What I’ve shipped, what’s in review and what has merged upstream recently.";

export interface NowSection {
  id: string;
  title: string;
  items: string[];
  footer?: { href: string; label: string };
}

/**
 * Pull requests worth naming here. utils/now.ts places each one under "In Review" or "Merged
 * Recently" from the GitHub snapshot, writes its merge date and release, and drops it once it is
 * closed without merging. Say what the change does; never type its status.
 */
export interface NowPull {
  /** As in data/contributionSources.ts, with the name shown in the text. */
  repository: string;
  project: string;
  /** More than one number only for pull requests that have all merged. */
  numbers: readonly number[];
  text: string;
}

export const NOW_PULLS: readonly NowPull[] = [
  {
    repository: "storybookjs/storybook",
    project: "Storybook",
    numbers: [38048],
    text: "a preview configuration re-exported from a shared module keeps its decorators, parameters and global settings in the Vite builder.",
  },
  {
    repository: "vercel/next.js",
    project: "Next.js",
    numbers: [102902],
    text: "call onCacheEntryV2 when Cache Components is disabled.",
  },
  {
    repository: "vercel/ai",
    project: "Vercel AI SDK",
    numbers: [25862],
    text: "reproduce quadratic subagent streaming payload growth.",
  },
  {
    repository: "supabase/supabase",
    project: "Supabase",
    numbers: [55817],
    text: "correct the root certificate path in the SSL enforcement guide.",
  },
  {
    repository: "meshery/meshery",
    project: "Meshery",
    numbers: [26118],
    text: "replace Makefile targets that don't exist in the agent instructions.",
  },
  {
    repository: "career-ops-hq/career-ops",
    project: "career-ops",
    numbers: [9038],
    text: "each rendered PDF is read back and checked for embedded fonts and selectable text before it replaces the previous one.",
  },
  {
    repository: "career-ops-hq/career-ops",
    project: "career-ops",
    numbers: [8468],
    text: "when code and data live in separate folders, the assistant, apply planner, CV ingest and explore workers can now reach the code folder.",
  },
  {
    repository: "tt-a1i/archify",
    project: "Archify",
    numbers: [2165],
    text: "a workflow diagram error now names the label blocking a route and suggests a new group position only when the whole diagram compiles with it.",
  },
  {
    repository: "amannn/next-intl",
    project: "next-intl",
    numbers: [2620],
    text: "navigation types accept unions of more than 25 localized pathnames that share the same params.",
  },
  {
    repository: "tt-a1i/archify",
    project: "Archify",
    numbers: [1825],
    text: "an import of a built TypeScript workspace package can now resolve to its source file when only one source maps to the output, so the architecture graph keeps that dependency.",
  },
  {
    repository: "career-ops-hq/career-ops",
    project: "career-ops",
    numbers: [8672, 8674],
    text: "the archived job description beside a CV draft, and the HTTP method in bug reports.",
  },
  {
    repository: "career-ops-hq/career-ops",
    project: "career-ops",
    numbers: [8574],
    text: "the updater now warns when the installed web app is behind the target release.",
  },
  {
    repository: "career-ops-hq/career-ops",
    project: "career-ops",
    numbers: [8465, 8478],
    text: "sourced CV claims no longer blocked by unrelated delegated work; commute time per posting, with a Pipeline filter.",
  },
  {
    repository: "career-ops-hq/career-ops",
    project: "career-ops",
    numbers: [8037, 8038, 8041],
    text: "add a job by pasting its description, read PDF, DOCX, MD or TXT job descriptions, and Kimi Code CLI support.",
  },
];

export const NOW_IN_REVIEW_ID = "in-review";
export const NOW_MERGED_ID = "merged";

/** The page's sections. utils/now.ts fills the two pull request lists. */
export const NOW_SECTION_COPY: NowSection[] = [
  {
    id: "shipped",
    title: "Shipped",
    items: [
      "ci-kit v2.2.0, released December 20, 2026: change-aware CI for GitHub Actions that plans jobs from what a pull request affects and runs everything when it can't decide.",
      "LedgerGuard is live at ledgerguard.io. Reviewers can check a proposed renewal date against the contract before it enters the ledger.",
    ],
    footer: { href: "/portfolio/ci-kit", label: "ci-kit case study" },
  },
  {
    id: NOW_IN_REVIEW_ID,
    title: "In Review",
    items: [],
    footer: { href: "/open-source#contributions", label: "Every pull request" },
  },
  {
    id: NOW_MERGED_ID,
    title: "Merged Recently",
    items: [],
    footer: { href: "/open-source#upstream", label: "Upstream projects" },
  },
  {
    id: "writing",
    title: "Writing",
    items: [
      "My frontend architecture article follows a filter from component state into the URL so people can share a view and return to it.",
      "In “Design systems that stick,” I write about the error states and usage examples that make a shared component worth adopting.",
    ],
    footer: { href: "/writing", label: "Writing archive" },
  },
  {
    id: "current-stack",
    title: "Current Stack",
    items: [
      "TypeScript · React · Next.js · Node (Fastify) · PostgreSQL · Prisma · Zod · OpenAPI · BullMQ · Supabase Auth · Stripe · Sentry · GitHub Actions",
    ],
  },
];

export const NOW_UPDATED = "2026-12-28";

export const NOW_YEAR = Number(NOW_UPDATED.slice(0, 4));

export const NOW_UPDATED_PREFIX = "Updated";

export const NOW_STACK_SECTION_ID = "current-stack";

export const NOW_INTRO_ARIA_LABEL = "About this page";

export const NOW_ADDRESS_LABEL = "[ alipajand.com/now ]";

export const nowStackCountLabel = (position: number, toolCount: number): string =>
  `[ ${String(position).padStart(2, "0")} ] · ${toolCount} tools`;

export const NOW_RULER_STEP = weekOfCalendarDate(NOW_UPDATED);

export const NOW_RULER_LABEL = `As of ${formatDate(NOW_UPDATED)}`;
