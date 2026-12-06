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
      "I built LedgerGuard’s review and processing pipeline with Next.js, Fastify, PostgreSQL and background workers.",
    body: "Node.js, Fastify, API development, PostgreSQL, Supabase, Authentication, Background processing, Redis/BullMQ, Python workers",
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
      "I write design proposals, pair with engineers adopting a change and support the migration through code review.",
    body: "Design proposals, Component API migrations, Code review, Mentoring",
  },
];
