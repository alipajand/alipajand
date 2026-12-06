export const PORTFOLIO_ROLE_FIT_ARIA_LABEL = "Portfolio role fit";

export const PORTFOLIO_ROLE_FIT_LABELS = [
  "Frontend architecture",
  "Technical direction",
  "React / Next.js / TypeScript",
  "Design systems",
  "Shared standards",
  "Mentoring",
  "Accessibility",
  "Rendering performance",
  "Node.js APIs & PostgreSQL",
  "Async & background workflows",
  "Developer experience",
] as const;

export const PORTFOLIO_LOOK_FOR_HEADING = "What to look for";

export const PORTFOLIO_LOOK_FOR_LEDE =
  "At AlwaysGeeky, changing a component meant coordinating with the people who used it. At LedgerGuard, changing a field meant following it from the source document to a renewal decision.";

export interface PortfolioLookForCard {
  title: string;
  body: string;
}

export const PORTFOLIO_LOOK_FOR_CARDS: PortfolioLookForCard[] = [
  {
    title: "Architecture decisions, with their costs",
    body: "At Emplifi, I kept React in charge of the surrounding interface and D3 in charge of chart updates. Profiling on a phone showed where that boundary was costing us.",
  },
  {
    title: "Systems other engineers build on",
    body: "At AlwaysGeeky, I paired with teams as they adopted component changes. Storybook examples gave engineers a place to check keyboard behaviour and error states.",
  },
  {
    title: "Complex product states",
    body: "LedgerGuard shows a reviewer the source text beside a proposed contract term. The reviewer can correct it before it becomes a commitment.",
  },
  {
    title: "Ownership past the browser",
    body: "On LedgerGuard I ran the first API on AWS Lambda and later moved it to Fastify. On TallyFolio I wrote and tested the PostgreSQL policies that let a client propose a transaction while reserving confirmation for the owner.",
  },
];
