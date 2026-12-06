import type { ProjectClassification } from "data/projects";

export const PORTFOLIO_DISPLAY_WORDS = ["Selected", "Work"] as const;

export const PORTFOLIO_HERO_COORDINATES = ["45.5017° N", "73.5673° W"] as const;

export const PORTFOLIO_SCROLL_CUE = "Scroll";

export const PORTFOLIO_HERO_ROLE = "Senior Software Engineer";
export const PORTFOLIO_HERO_FOCUS =
  "Frontend architecture, design systems, and full-stack product delivery";
export const PORTFOLIO_HERO_STACK = "React · TypeScript · Next.js · Node.js · PostgreSQL";

export const PORTFOLIO_HERO_LAYERS = [
  { name: "Architecture call", stack: "Product + system design", kind: "arch" },
  { name: "Interface", stack: "React · Next.js · TypeScript", kind: "ui" },
  { name: "Design system", stack: "Components · tokens · a11y", kind: "ds" },
  { name: "API", stack: "Node.js · Fastify", kind: "api" },
  { name: "Data + jobs", stack: "PostgreSQL · background jobs", kind: "data" },
  { name: "Production", stack: "Tests · CI · release", kind: "prod" },
] as const;

export type PortfolioHeroLayerKind = (typeof PORTFOLIO_HERO_LAYERS)[number]["kind"];

export const PORTFOLIO_PRINCIPLE_TICKER = [
  "Explicit async, error, and empty states",
  "Accessible by default",
  "Tests and CI as guardrails",
  "Review before confirmation",
] as const;

export const PORTFOLIO_BAND_EYEBROW = "[ How to read this index ]";
export const PORTFOLIO_BAND_HEADING = "Inside the projects";

export const PORTFOLIO_STACK_WORDS = [
  "React",
  "Next.js",
  "TypeScript",
  "Node.js",
  "PostgreSQL",
] as const;

export const PORTFOLIO_QUOTE =
  "Before I change a shared component, I want to know which screens rely on its current behaviour.";
export const PORTFOLIO_QUOTE_CITE = "On component API changes";

export const PORTFOLIO_CLASSIFICATION_LABELS: Record<ProjectClassification, string> = {
  employment: "Employment",
  "independent-product": "Independent product",
  "open-source": "Open source",
};

const CLASSIFICATION_PLURALS: Record<ProjectClassification, string> = {
  employment: "employment",
  "independent-product": "independent products",
  "open-source": "open source",
};

export const PORTFOLIO_INDEX_LABEL = "Index";

export const PORTFOLIO_OPEN_SOURCE_NOTE = "Maintained tools and upstream pull requests";
export const PORTFOLIO_OPEN_SOURCE_CTA = {
  label: "Open-source work",
  href: "/open-source",
} as const;

export const PORTFOLIO_INDEX_OUTCOME_LABEL = "Outcome";

export const portfolioIndexSummary = (
  counts: ReadonlyArray<readonly [ProjectClassification, number]>
): string => counts.map(([kind, count]) => `${count} ${CLASSIFICATION_PLURALS[kind]}`).join(" · ");

export const PORTFOLIO_SCENE_EYEBROW = "[ Operating model ]";
export const PORTFOLIO_SCENE_HEADING = "Design systems as product infrastructure";
export const PORTFOLIO_SCENE_STEPS = [
  {
    label: "Parts",
    title: "Laid out flat",
    body: "Components, tokens, and states, each defined once.",
  },
  {
    label: "Contract",
    title: "Pulled together",
    body: "Shared APIs and accessibility defaults hold them in shape.",
  },
  {
    label: "System",
    title: "One library",
    body: "Enforced in CI, under every product surface.",
  },
] as const;

export const PORTFOLIO_CONTACT_EYEBROW = "[ Next step ]";
export const PORTFOLIO_CONTACT_HEADING = "Let’s talk";

export const portfolioWorksNote = (count: number, firstYear: number): string =>
  `${count} projects · ${firstYear} — present`;
