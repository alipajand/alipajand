export interface HiringFitCard {
  id: string;
  title: string;
  depth: string;
  body: string;
}

export const HIRING_FIT_HEADING = "Engineering Capabilities";

export const HIRING_FIT_CARDS: HiringFitCard[] = [
  {
    id: "frontend-engineering",
    title: "Frontend Engineering",
    depth:
      "I design React component APIs and profile data-heavy screens on the devices people use.",
    body: "React, TypeScript, Next.js, Component architecture, Accessibility, Performance, State management, Design systems",
  },
  {
    id: "full-stack-product-development",
    title: "Full-Stack Product Development",
    depth:
      "At Emplifi I shipped React on S3 and CloudFront. For LedgerGuard I built the API and document workers. For TallyFolio I wrote the database rules that keep one user’s imports out of another’s account.",
    body: "Node.js, Fastify, PostgreSQL, Row-level security, Supabase, Redis/BullMQ, Python, FastAPI, SQLite, AWS Lambda, API Gateway, S3, RDS, CloudFront, Textract",
  },
  {
    id: "engineering-quality",
    title: "Engineering Quality",
    depth:
      "I use browser tests for critical workflows, database tests for access rules and CI checks for shared libraries.",
    body: "Jest, Playwright, Cypress, Database tests, CI/CD, Production debugging",
  },
  {
    id: "technical-leadership",
    title: "Technical Leadership",
    depth:
      "At AlwaysGeeky I paired with engineers on component APIs and accessibility. Through Emplifi’s mentoring program, I helped engineers investigate slow charts on their own tickets.",
    body: "Technical mentorship, Pairing, Code review, Design proposals, Component API migrations",
  },
];
