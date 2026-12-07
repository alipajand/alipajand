import { QUALITY_PATH } from "data/quality";

export const ENGINEERING_PRINCIPLES_META_DESCRIPTION =
  "Ali Pajand on component API design, migrations, accessibility, profiling and the engineering decisions behind his case studies.";

export const ENGINEERING_PRINCIPLES_PAGE_TITLE = "Engineering Principles";

export const ENGINEERING_PRINCIPLES_HEADER_OVERLINE = "Principles";

export const ENGINEERING_PRINCIPLES_LEDE =
  "At AlwaysGeeky Games, four product surfaces depended on the same React library. At Emplifi, a chart had to stay usable inside a phone’s webview. Those constraints shaped how I review a design.";

export const ENGINEERING_PRINCIPLES_EVIDENCE_LABEL = "Where this shows up";

export const ENGINEERING_PRINCIPLES_TOC_ARIA_LABEL = "Principles on this page";

export interface EngineeringPrinciplesEvidenceLink {
  label: string;
  href: string;
}

export interface EngineeringPrinciplesSection {
  id: string;
  title: string;
  paragraphs: [string, string] | [string];
  evidence: EngineeringPrinciplesEvidenceLink[];
}

export const ENGINEERING_PRINCIPLES_SECTIONS: EngineeringPrinciplesSection[] = [
  {
    id: "product-clarity",
    title: "Start with the decision someone has to make",
    paragraphs: [
      "On LedgerGuard, a reviewer has to decide whether a renewal date matches the contract. That decision shaped the review screen, the API and the database schema.",
      "A date can appear on screen as a suggestion. It only enters the renewal ledger after someone confirms it.",
    ],
    evidence: [
      { label: "LedgerGuard case study", href: "/portfolio/ledgerguard" },
      {
        label: "Truth between extraction and finance",
        href: "/writing/ledgerguard-truth-between-extraction-and-finance",
      },
    ],
  },
  {
    id: "explicit-trade-offs",
    title: "Make trade-offs explicit and write them down",
    paragraphs: [
      "Every meaningful decision costs something. I name the decision, why it was made, what it gives up, and what result I expect, so the people building on it can disagree with the reasoning instead of guessing at it.",
      "For library and convention changes that affect several product surfaces, that means a design doc before the change and driving its adoption afterwards, not announcing a rule and hoping it sticks.",
    ],
    evidence: [
      { label: "AlwaysGeeky case study", href: "/portfolio/alwaysgeeky" },
      {
        label: "How I approach senior frontend architecture",
        href: "/writing/how-i-approach-senior-frontend-architecture",
      },
    ],
  },
  {
    id: "enforced-standards",
    title: "Enforce standards with tooling, not memory",
    paragraphs: [
      "Conventions that only live in people's heads decay as soon as the team is busy. I put the baseline behind CI gates and run the same lint, type, and test scripts in the editor, so the feedback an engineer sees locally matches what will actually block the pull request.",
      "That keeps review attention, the scarcest resource on a team, on design decisions and product risk instead of on drift a machine could have caught.",
    ],
    evidence: [
      { label: "AlwaysGeeky case study", href: "/portfolio/alwaysgeeky" },
      {
        label: "Moving deterministic checks into the editor with MCP",
        href: "/writing/why-i-automate-code-review-with-mcp",
      },
      { label: "How this site is checked", href: QUALITY_PATH },
    ],
  },
  {
    id: "components-as-apis",
    title: "Treat shared components as APIs",
    paragraphs: [
      "A component used across four product surfaces is an interface other engineers depend on. Its states, semantics, and escape hatches belong in the contract, documented where people already look, so each surface doesn't fill the gaps differently.",
      "Adoption comes from making the shared path easier than the local workaround and migrating incrementally, not from an all-at-once rewrite.",
    ],
    evidence: [
      { label: "AlwaysGeeky case study", href: "/portfolio/alwaysgeeky" },
      { label: "Design systems that stick", href: "/writing/design-systems-that-stick" },
    ],
  },
  {
    id: "ai-as-acceleration",
    title: "Give reviewers a change they can verify",
    paragraphs: [
      "When I review a patch, I start with who depends on the behaviour. For a shared component, I look at its callers and ask which interaction would break if our assumption were wrong.",
      "The tools I maintain use repeatable checks to direct attention to risky files. The reviewer can see why a file was flagged and inspect the change.",
    ],
    evidence: [
      {
        label: "How I use AI in my frontend workflow",
        href: "/writing/how-i-use-ai-in-my-frontend-engineering-workflow",
      },
      { label: "Agent tooling case study", href: "/portfolio/agent-tooling" },
    ],
  },
  {
    id: "honest-interfaces",
    title: "Show what the user can rely on",
    paragraphs: [
      "When a request fails halfway through a review, the screen should show which edits were saved and which still need attention.",
      "In LedgerGuard, a reviewer can inspect the source passage, correct a term and see whether it has been confirmed.",
    ],
    evidence: [
      { label: "LedgerGuard case study", href: "/portfolio/ledgerguard" },
      { label: "MapBylaw recommendations", href: "/writing/mapbylaw-ai-recommendations" },
    ],
  },
  {
    id: "visible-states",
    title: "Design the async and edge-case states first",
    paragraphs: [
      "Loading, retrying, partial success, failure, missing data, and long-running jobs are part of the product, not temporary engineering details. I want to know where they will surface before polishing the happy path.",
      "When those states are invisible, users guess what the system is doing, and the result is duplicate actions and fragile workflows.",
    ],
    evidence: [
      { label: "LedgerGuard case study", href: "/portfolio/ledgerguard" },
      {
        label: "Designing a document review workspace",
        href: "/writing/how-i-would-design-a-document-review-workspace",
      },
    ],
  },
  {
    id: "typed-contracts",
    title: "Prefer typed contracts and deterministic boundaries",
    paragraphs: [
      "Typed API contracts reduce accidental ambiguity between frontend, backend, and tooling. I keep deterministic logic explicit so the product stays testable even when the surrounding workflow includes probabilistic systems.",
      "That separation makes failures easier to explain and easier to recover from.",
    ],
    evidence: [
      {
        label: "How I approach senior frontend architecture",
        href: "/writing/how-i-approach-senior-frontend-architecture",
      },
      { label: "TallyFolio case study", href: "/portfolio/tallyfolio" },
    ],
  },
  {
    id: "accessibility-quality",
    title: "Accessibility is product quality",
    paragraphs: [
      "Semantic HTML, keyboard behavior, focus management, and motion preferences are not polish passes. They decide whether the product works reliably for real people, so they belong in the shared components and their defaults rather than in each screen.",
      "Teams that defer accessibility usually end up with weaker abstractions and more expensive rework.",
    ],
    evidence: [
      { label: "AlwaysGeeky case study", href: "/portfolio/alwaysgeeky" },
      {
        label: "How I approach senior frontend architecture",
        href: "/writing/how-i-approach-senior-frontend-architecture",
      },
    ],
  },
  {
    id: "next-engineer",
    title: "Optimize for the next engineer, not for cleverness",
    paragraphs: [
      "I would rather leave behind a system another engineer can reason about than one that looks impressive in isolation. Clear naming, bounded responsibilities, and predictable patterns outlast dense abstractions.",
      "The same goes for how I work with people: pairing and code review on component API design, accessibility, and TypeScript patterns, so the standards live in the team and not only in me.",
    ],
    evidence: [
      { label: "AlwaysGeeky case study", href: "/portfolio/alwaysgeeky" },
      {
        label: "A frontend that owns almost no truth",
        href: "/writing/how-i-structure-a-frontend-that-owns-almost-no-truth",
      },
    ],
  },
];

export const ENGINEERING_PRINCIPLES_DISPLAY_LINES = ["Engineering", "Principles"] as const;

export const ENGINEERING_PRINCIPLES_TITLE_ID = "principles-title";

export const engineeringPrinciplesCountLabel = (count: number): string => `${count} principles`;

export const ENGINEERING_PRINCIPLES_CTAS = [
  { label: "Principles on this page", href: "#principles" },
  { label: "Discuss a role", href: "/#contact" },
] as const;

export const engineeringPrinciplesSettledLabel = (settled: number, total: number): string =>
  `Settled ${String(settled).padStart(2, "0")} / ${total}`;

export const ENGINEERING_PRINCIPLES_EVIDENCE_KIND_CASE_STUDY = "Case study";

export const ENGINEERING_PRINCIPLES_EVIDENCE_KIND_WRITING = "Writing";

export const ENGINEERING_PRINCIPLES_EVIDENCE_KIND_SITE = "This site";

export const engineeringPrinciplesEvidenceKind = (href: string): string =>
  href.startsWith("/portfolio")
    ? ENGINEERING_PRINCIPLES_EVIDENCE_KIND_CASE_STUDY
    : href.startsWith("/engineering/")
      ? ENGINEERING_PRINCIPLES_EVIDENCE_KIND_SITE
      : ENGINEERING_PRINCIPLES_EVIDENCE_KIND_WRITING;

export const ENGINEERING_PRINCIPLES_REVIEW_LABEL = "In a design review";

export const ENGINEERING_PRINCIPLES_REVIEW_QUOTE =
  "For a shared component change, show me one screen that already uses it and how that screen will migrate.";
