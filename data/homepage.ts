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
  "I've built production web applications for 9+ years, mostly in React, TypeScript and Next.js: the shared component library four product surfaces were built on at AlwaysGeeky Games, and dense D3.js analytics at Emplifi. On my own products I build past the browser too, with Node.js/Fastify APIs, PostgreSQL, background jobs, and AI workflows where a person confirms what a model extracted.";
export const HOMEPAGE_HERO_PRIMARY_CTA_LABEL = "View engineering work";
export const HOMEPAGE_HERO_PRIMARY_CTA_HREF = "/portfolio";
export const HOMEPAGE_HERO_RESUME_CTA_LABEL = "Résumé and PDF";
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
  | "case-studies"
  | "experience"
  | "open-source-work"
  | "playground"
  | "principles"
  | "writing"
  | "contact";

export interface HomeSection {
  id: HomeSectionId;
  label: string;
}

/** Page order below the hero. The section index is built from this list. */
export const HOME_SECTIONS: readonly HomeSection[] = [
  { id: "case-studies", label: "Work" },
  { id: "experience", label: "Experience" },
  { id: "open-source-work", label: "Open source" },
  { id: "playground", label: "Playground" },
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
  "Employment, independent products and open source. Each entry names the problem, my part in it, what made it hard, and how the result can be checked.";

export const HOME_WORK: readonly HomeWorkEntry[] = [
  {
    slug: "ledgerguard",
    problem:
      "AI-extracted contract dates look settled on screen even when nobody has checked them against the document.",
    contribution:
      "Built the whole product alone: the Next.js frontend, the Fastify API, the PostgreSQL schema, tenant scoping, queue-backed jobs and the Python extraction worker.",
    complexity:
      "Suggested and confirmed values are stored, served and rendered differently, and extraction runs asynchronously and can fail part-way.",
    evidence: { kind: "live" },
    preview: "/portfolio-media/ledgerguard-landing.png",
  },
  {
    slug: "alwaysgeeky",
    problem:
      "Four product surfaces on one component library drift into one-off screens whenever shipping fast beats the shared contract.",
    contribution:
      "Owned the React and TypeScript library, wrote the design docs for its changes, and drove adoption with the engineers building each surface.",
    complexity:
      "Every API change multiplied across marketplace, authentication, product and account flows, and conventions had to hold without relying on reviewers' memory.",
    evidence: {
      kind: "employment",
      note: "Employer work with private code that shipped a marketplace and sign-in.",
    },
    preview: "/portfolio-media/alwaysgeeky-marketplace.png",
  },
  {
    slug: "emplifi",
    problem:
      "Dense D3.js dashboards slowed down in embedded mobile webviews on mid-range phones, and cutting the data would have broken the product.",
    contribution:
      "Built dashboard modules in React, TypeScript and D3.js, profiled the mobile-webview rendering path, and built the accessible components the modules were assembled from.",
    complexity:
      "Chart rendering and React composition had to be tuned together, in a host where problems showed up long before desktop testing caught them.",
    evidence: {
      kind: "employment",
      note: "Employer work with private code. The case study gives the profiling result with its scope, labelled as reported.",
    },
  },
  {
    slug: "ci-kit",
    problem:
      "GitHub counts a skipped required job as passing, so CI that skips work can pass a change it never verified.",
    contribution:
      "Sole maintainer: the planner, the judge, the GitHub Actions, the CLI, the workflow linter and the release pipeline.",
    complexity:
      "The pull request controls the checkout, so anything read from the change is untrusted, and a plan that can't decide must run more jobs, never fewer.",
    evidence: { kind: "release", repository: "alipajand/ci-kit" },
  },
  {
    slug: "tallyfolio",
    problem: "Personal finance apps make you choose between bank aggregation and spreadsheets.",
    contribution:
      "Product, UX, frontend architecture, backend and data model, across imports, budgets, forecasts, subscriptions, investments and assets.",
    complexity:
      "With no bank connections, import review has to stand in for aggregation, and the same inputs must always produce the same totals and forecasts.",
    evidence: { kind: "live" },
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

export const HOME_EXPERIENCE_CTA = { label: "Full résumé", href: "/resume" } as const;

export const HOME_OPEN_SOURCE_HEADING = "Open-source engineering";
export const HOME_OPEN_SOURCE_LEDE =
  "I maintain CI and code-review tooling built on deterministic rules, contribute upstream to career-ops, and have pull requests open on Next.js, Storybook and the Vercel AI SDK.";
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
    {
      repository: "alipajand/agent-readiness-action",
      line: "Runs the readiness and agent-context audits in CI and reports on pull requests.",
    },
    {
      repository: "alipajand/agent-context-doctor",
      line: "Audits AGENTS.md, CLAUDE.md, editor rules and committed agent settings.",
    },
    {
      repository: "alipajand/agent-pr-reviewer-lite",
      line: "A deterministic risk pre-screen that points reviewers at the files that matter.",
    },
    {
      repository: "alipajand/agent-readiness-kit",
      line: "Scores how ready a repository is for AI coding agents.",
    },
  ];

export const homeOpenSourceCount = (maintained: number, upstream: number): string =>
  `${maintained} maintained · ${upstream} upstream`;
export const homeOpenSourceMore = (count: number, project: string): string =>
  `${count} more ${project} ${count === 1 ? "item" : "items"}`;
export const homeOpenSourceReleaseLabel = (tag: string, date: string): string => `${tag} · ${date}`;

export const HOME_PLAYGROUND_HEADING = "Playground";
export const HOME_PLAYGROUND_LEDE = [
  "Working labs built from this site's own components and tokens, so the engineering can be checked rather than taken on trust.",
  "The design-system lab has a workbench with live props and type-checked usage code, a reference for every component in the kit, colour contrast computed for both themes, accessibility examples, and compositions that put the pieces together.",
  "The architecture lab replays request races, caching, navigation and offline edits on a virtual clock, with a regression test behind each one.",
  "The performance lab measures list rendering, React re-renders, animation, layout and search in your browser, beside models that predict the results.",
  "The AI engineering lab plays scripted extraction, human review, streamed answers, tool approvals and evaluation on a virtual clock, with no model behind it.",
  "The data visualization lab has thirteen charts, from time series to a dependency graph of its own code, each with a keyboard pattern, a data table and a note on where its data comes from.",
];
export const HOME_PLAYGROUND_CTA = {
  label: "Open the design-system lab",
  href: "/playground/design-system",
} as const;
export const HOME_PLAYGROUND_ALL_LABS = { label: "All labs", href: "/playground" } as const;
export const homePlaygroundCount = (labs: number, components: number, compositions: number) =>
  `${labs} ${labs === 1 ? "lab" : "labs"} · ${components} components · ${compositions} compositions`;

export const HOME_PRINCIPLES_EYEBROW = "[ Principles ]";
export const HOME_PRINCIPLES_HEADING = "Engineering principles";
export const HOME_PRINCIPLES_LEDE =
  "How I make technical decisions, and what I will argue for in a design review.";
export const HOME_PRINCIPLES_CTA = {
  label: "Read the principles",
  href: "/engineering-principles",
} as const;

export const HOMEPAGE_WRITING_HEADING = "Writing";

export const HOMEPAGE_CONTACT_EYEBROW = "[ Contact ]";
