/*
 * Resume framing only. Every fact on /resume comes from the modules it already lives in
 * (experience, about, site, hiring fit, contact, links, projects, open source); this file decides
 * what the resume shows and in which order, and holds the few lines that exist only here.
 * utils/resume.ts resolves the references and fails the build when one no longer matches.
 */

export const RESUME_PATH = "/resume";

export const RESUME_PDF_PATH = "/ali-pajand-resume.pdf";

/** Anchor of one role in the resume's experience section. */
export const resumeRoleId = (experienceId: string): string => `role-${experienceId}`;

/** The day the selections below were last checked against their sources. */
export const RESUME_REVIEWED = "2026-12-06";

export const RESUME_PAGE_LABEL = "Resume";

export const RESUME_META_TITLE = "Resume — Ali Pajand · Senior Software Engineer";

export const RESUME_META_DESCRIPTION =
  "Ali Pajand’s résumé, including React design systems, dashboard performance and full-stack work with Next.js, Node.js and PostgreSQL. Available as a two-page PDF.";

export const RESUME_PDF_SUBJECT = "Resume · Senior Software Engineer";

export const RESUME_UPDATED_PREFIX = "Updated";

export const RESUME_GLANCE_HEADING = "At a glance";
export const RESUME_GLANCE_LABELS = {
  availability: "Looking for",
  work: "Strongest work",
} as const;

export const RESUME_PDF_LINK_LABEL = "Download PDF";
export const resumePdfDetails = (sizeLabel: string | null): string =>
  sizeLabel ? `PDF, ${sizeLabel}` : "PDF";
export const RESUME_CONTACT_LINK_LABEL = "Contact";
export const RESUME_CONTACT_LINK_HREF = "/#contact";

/** Case studies a recruiter should open first, in this order. */
export const RESUME_STRONGEST_WORK = [
  "alwaysgeeky",
  "emplifi",
  "ledgerguard",
  "tallyfolio",
  "ci-kit",
] as const;

export const RESUME_HEADINGS = {
  summary: "Summary",
  specialization: "Primary specialization",
  competencies: "Technical competencies",
  experience: "Experience",
  achievements: "Selected engineering achievements",
  independent: "Independent projects",
  openSource: "Open source",
  maintained: "Maintained",
  upstream: "Upstream pull requests",
  education: "Education",
  walkthroughs: "Interview walkthroughs",
  contact: "Contact",
} as const;

/** The summary is the site description followed by the about paragraph starting with these words. */
export const RESUME_SUMMARY_ABOUT_STARTS_WITH = "At AlwaysGeeky Games,";

/** Hiring-fit cards: the first is the specialization, the second the complementary depth. */
export const RESUME_SPECIALIZATION_CARD = "frontend-engineering";
export const RESUME_COMPLEMENT_CARD = "full-stack-product-development";

export type CaseStudyLineField = "myRole" | "whatIBuilt" | "outcome" | "testingStrategy";

/**
 * A line of a case study, found by the words it starts with rather than its position, so
 * reordering a case study can't silently swap a bullet, and rewording one fails the build.
 */
export interface CaseStudyLineRef {
  field: CaseStudyLineField;
  startsWith: string;
}

export interface ResumeRoleHighlights {
  /** An id from data/experience.ts. */
  experience: string;
  /** The case study the bullets come from (a project id in data/projects.ts). */
  project: string;
  lines: readonly CaseStudyLineRef[];
}

/**
 * Three to five bullets per role with a case study. Figures stay on the case studies, where they
 * carry their evidence label; a role without a case study shows its published summary.
 */
export const RESUME_ROLE_HIGHLIGHTS: readonly ResumeRoleHighlights[] = [
  {
    experience: "ledgerguard",
    project: "ledgerguard",
    lines: [
      { field: "myRole", startsWith: "Built the Next.js App Router product" },
      { field: "myRole", startsWith: "Kept proposed and confirmed terms separate" },
      { field: "whatIBuilt", startsWith: "Integrated Stripe billing and authentication" },
      { field: "myRole", startsWith: "Built the first TypeScript API on Lambda" },
      { field: "whatIBuilt", startsWith: "Connected BullMQ to a Python worker" },
    ],
  },
  {
    experience: "alwaysgeeky",
    project: "alwaysgeeky",
    lines: [
      { field: "myRole", startsWith: "Owned the React and TypeScript component library" },
      { field: "myRole", startsWith: "Wrote proposals for component API changes" },
      { field: "myRole", startsWith: "Mentored engineers on component API design" },
      { field: "myRole", startsWith: "Built Next.js marketplace and sign-in flows" },
    ],
  },
  {
    experience: "emplifi",
    project: "emplifi",
    lines: [
      { field: "myRole", startsWith: "Built dashboard modules in React" },
      { field: "myRole", startsWith: "Profiled and reduced rendering cost in dense views" },
      { field: "myRole", startsWith: "Built and documented accessible components" },
      { field: "myRole", startsWith: "Deployed a React app on Amazon S3" },
      { field: "myRole", startsWith: "Mentored one to two engineers" },
    ],
  },
  {
    experience: "controltech",
    project: "controltech",
    lines: [
      { field: "myRole", startsWith: "Built PWAs, dashboards, and form-heavy interfaces" },
      { field: "whatIBuilt", startsWith: "Built multi-step forms with validation" },
      { field: "whatIBuilt", startsWith: "Automated coverage of the critical paths" },
    ],
  },
];

/** Selected maintenance work. The full list lives at /open-source. */
export const RESUME_MAINTAINED_REPOSITORIES = ["https://github.com/alipajand/ci-kit"] as const;

/** Case studies whose index outcome reads as an achievement, in resume order. */
export const RESUME_ACHIEVEMENTS = ["alwaysgeeky", "emplifi", "ledgerguard", "ci-kit"] as const;

export const RESUME_CASE_STUDY_LINK_LABEL = "Case study";

export const RESUME_UPSTREAM_COUNTS = {
  merged: (count: number) => `${count} merged`,
  open: (count: number) => `${count} open`,
  pullRequests: (count: number) => (count === 1 ? "pull request" : "pull requests"),
} as const;

export const resumeSnapshotNote = (date: string): string =>
  `Pull request status from GitHub as of ${date}.`;

export const RESUME_OPEN_SOURCE_MORE_LABEL = "Every project and pull request";
export const RESUME_OPEN_SOURCE_MORE_HREF = "/open-source";

export interface ResumeWalkthroughTheme {
  id: string;
  title: string;
  /** Project ids, each opened in its case study's presentation view. */
  projects: readonly string[];
}

export const RESUME_WALKTHROUGHS_LEDE =
  "Pick a topic to see the decisions behind it. The Emplifi walkthrough covers chart rendering in a mobile webview. AlwaysGeeky covers changing a component API while four product surfaces depend on it.";

export const RESUME_WALKTHROUGH_THEMES: readonly ResumeWalkthroughTheme[] = [
  {
    id: "frontend-architecture",
    title: "Frontend architecture",
    projects: ["alwaysgeeky", "ledgerguard"],
  },
  { id: "design-systems", title: "Design systems", projects: ["alwaysgeeky", "emplifi"] },
  { id: "performance", title: "Performance", projects: ["emplifi"] },
  {
    id: "full-stack-ownership",
    title: "Full-stack ownership",
    projects: ["ledgerguard", "tallyfolio", "mapbylaw"],
  },
  { id: "open-source", title: "Open source", projects: ["ci-kit", "agent-tooling"] },
  {
    id: "security-testing",
    title: "Security and testing",
    projects: ["ci-kit", "tallyfolio", "controltech"],
  },
];

export const resumeWalkthroughLabel = (projectName: string): string =>
  `${projectName} presentation`;

export const RESUME_CONTACT_FORM_LABEL = "Contact Ali";
