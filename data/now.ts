import { formatDate } from "utils/date";
import { weekOfCalendarDate } from "utils/week";

export const NOW_PAGE_TITLE = "Now";

export const NOW_META_DESCRIPTION =
  "Current work: what has shipped, pull requests in review and recently merged, writing, and the stack in use.";

export const NOW_LEDE =
  "What I’ve shipped and what’s in review. Pull request statuses are from the date shown here.";

export interface NowSection {
  id: string;
  title: string;
  items: string[];
  footer?: { href: string; label: string };
}

export const NOW_SECTIONS: NowSection[] = [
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
    id: "in-review",
    title: "In Review",
    items: [
      "Next.js #102902: call onCacheEntryV2 when Cache Components is disabled.",
      "Vercel AI SDK #25862: reproduce quadratic subagent streaming payload growth.",
      "Storybook #38048: keep a definePreview re-exported from a shared module.",
      "Supabase #55817: correct the root certificate path in the SSL enforcement guide.",
      "Meshery #26118: replace Makefile targets that don't exist in the agent instructions.",
    ],
    footer: { href: "/open-source#contributions", label: "Every pull request" },
  },
  {
    id: "merged",
    title: "Merged Recently",
    items: [
      "career-ops #8468, merged December 26, 2026: when code and data live in separate folders, the assistant, apply planner, CV ingest and explore workers can now reach the code folder.",
      "Archify #2165, merged December 25, 2026: a workflow diagram error now names the label blocking a route and suggests a new group position only when the whole diagram compiles with it.",
      "next-intl #2620, merged December 22, 2026: navigation types accept unions of more than 25 localized pathnames that share the same params.",
      "Archify #1825, merged December 18, 2026 and released in v3.4.0: an import of a built TypeScript workspace package can now resolve to its source file when only one source maps to the output, so the architecture graph keeps that dependency.",
      "career-ops #8672 and #8674, merged December 7 and 12, 2026: the archived job description beside a CV draft, and the HTTP method in bug reports.",
      "career-ops #8574: the updater now warns when the installed web app is behind the target release.",
      "career-ops #8465 and #8478, merged December 5, 2026: sourced CV claims no longer blocked by unrelated delegated work; commute time per posting, with a Pipeline filter.",
      "career-ops #8037, #8038 and #8041, merged November 30 and December 1, 2026: add a job by pasting its description, read PDF, DOCX, MD or TXT job descriptions, and Kimi Code CLI support.",
    ],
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

export const NOW_UPDATED = "2026-12-26";

export const NOW_YEAR = Number(NOW_UPDATED.slice(0, 4));

export const NOW_UPDATED_PREFIX = "Updated";

export const NOW_STACK_SECTION_ID = "current-stack";

export const NOW_INTRO_ARIA_LABEL = "About this page";

export const NOW_ADDRESS_LABEL = "[ alipajand.com/now ]";

export const nowStackCountLabel = (position: number, toolCount: number): string =>
  `[ ${String(position).padStart(2, "0")} ] · ${toolCount} tools`;

export const NOW_RULER_STEP = weekOfCalendarDate(NOW_UPDATED);

export const NOW_RULER_LABEL = `As of ${formatDate(NOW_UPDATED)}`;
