import type { MaintainedRepository } from "data/contributionSources";
import type { PORTFOLIO_CASE_STUDY_ORDER } from "data/projects";
import { LOCATION, PERSON_SCHEMA_JOB_TITLE } from "data/site";

export type CaseStudySlug = (typeof PORTFOLIO_CASE_STUDY_ORDER)[number];

export const HOMEPAGE_HERO_NAME = "Ali Pajand";
export const HOMEPAGE_DISPLAY_WORDS = ["Ali", "Pajand"] as const;

export const HOMEPAGE_HERO_ROLE = PERSON_SCHEMA_JOB_TITLE;
export const HOMEPAGE_HERO_FOCUS = [
  "Frontend architecture",
  "Design systems",
  "Developer experience",
] as const;
export const HOMEPAGE_HERO_STACK = "React · TypeScript · Next.js · Node.js · PostgreSQL";
export const HOMEPAGE_HERO_LOCATION = LOCATION;
export const HOMEPAGE_HERO_INTRO =
  "I maintained the React library behind four product surfaces at AlwaysGeeky Games. At Emplifi, I profiled slow charts in mobile apps and mentored engineers on dashboard work. My independent products include LedgerGuard, built with Next.js, Node.js and PostgreSQL, and TallyFolio, where I built the import review and account access rules.";
export const HOMEPAGE_HERO_PRIMARY_CTA_LABEL = "View engineering work";
export const HOMEPAGE_HERO_PRIMARY_CTA_HREF = "/portfolio";
export const HOMEPAGE_HERO_RESUME_CTA_LABEL = "Resume and PDF";
export const HOMEPAGE_HERO_RESUME_CTA_HREF = "/resume";
export const HOMEPAGE_HERO_SECONDARY_CTA_LABEL = "Contact me";
export const HOMEPAGE_HERO_SECONDARY_CTA_HREF = "/#contact";

export const HOMEPAGE_PROOF_ARIA_LABEL = "At a glance";

export const HOMEPAGE_CAPABILITY_TICKER = [
  "Frontend engineering",
  "Full-stack product development",
  "Engineering quality",
  "Technical leadership",
] as const;

/**
 * The layers of a product I work across, top to bottom, and the case studies where each one
 * shipped. The hero draws them as strata; every slug must be a case study on the site.
 */
export const HOME_STRATA_LAYERS: readonly {
  name: string;
  stack: string;
  work: readonly CaseStudySlug[];
}[] = [
  {
    name: "Interface",
    stack: "React · Next.js · TypeScript",
    work: ["ledgerguard", "alwaysgeeky", "emplifi", "tallyfolio"],
  },
  {
    name: "Design system",
    stack: "Component APIs · a11y · Storybook",
    work: ["alwaysgeeky", "emplifi"],
  },
  { name: "API", stack: "Node.js · Fastify · API contracts", work: ["ledgerguard"] },
  {
    name: "Data",
    stack: "PostgreSQL · auth · tenant isolation",
    work: ["ledgerguard", "tallyfolio"],
  },
  { name: "Workers", stack: "Redis/BullMQ · background jobs", work: ["ledgerguard"] },
  { name: "Tooling", stack: "CI · GitHub Actions · MCP", work: ["ci-kit", "agent-tooling"] },
];

export const HOME_STRATA_CAPTION =
  "The layers of a product I work across, and the case studies where each one shipped.";
export const HOME_STRATA_DEPTH_LABEL = "Depth";

export type HomeSectionId =
  "case-studies" | "open-source-work" | "principles" | "writing" | "contact";

export interface HomeSection {
  id: HomeSectionId;
  label: string;
}

/** Page order below the hero. The section index is built from this list. */
export const HOME_SECTIONS: readonly HomeSection[] = [
  { id: "case-studies", label: "Work" },
  { id: "open-source-work", label: "Open source" },
  { id: "principles", label: "Principles" },
  { id: "writing", label: "Writing" },
  { id: "contact", label: "Contact" },
];

export const HOME_SECTION_INDEX_LABEL = "Sections on this page";

/** How a visitor can check a selected project's outcome without taking my word for it. */
export type HomeWorkEvidence =
  | { kind: "live" }
  | { kind: "release"; repository: MaintainedRepository }
  | { kind: "employment"; note: string };

export interface HomeWorkEntry {
  slug: CaseStudySlug;
  problem: string;
  contribution: string;
  complexity: string;
  evidence: HomeWorkEvidence;
  /** A screenshot of shipped UI from the case study's own figures. Concept images don't qualify. */
  preview?: string;
}

export const HOMEPAGE_CASE_STUDIES_HEADING = "Selected engineering work";
export const HOMEPAGE_CASE_STUDIES_LEDE =
  "A shared component library, a slow dashboard and a contract date someone needs to trust. These are projects where I can walk through the decision and the code behind it.";

export const HOME_WORK: readonly HomeWorkEntry[] = [
  {
    slug: "ledgerguard",
    problem: "A renewal date can look final on screen before anyone has checked the contract.",
    contribution:
      "I built the Next.js review screen, Fastify API and PostgreSQL schema, and connected them to a document worker.",
    complexity:
      "A document can arrive in pieces or need a retry. Until a reviewer confirms a date, it stays out of the renewal record.",
    evidence: { kind: "live" },
    preview: "/portfolio-media/ledgerguard-landing.png",
  },
  {
    slug: "alwaysgeeky",
    problem:
      "Marketplace, sign-in and account screens needed the same components, even as the teams shipped features on different schedules.",
    contribution:
      "I maintained the library, documented proposed API changes and paired with the engineers adopting them.",
    complexity:
      "A change to a shared component could affect four surfaces. Storybook examples and CI checks gave each team a way to check its usage.",
    evidence: {
      kind: "employment",
      note: "Marketplace and sign-in screenshots in the case study.",
    },
    preview: "/portfolio-media/alwaysgeeky-marketplace.png",
  },
  {
    slug: "emplifi",
    problem:
      "Charts that ran smoothly on desktop slowed down inside mobile apps. Customers still needed the full dataset.",
    contribution:
      "I profiled chart updates in the mobile webview, cut unnecessary React renders and reduced the work D3 did on each update.",
    complexity:
      "React and D3 both did work on the same interaction. Profiling the webview showed which changes actually helped.",
    evidence: {
      kind: "employment",
      note: "The case study describes the before-and-after profiling on mobile webviews.",
    },
    preview: "/portfolio-media/emplifi-content-performance.png",
  },
  {
    slug: "ci-kit",
    problem:
      "GitHub counts a skipped required job as passing, so CI that skips work can pass a change it never verified.",
    contribution:
      "I maintain the job planner, the required check, the CLI and the release process.",
    complexity:
      "The pull request controls the checkout, so anything read from the change is untrusted, and a plan that can't decide must run more jobs, never fewer.",
    evidence: { kind: "release", repository: "alipajand/ci-kit" },
  },
  {
    slug: "tallyfolio",
    problem: "I wanted to track finances without giving an app access to my bank accounts.",
    contribution:
      "I built the Next.js import review and the PostgreSQL policies behind it. I wrote database tests to check that another user cannot read a draft or confirm it.",
    complexity:
      "A CSV import can contain rows the user has already entered. Imported transactions stay in review until the user confirms them.",
    evidence: { kind: "live" },
    preview: "/portfolio-media/tallyfolio-dashboard.png",
  },
];

export const HOME_WORK_LABELS = {
  problem: "Problem",
  contribution: "My part",
  complexity: "What made it hard",
  outcome: "Outcome",
  evidence: "Evidence",
} as const;

export const homeWorkLiveEvidence = (label: string, host: string): string => `${label} · ${host}`;
export const homeWorkReleaseEvidence = (tag: string, date: string): string =>
  `Public repository · latest release ${tag}, ${date}`;
export const homepageCaseCount = (shown: number, total: number): string =>
  `${shown} of ${total} case studies`;

export const HOME_OPEN_SOURCE_HEADING = "Open-source engineering";
export const HOME_OPEN_SOURCE_LEDE =
  "I maintain ci-kit. My upstream work includes a Next.js cache callback, shared Storybook configuration and a reproduction for a streaming performance issue. The linked pull requests show the review history.";
export const HOME_OPEN_SOURCE_MAINTAINED_LABEL = "Maintained";
export const HOME_OPEN_SOURCE_UPSTREAM_LABEL = "Upstream";
export const HOME_OPEN_SOURCE_CTA = {
  label: "Explore all open-source work",
  href: "/open-source",
} as const;
export const HOME_OPEN_SOURCE_UPSTREAM_SHOWN = 3;

/** One line per maintained repository, in display order. */
export const HOME_MAINTAINED_TOOLS: readonly { repository: MaintainedRepository; line: string }[] =
  [
    {
      repository: "alipajand/ci-kit",
      line: "Change-aware CI for GitHub Actions that fails closed.",
    },
  ];

export const homeOpenSourceCount = (maintained: number, upstream: number): string =>
  `${maintained} maintained · ${upstream} upstream`;
export const homeOpenSourceMore = (count: number, project: string): string =>
  `${count} more ${project} ${count === 1 ? "item" : "items"}`;
export const homeOpenSourceReleaseLabel = (tag: string, date: string): string => `${tag} · ${date}`;

export const HOME_PRINCIPLES_EYEBROW = "[ Principles ]";
export const HOME_PRINCIPLES_HEADING = "Engineering principles";
export const HOME_PRINCIPLES_LEDE =
  "How I plan a shared component change, investigate a slow screen and decide which checks belong in CI.";
export const HOME_PRINCIPLES_CTA = {
  label: "Read the principles",
  href: "/engineering-principles",
} as const;

export const HOMEPAGE_WRITING_HEADING = "Writing";

export const HOMEPAGE_CONTACT_EYEBROW = "[ Contact ]";
