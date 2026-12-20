import type { UpstreamRepository } from "data/contributionSources";
import type { EvidenceKind } from "data/evidence";
import {
  ALWAYSGEEKY_OWNERSHIP,
  ALWAYSGEEKY_SYSTEM,
  CI_KIT_PIPELINE,
  EMPLIFI_METHOD,
  EMPLIFI_RENDERING,
  LEDGERGUARD_REVIEW,
  LEDGERGUARD_SYSTEM,
  TALLYFOLIO_ACCESS,
  TALLYFOLIO_LIFECYCLE,
} from "data/projectArchitecture";
import type { ArchitectureDiagramSpec } from "utils/architectureDiagram";
import type { CompareDiagramSpec, FlowDiagramSpec, LayersDiagramSpec } from "utils/diagramBlocks";

export interface ProjectFigure {
  type: "image";
  src?: string;
  width: number;
  height: number;
  alt: string;
  captionLead: string;
  captionBody: string;
  disclosureLabel?: string;
  host?: string;
  provenance?: string;
  trimTop?: number;
  layout?: "stacked" | "side";
}

export interface ReviewSampleTerm {
  id: string;
  label: string;
  value: string;
  status: "confirmed" | "suggested";
  source: string;
  clause: { before: string; match: string; after: string };
}

export interface ReviewSampleContract {
  id: string;
  vendor: string;
  document: string;
  annual: number;
  commitmentTermId: string;
  terms: ReviewSampleTerm[];
}

export interface ReviewSample {
  title: string;
  caption: string;
  currency: string;
  contracts: ReviewSampleContract[];
}

export interface ProjectDecision {
  decision: string;
  why: string;
  tradeOff: string;
  result: string;
  alternatives?: readonly string[];
}

export interface ProjectEngineeringPoint {
  label: string;
  text: string;
}

export interface ProjectEngineeringArea {
  title: string;
  points: ProjectEngineeringPoint[];
}

export interface ProjectLink {
  label: string;
  href: string;
}

/** Diagrams of employment work must be marked as conceptual; see caseStudyModelErrors. */
export type ProjectClassification = "employment" | "independent-product" | "open-source";

/** Any outcome that states a figure must say how it was produced and where it comes from. */
export interface QualifiedOutcome {
  text: string;
  evidence: { kind: EvidenceKind; source: string };
}

export type ProjectOutcome = string | QualifiedOutcome;

export type ProjectConsiderationArea = "security" | "privacy" | "accessibility";

export interface ProjectConsideration {
  area: ProjectConsiderationArea;
  text: string;
}

export interface ProjectCodeExcerpt {
  title: string;
  language: "typescript";
  code: string;
  caption: string;
  source: ProjectLink;
}

export interface ProjectArchitecture {
  summary: string;
  diagrams: readonly ArchitectureDiagramSpec[];
}

/** A published security advisory against the project's own releases, at the public text's level. */
export interface ProjectAdvisory {
  /** The GitHub advisory id, GHSA-xxxx-xxxx-xxxx. */
  id: string;
  title: string;
  severity: "low" | "moderate" | "high" | "critical";
  /** ISO date the advisory was published. */
  published: string;
  affected: string;
  fixedIn: string;
  /** The class of issue, e.g. its CWE names. Never a reproduction. */
  issueClass: string;
  impact: string;
  fix: string;
  verification: string;
  href: string;
}

/** A release-engineering claim and the public record that shows it. */
export interface ProjectReleaseEvidence {
  label: string;
  detail: string;
  source: ProjectLink;
}

/** What a release ships now, kept apart from what is only planned. */
export interface ProjectRoadmap {
  release: string;
  released: string[];
  planned: string[];
  source: ProjectLink;
}

/** An interactive, clearly labelled simulation rendered with the case study. */
export type ProjectSimulation = "ci-planner";

export interface ProjectContributionRef {
  repository: UpstreamRepository;
  number: number;
}

export type CaseStudySectionKey =
  | "context"
  | "problem"
  | "role"
  | "constraints"
  | "architecture"
  | "simulation"
  | "built"
  | "engineering"
  | "technical-decisions"
  | "ux-decisions"
  | "advisories"
  | "release"
  | "evidence"
  | "outcome"
  | "roadmap"
  | "improve";

export interface CaseStudyDiagram {
  section: CaseStudySectionKey;
  spec: FlowDiagramSpec | LayersDiagramSpec | CompareDiagramSpec;
}

/**
 * Every case study shares one section order (utils/caseStudySections.ts), but most sections are
 * optional so a project only says what it can back up.
 */
export interface ProjectCaseStudy {
  overview: string;
  context: string;
  problem: string;
  /** What I personally owned and did, as distinct from the team's work. */
  myRole: string[];
  constraints?: string[];
  architecture?: ProjectArchitecture;
  simulation?: ProjectSimulation;
  whatIBuilt: string[];
  engineeringAreas?: ProjectEngineeringArea[];
  technicalDecisions: ProjectDecision[];
  uxDecisions: string[];
  considerations?: ProjectConsideration[];
  advisories?: ProjectAdvisory[];
  testingStrategy?: string[];
  releaseEvidence?: ProjectReleaseEvidence[];
  outcome: ProjectOutcome[];
  roadmap?: ProjectRoadmap;
  lessons?: string[];
  nextImprovements: string[];
  interfaceEvidence?: ProjectFigure[];
  /** Shown above the figures after the hero, when they need framing the captions can't give. */
  interfaceEvidenceIntro?: string;
  reviewSample?: ReviewSample;
  codeEvidence?: ProjectCodeExcerpt[];
  sources?: ProjectLink[];
  /** Slugs of published posts in content/posts. */
  relatedWriting?: string[];
  relatedContributions?: ProjectContributionRef[];
  diagrams?: CaseStudyDiagram[];
}

export interface Project {
  id: string;
  slug: string;
  hasDedicatedCaseStudy: boolean;
  name: string;
  caseStudyTitle: string;
  caseStudyMetaTitle: string;
  caseStudyMetaDescription: string;
  classification: ProjectClassification;
  employerContext: string;
  cardProblem: string;
  /** One qualitative line for the portfolio index. No figures: those stay on the case study. */
  indexOutcome: string;
  role: string;
  timeframe?: string;
  capabilityTags: string[];
  caseStudy: ProjectCaseStudy;
  liveLinks: ProjectLink[];
  relatedLinks: ProjectLink[];
}

export const PORTFOLIO_PAGE_HEADER_TITLE = "Portfolio";

export const PORTFOLIO_PAGE_HEADING = "Selected Engineering Work";

export const PORTFOLIO_PAGE_INTRO = [
  "At AlwaysGeeky Games I maintained the React library behind four product surfaces. At Emplifi I worked on analytics dashboards that also had to run inside mobile apps.",
  "My independent work goes further into the backend. LedgerGuard follows a contract term through a queue, a review screen and a PostgreSQL ledger.",
] as const;

export const PORTFOLIO_PROFILE_DETAILS =
  "Based in Montreal, Canada. English: professional. French: conversational.";

export const PORTFOLIO_META_TITLE = "Engineering Portfolio | Ali Pajand";

export const PORTFOLIO_META_DESCRIPTION =
  "Engineering case studies covering React, TypeScript, Next.js, Node.js, PostgreSQL, frontend architecture, design systems, and full-stack product delivery.";

export const PORTFOLIO_CASE_STUDY_ORDER = [
  "ledgerguard",
  "alwaysgeeky",
  "emplifi",
  "ci-kit",
  "agent-tooling",
  "tallyfolio",
  "controltech",
  "mapbylaw",
] as const;

export const PROJECTS: Project[] = [
  {
    id: "ledgerguard",
    slug: "ledgerguard",
    hasDedicatedCaseStudy: true,
    name: "LedgerGuard",
    caseStudyTitle: "Independent Full-Stack Engineering",
    caseStudyMetaTitle: "LedgerGuard — Independent Full-Stack Engineering · Ali Pajand",
    caseStudyMetaDescription:
      "How I built LedgerGuard’s contract review workflow with Next.js, a Node.js API, PostgreSQL and background workers.",
    classification: "independent-product",
    employerContext:
      "Independently developed contract-intelligence application for renewals, commitments, notice windows, and financial exposure.",
    cardProblem:
      "A contract can contain several dates. I built the Next.js review screen and Node.js/Fastify API so a reviewer can check the source before a worker’s suggestion becomes a confirmed renewal date.",
    indexOutcome:
      "Reviewers can trace a proposed term to its source. Only confirmed terms count toward renewals and commitments.",
    role: "Senior Product Engineer",
    timeframe: "2026–Present",
    capabilityTags: [
      "Next.js",
      "TypeScript",
      "Node.js",
      "Fastify",
      "PostgreSQL",
      "Redis/BullMQ",
      "AI",
    ],
    caseStudy: {
      overview:
        "I built LedgerGuard for people tracking renewals across vendor contracts. A reviewer sees a proposed term beside the passage it came from. I designed the Next.js interface, Fastify API and PostgreSQL records around that review.",
      context:
        "The Next.js app calls a Fastify API. PostgreSQL holds contract records, BullMQ schedules extraction, and a Python worker uses Textract and OpenAI to read the documents. I defined the tenant and job boundaries between them.",
      problem:
        "Extraction output is useless if the interface makes it look settled. Someone deciding whether to exercise a notice window needs to know whether a date came out of a model or out of a person confirming it against the document. The workflow had to carry that distinction from the database through to the screen, and stay legible while extraction was still running, partially done, or failed.",
      myRole: [
        "Product direction, architecture, implementation, testing, infrastructure, and release, across the whole stack.",
        "Built the Next.js App Router product, the Fastify API, the PostgreSQL data model, authentication and tenant scoping, background-job orchestration, and the Python worker integration.",
        "Built the first TypeScript API on Lambda and API Gateway, with uploads in S3 and PostgreSQL on RDS. I moved it to Fastify and Supabase to make deployment and debugging simpler.",
        "Kept proposed and confirmed terms separate in PostgreSQL and required a review before a date could enter the renewal ledger.",
      ],
      constraints: [
        "One engineer defining every boundary: tenant scoping, job contracts, API surfaces and the review rule had no other owner.",
        "Financial deadlines next to probabilistic output: a notice date that is wrong but looks settled costs more than one that is missing.",
        "In the first AWS version I scoped service access with IAM roles and used CloudWatch to investigate failures. The current deployment uses Supabase, Railway and Vercel, with Textract for scanned documents.",
        "AWS Textract in synchronous mode, so very large scanned documents have to be split before OCR.",
      ],
      architecture: {
        summary:
          "The web app talks only to the API, the API only enqueues work, and the worker reports back through authenticated internal routes. The second drawing follows one extracted value from upload to the ledger.",
        diagrams: [LEDGERGUARD_SYSTEM, LEDGERGUARD_REVIEW],
      },
      whatIBuilt: [
        "Document ingestion and upload flows wired to async extraction state.",
        "Tenant-aware dashboard navigation and the review surfaces for contract data.",
        "A verification UI that keeps suggested values visually and structurally apart from confirmed ones, with source context attached.",
        "Renewal and portfolio views that stay honest about which records are still incomplete.",
        "Connected BullMQ to a Python worker that reads PDF text and calls AWS Textract for scanned pages.",
        "Integrated Stripe billing and authentication, and set up the release pipeline for the API and background jobs.",
      ],
      engineeringAreas: [
        {
          title: "Application architecture and system boundaries",
          points: [
            {
              label: "Implemented",
              text: "A pnpm monorepo: a Next.js App Router web app, a Node.js/Fastify API, and a Python extraction service driven by a Node.js BullMQ runner, with shared packages for the database, queue contracts, and UI. The web app talks only to the API, the API only enqueues work, and the worker reports back through authenticated internal routes. CI checks keep AI and LLM dependencies out of the API and enforce route layering.",
            },
            {
              label: "Delegated to managed services",
              text: "PostgreSQL, authentication, and file storage run on Supabase. The API, workers, and Redis run as managed Railway services and the web app on Vercel. There is no Kubernetes or self-managed container orchestration.",
            },
          ],
        },
        {
          title: "API design and authentication",
          points: [
            {
              label: "Implemented",
              text: "Fastify routes validate input with zod schemas converted to JSON Schema per route, which also produces the OpenAPI description. Every request carries a Supabase session token that the API verifies, then resolves the caller's organization and checks role-based permissions through route-level wrappers. Sign-in is passwordless by design: email link or one-time code, passkeys, and Google, Apple, or SSO.",
            },
            {
              label: "Delegated",
              text: "Identity itself is Supabase Auth, not a custom identity service.",
            },
          ],
        },
        {
          title: "PostgreSQL data model and tenant-scoped access",
          points: [
            {
              label: "Implemented",
              text: "An organization-based tenant model with optional department scoping. Schema changes ship as append-only SQL migrations run by a small TypeScript runner, and CI rejects edits to migrations that have already shipped. Tenant isolation is enforced in the API's data-access layer, where queries carry an explicit organization filter, and CI checks that tenant-scoped routes keep their organization and document scope.",
            },
            {
              label: "Not built",
              text: "Tenants share one PostgreSQL database. There is no per-tenant database or sharding, which is the right size for the product today.",
            },
          ],
        },
        {
          title: "Redis/BullMQ jobs, retries, and failure states",
          points: [
            {
              label: "Implemented",
              text: "Six BullMQ queues, document processing among them, with zod-validated job payloads and exponential-backoff retries. When document processing runs out of attempts, the job moves to a dead-letter queue and the document records a failed state with a failure reason. Scheduled recovery jobs mark documents stuck in processing as failed, so nothing waits behind a spinner indefinitely. Failure codes sent by the worker never include document content.",
            },
            {
              label: "Not built yet",
              text: "Uptime monitors and alert routing for the queues. Today failures surface through Sentry and through document state in the product.",
            },
          ],
        },
        {
          title: "Python extraction worker and AWS Textract",
          points: [
            {
              label: "Implemented",
              text: "The Python service reads embedded PDF text first and falls back to AWS Textract OCR page by page when a page has none. OpenAI models then produce structured extraction against a schema, and every value is stored with a confidence score, a source page, and a citation excerpt. An evaluation harness sits alongside the worker for checking extraction changes.",
            },
            {
              label: "Not built",
              text: "Textract runs in its synchronous mode only, so very large documents have to be split first. Extraction uses hosted models; there is no model training or fine-tuning.",
            },
          ],
        },
        {
          title: "Human-in-the-loop review and confirmation",
          points: [
            {
              label: "Implemented",
              text: "Every extracted field starts as suggested. A person moves it to verified or corrected through a permission-checked update that compares versions before writing, so two reviewers cannot silently overwrite each other: the API rejects stale or missing versions and asks for open findings to be acknowledged first. Exports and the commitment ledger count only verified or corrected values.",
            },
            {
              label: "Deliberately not built",
              text: "Automatic confirmation above a confidence threshold. A high score still produces a suggestion, not a record.",
            },
          ],
        },
        {
          title: "Testing, CI, security, and delivery",
          points: [
            {
              label: "Implemented",
              text: "Vitest across the API, web app, and shared packages, Playwright end-to-end specs, and pytest for the worker. API tests run against a real PostgreSQL database built from every migration. CI selects the jobs a change affects, then runs lint, typecheck, build, pnpm and pip audits, migration and boundary checks, and a release gate. Actions are pinned to commit SHAs, Dependabot covers npm, Python, and Actions, and Sentry runs in every app.",
            },
            {
              label: "Not built yet",
              text: "Coverage thresholds and static security analysis such as CodeQL. Without an enforced coverage report, I don't quote a coverage figure.",
            },
          ],
        },
        {
          title: "Trade-offs and known limitations",
          points: [
            {
              label: "Trade-off",
              text: "Separating the deterministic API from the probabilistic worker cost extra job contracts, a queue runner, and more failure states to design. It paid for itself because extraction can fail or retry without touching confirmed data.",
            },
            {
              label: "Known limitations",
              text: "Large scanned documents need splitting before OCR, queue alerting is not yet routed, and some data-access code still carries a leftover parameter from an earlier tenant-database design.",
            },
          ],
        },
      ],
      technicalDecisions: [
        {
          decision:
            "Keep deterministic contract data and API rules in Node.js/Fastify while isolating probabilistic extraction in the Python worker behind explicit job contracts.",
          why: "The product needed retryable document processing without allowing AI output to bypass authentication, tenant boundaries, or user confirmation.",
          tradeOff:
            "The separation adds Redis/BullMQ orchestration, worker lifecycle handling, and more API contracts to maintain.",
          result:
            "Background extraction can fail or retry independently while deterministic contract state remains controlled by the application and user review.",
          alternatives: [
            "Run extraction inside the API process: fewer moving parts, but a slow or failing model call would share fate with authenticated requests, and AI dependencies would sit inside the service that enforces tenancy.",
            "Confirm values automatically above a confidence threshold: faster review, but a high score is still a guess, and a wrong date confirmed that way reaches the ledger without anyone seeing it.",
          ],
        },
        {
          decision:
            "Draw a hard line in the App Router between server-rendered product surfaces and the client components that handle review interactions.",
          why: "Review is the only genuinely interactive part of the product. Everything else is composition and data fetching, and treating it that way keeps the client bundle and the state surface small.",
          tradeOff:
            "It takes more up-front structure than pushing the whole dashboard into one client-heavy tree, and every new feature has to be placed on one side of the line deliberately.",
          result:
            "Route, data, and interaction concerns stayed separable as the workflow grew past the original two screens.",
          alternatives: [
            "One client-heavy dashboard tree: quicker to start, but every screen would carry the review surface's state and bundle.",
          ],
        },
        {
          decision:
            "Model extraction as an async workflow with visible intermediate states instead of hiding processing behind a single loading spinner.",
          why: "Document review depends on whether extraction has started, partially completed, failed, or produced values that still need review.",
          tradeOff: "More UI states mean more implementation and copy work across the review flow.",
          result:
            "Users can tell whether the product is waiting, recovering, or ready for confirmation instead of guessing from a generic pending state.",
          alternatives: [
            "A single spinner until extraction finishes: simpler, but it hides the difference between waiting, partial results and failure, which is what a reviewer most needs to know.",
          ],
        },
      ],
      uxDecisions: [
        "Used language that distinguishes AI-suggested values from confirmed user-reviewed data throughout the workflow.",
        "Kept source context visible where available so review decisions stay tied to the contract rather than to a generic summary.",
        "Treated incomplete extraction and review-required states as first-class product states rather than edge-case modals.",
      ],
      interfaceEvidence: [
        {
          type: "image",
          src: "/portfolio-media/ledgerguard-landing.png",
          width: 3456,
          height: 2168,
          alt: "LedgerGuard landing page headed “Know what you've committed to, and when you can still say no,” above a sample workspace preview listing upcoming notice deadlines and the confirmed terms of one contract.",
          captionLead: "Landing page.",
          captionBody:
            "The public positioning frames the product around notice deadlines and committed spend, and the hero preview shows every term tied to the clause it came from.",
        },
        {
          type: "image",
          src: "/portfolio-media/ledgerguard-login.png",
          layout: "side",
          host: "app.ledgerguard.io",
          width: 3456,
          height: 2168,
          alt: "LedgerGuard sign-in screen offering a one-time email link or a passkey.",
          captionLead: "Authentication.",
          captionBody:
            "The sign-in flow sits in front of tenant-aware document and dashboard work without over-claiming access controls beyond what is visible here.",
        },
        {
          type: "image",
          src: "/portfolio-media/ledgerguard-dashboard-sample.png",
          host: "app.ledgerguard.io",
          width: 3456,
          height: 2168,
          provenance: "Redesign, fictional data",
          alt: "LedgerGuard dashboard for a fictional workspace, Northwind Logistics: verified commitments, notice deadlines over the next 90 days split into verified and provisional, contracts awaiting verification, and a Needs attention queue grouped by notice deadline.",
          captionLead: "Dashboard.",
          captionBody:
            "Verified commitments and provisional dates are counted and drawn differently, so the queue shows what is safe to act on and what still needs a person. Shown from the redesign with a fictional workspace.",
        },
        {
          type: "image",
          src: "/portfolio-media/ledgerguard-contracts-sample.png",
          host: "app.ledgerguard.io",
          width: 3456,
          height: 2168,
          provenance: "Redesign, fictional data",
          alt: "LedgerGuard Contracts list for a fictional workspace, with tabs for key terms to review, notice deadlines, failed processing and contracts excluded from totals, and rows grouped by notice deadline showing verification state and commitment.",
          captionLead: "Contracts.",
          captionBody:
            "One list carries lifecycle, verification and notice timing per contract, and contracts in another currency are marked as left out of base-currency totals rather than converted silently. Shown from the redesign with a fictional workspace.",
        },
        {
          type: "image",
          src: "/portfolio-media/ledgerguard-review-sample.png",
          host: "app.ledgerguard.io",
          width: 3456,
          height: 2168,
          provenance: "Redesign, fictional data",
          alt: "LedgerGuard document review workspace for a fictional master subscription agreement: extracted terms marked Ready to confirm or Needs review beside the source document, with renewal timing labelled as an unverified suggestion.",
          captionLead: "Document review.",
          captionBody:
            "Extracted terms sit beside the source document, and renewal timing stays an unverified suggestion until the terms behind it are confirmed. Shown from the redesign with a fictional contract.",
        },
      ],
      reviewSample: {
        title: "Only confirmed terms count",
        caption:
          "Select a contract and a term to read the clause it came from. Confirming a contract's annual commitment is the only way it moves into the counted total. Vendors, clauses and amounts are invented, and nothing leaves this page.",
        currency: "USD",
        contracts: [
          {
            id: "halcyon",
            vendor: "Halcyon Freight Systems",
            document: "Master services agreement",
            annual: 184000,
            commitmentTermId: "fees",
            terms: [
              {
                id: "fees",
                label: "Annual commitment",
                value: "USD 184,000",
                status: "confirmed",
                source: "§ 6.1 · page 2",
                clause: {
                  before: "Customer shall pay Halcyon an annual service fee of ",
                  match: "one hundred eighty-four thousand US dollars (USD 184,000)",
                  after: ", invoiced quarterly in advance.",
                },
              },
              {
                id: "notice",
                label: "Notice period",
                value: "30 days",
                status: "confirmed",
                source: "§ 12.2 · page 5",
                clause: {
                  before: "Either party may prevent renewal by written notice given ",
                  match: "at least thirty (30) days",
                  after: " before the end of the then-current term.",
                },
              },
              {
                id: "end",
                label: "Current term ends",
                value: "16 Nov 2026",
                status: "confirmed",
                source: "§ 12.1 · page 5",
                clause: {
                  before: "The initial term begins on the Effective Date and ends on ",
                  match: "November 16, 2026",
                  after: ".",
                },
              },
            ],
          },
          {
            id: "corvid",
            vendor: "Corvid Security",
            document: "Managed SOC order form",
            annual: 62400,
            commitmentTermId: "fees",
            terms: [
              {
                id: "fees",
                label: "Annual commitment",
                value: "USD 62,400",
                status: "suggested",
                source: "Order form · page 1",
                clause: {
                  before: "Managed detection and response, 24×7 monitoring: ",
                  match: "USD 5,200 per month, billed annually",
                  after: " (USD 62,400 per year).",
                },
              },
              {
                id: "notice",
                label: "Notice period",
                value: "60 days",
                status: "suggested",
                source: "§ 4.3 · page 2",
                clause: {
                  before:
                    "This Order Form renews for successive one-year terms unless Customer cancels ",
                  match: "no later than sixty (60) days",
                  after: " prior to renewal.",
                },
              },
              {
                id: "end",
                label: "Current term ends",
                value: "23 Dec 2026",
                status: "confirmed",
                source: "Order form · page 1",
                clause: {
                  before: "Service term: December 24, 2025 to ",
                  match: "December 23, 2026",
                  after: ".",
                },
              },
            ],
          },
          {
            id: "brightwave",
            vendor: "Brightwave Analytics",
            document: "Master subscription agreement",
            annual: 96000,
            commitmentTermId: "fees",
            terms: [
              {
                id: "fees",
                label: "Annual commitment",
                value: "USD 96,000",
                status: "suggested",
                source: "§ 6.1 · page 2",
                clause: {
                  before: "Fees. ",
                  match: "Annual Subscription Fee: USD 96,000",
                  after: ", invoiced annually in advance. All fees are stated exclusive of taxes.",
                },
              },
              {
                id: "increase",
                label: "Price increase",
                value: "Up to 5% per renewal",
                status: "suggested",
                source: "§ 6.4 · page 3",
                clause: {
                  before: "Brightwave may increase the fees for any renewal term by ",
                  match: "no more than five percent (5%)",
                  after: " over the fees for the preceding term.",
                },
              },
              {
                id: "end",
                label: "Current term ends",
                value: "31 Mar 2027",
                status: "suggested",
                source: "Order form · page 1",
                clause: {
                  before: "Subscription End Date: ",
                  match: "March 31, 2027",
                  after: ".",
                },
              },
            ],
          },
        ],
      },
      outcome: [
        "Shipped the document upload and review workflow at ledgerguard.io.",
        "Reached 90% unit-test coverage on the web application.",
        "Held the boundary between suggested and confirmed contract data across the schema, the API, and the UI rather than only in the interface layer.",
      ],
      lessons: [
        "The review boundary had to exist in the schema and the API before the interface could show it honestly. A label in the UI alone would have been easy to bypass.",
      ],
      nextImprovements: [
        "Add more product-level evidence around exception handling so reviewers can prioritize the highest-risk contracts faster.",
        "Continue refining summary views so incomplete extraction states are easier to scan across larger contract sets.",
      ],
      relatedWriting: [
        "ledgerguard-truth-between-extraction-and-finance",
        "how-i-would-design-a-document-review-workspace",
        "how-i-approach-senior-frontend-architecture",
      ],
      diagrams: [
        {
          section: "problem",
          spec: {
            type: "compare",
            title: "Extraction treated as settled vs kept reviewable",
            caption:
              "A notice-window decision depends on knowing whether a date was extracted or confirmed, so that distinction has to survive every layer.",
            columns: [
              {
                label: "Extraction as final data",
                items: [
                  "Model output lands in the same place as confirmed contract data",
                  "A single loading spinner hides started, partial, and failed extraction",
                  "Users cannot tell whether a date came from a model or a person",
                  "Any distinction lives only in the interface layer",
                ],
              },
              {
                label: "LedgerGuard review boundary",
                items: [
                  "Suggested and confirmed values are stored and rendered differently",
                  "Values cross the boundary only through explicit review",
                  "Source context stays attached to review decisions",
                  "Partial, failed, and review-required are first-class product states",
                  "The boundary holds across the schema, the API, and the UI",
                ],
              },
            ],
          },
        },
      ],
    },
    liveLinks: [{ label: "Live product", href: "https://ledgerguard.io/" }],
    relatedLinks: [],
  },
  {
    id: "tallyfolio",
    slug: "tallyfolio",
    hasDedicatedCaseStudy: true,
    name: "TallyFolio",
    caseStudyTitle: "Independent Personal Finance Product",
    caseStudyMetaTitle: "TallyFolio — Independent Personal Finance Product · Ali Pajand",
    caseStudyMetaDescription:
      "Case study: An independently developed personal finance PWA on Next.js, TypeScript, and Supabase PostgreSQL, with integer money math, per-user data access enforced by row-level security, CSV import review, and tested database policies. Ali Pajand.",
    classification: "independent-product",
    employerContext:
      "Independently developed, manual-first personal finance PWA. No bank connections.",
    cardProblem:
      "I built a personal finance app for people who enter transactions by hand or import CSV files. Imports start as drafts, the database isolates each user’s records, and balances use integer arithmetic.",
    indexOutcome:
      "PostgreSQL isolates each user’s drafts. A client can propose a transaction, and only the account owner can confirm it and change the balance. Database tests cover both boundaries.",
    role: "Founder · Product Engineer · Designer",
    timeframe: "Independent",
    capabilityTags: ["Full-stack product", "Financial correctness", "Privacy boundaries"],
    caseStudy: {
      overview:
        "I built TallyFolio for people who want to track their finances without connecting a bank account. CSV imports create drafts. PostgreSQL keeps each user’s records separate, and the calculations use integer amounts so rounding stays predictable.",
      context:
        "TallyFolio is a manual-first personal finance product built around privacy, deterministic calculations, and everyday workflows that do not depend on bank aggregation. The product needed modern import, reporting, and forecasting UX without losing user control over the data model.",
      problem:
        "Most personal finance apps force users into either bank aggregation or spreadsheets. I wanted a private, manual-first system that could still provide modern product workflows: import review, categorization, subscriptions, cash-flow forecasting, investment contributions, reports, and asset tracking.",
      myRole: [
        "Defined the product strategy, UX, frontend architecture, backend shape, and data model.",
        "Built the authenticated product workflows for imports, reporting, budgets, forecasting, subscriptions, investments, and assets.",
        "Designed the system boundaries around deterministic finance logic, privacy, and optional AI explanations.",
      ],
      constraints: [
        "No bank connections: every transaction arrives by CSV or XLSX import or by hand, so review has to be quick enough to stand in for aggregation.",
        "Deterministic, explainable figures: the same inputs always produce the same totals and forecasts.",
        "Privacy first: one person's data must be unreachable from another account, and raw import files are not kept.",
        "Everyday use on a phone, as an installable PWA rather than a desktop-only tool.",
      ],
      architecture: {
        summary:
          "Every way data enters, a file, a person or an MCP client, lands as something to review; only confirmed rows reach the ledger the domain modules compute from. The second drawing is the access path: pages and MCP clients go through the same readers and the same row-level security.",
        diagrams: [TALLYFOLIO_LIFECYCLE, TALLYFOLIO_ACCESS],
      },
      whatIBuilt: [
        "Dashboard and authenticated home workflows.",
        "CSV import review and transaction management.",
        "Budgets, reports, subscriptions, recurring schedules, and forecast views.",
        "Investments, asset register, and export/settings flows.",
        "An optional MCP endpoint that lets an MCP client the user approves read their figures and propose transactions as drafts.",
        "Settings › Security, which lists every signed-in session and connected MCP client and can end any of them.",
        "Public landing and support pages for the product.",
      ],
      technicalDecisions: [
        {
          decision:
            "Store financial values as integer minor units and keep calculations in pure domain modules.",
          why: "Budgets, forecasts, reports, subscriptions, investments, and assets all needed deterministic results that could be tested and explained.",
          tradeOff:
            "This adds domain-modeling overhead compared with scattering financial math across UI and persistence layers.",
          result:
            "Totals, forecasts, and finance workflows remain deterministic and easier to validate.",
          alternatives: [
            "Floating-point amounts with the math spread across UI and persistence: less modelling up front, but rounding differences and duplicated formulas make totals hard to test or explain.",
          ],
        },
        {
          decision:
            "Make imports manual-first and parse CSV/XLSX files in memory for review rather than persisting raw files.",
          why: "The product needed modern import workflows without giving up user control or widening the privacy surface unnecessarily.",
          tradeOff:
            "Manual review adds friction compared with fully automated ingestion and requires more explicit UI states.",
          result:
            "Import review stays privacy-conscious and gives users a clearer verification step before data becomes product state.",
          alternatives: [
            "Bank aggregation as the baseline: automatic, but it hands the most sensitive data to a third party and makes every account depend on a connection the user does not control.",
            "Keeping uploaded files for reprocessing: easier debugging, but a growing store of sensitive documents.",
          ],
        },
        {
          decision:
            "Keep AI usage optional and constrained to explaining already-computed figures rather than generating new financial advice.",
          why: "Financial trust depends on the product staying explicit about what is deterministic system output versus optional interpretation.",
          tradeOff:
            "This keeps the AI surface narrower and less flashy than broader assistant-style features.",
          result:
            "The product can offer assistance without weakening the boundary around financial correctness.",
          alternatives: [
            "A general assistant that gives financial advice: broader, but it blurs computed figures with generated opinion, which is the boundary the product exists to keep.",
          ],
        },
        {
          decision:
            "Serve MCP clients through the app's own readers and row-level security, and land every transaction a client proposes as a draft.",
          why: "A connected assistant should see exactly the figures the pages show, and nothing it does should reach the ledger without the user.",
          tradeOff:
            "The endpoint is off unless enabled, clients are allowlisted by hand, and every request re-checks the token, a live session, and the access level the user approved, so connecting takes more setup than an API key.",
          result:
            "A figure read over MCP cannot disagree with the same figure on screen, and no MCP call creates a ledger row. Edit and delete levels are built but stay switched off in the database until separately approved.",
          alternatives: [
            "A plain personal API key: quicker to connect, but a long-lived secret with no per-client consent, no allowlist and no tie to a live session.",
          ],
        },
      ],
      uxDecisions: [
        "Used a manual-first import flow instead of requiring bank aggregation so users stay in control of what enters the system.",
        "Gave each MCP connection a consent screen that names the client, the host it returns to, and the access level, with read and propose drafts as the default.",
        "Kept proposed drafts in their own panel on Transactions, flagged when they look like a duplicate, and counted in no total until the user confirms them.",
        "Modeled subscriptions and recurring schedules as first-class workflows so forecasting stays aligned to schedule truth rather than transaction guesswork.",
        "Kept the product mobile/PWA-friendly for everyday use instead of assuming a desktop-only finance workflow.",
        "Separated asset tracking from everyday spending flows so investment and cash workflows do not blur together in the UI.",
      ],
      interfaceEvidence: [
        {
          type: "image",
          src: "/portfolio-media/tallyfolio-dashboard.png",
          width: 2880,
          height: 1800,
          provenance: "Synthetic data",
          alt: "TallyFolio dashboard for one synthetic household, in the dark theme, first screen: an alert bar naming three things that need attention, summary tiles for October spending, income, and net, cash across three accounts, and a 27 November forecast, a cash time rail with a Today marker and October focused, and a year grid of spending by category and month with over-plan cells underlined and estimated November and December columns.",
          captionLead: "Dashboard.",
          captionBody:
            "An alert bar names what needs attention, summary tiles and a cash time line sit above a year grid of spending by category, and the months still ahead are projected. Shown with a synthetic household.",
        },
        {
          type: "image",
          src: "/portfolio-media/tallyfolio-landing.png",
          width: 2880,
          height: 1800,
          provenance: "Synthetic data",
          alt: "TallyFolio landing page in the dark theme, first screen, with synthetic sample data: the headline Your money, on one line of time, a short pitch, Explore the sample timeline and Create account buttons, and a cash chart from August to November 2026 showing 21,827.88 CAD today, a dashed forecast to 23,178.75 on 27 November, a Today marker on Wednesday 28 October, and a scheduled Rent item on 1 November.",
          captionLead: "Landing page.",
          captionBody:
            "The public page explains the product with one cash time line: recorded rows, drafts, and scheduled bills on the same line, with today's balance kept apart from the forecast. Shown with synthetic sample data.",
        },
        {
          type: "image",
          src: "/portfolio-media/tallyfolio-transactions.png",
          width: 2880,
          height: 1800,
          provenance: "Synthetic data",
          alt: "TallyFolio Transactions page in the dark theme, first screen, with synthetic data: filters and a summary of matching rows, a Drafts panel with two pending drafts not counted yet, upcoming subscription charges marked as not counted until recorded, the ledger with a Today line, and an open row detail panel for an uncategorized 63.18 CAD Visa order showing what it counts toward, what it is excluded from, its CSV import source, and similar rows.",
          captionLead: "Transaction details.",
          captionBody:
            "Opening a row shows how it counts: which totals it lands in, which it is left out of until categorized, where it came from, and similar rows from the same merchant. Shown with synthetic data.",
        },
        {
          type: "image",
          src: "/portfolio-media/tallyfolio-drafts.png",
          layout: "side",
          width: 780,
          height: 1240,
          provenance: "Synthetic data",
          alt: "TallyFolio Transactions screen at phone width in the dark theme, with synthetic data: a Drafts panel holding two proposed transactions, not counted yet, each with Confirm and Dismiss, one flagged as a possible duplicate of a Visa row, above the day's ledger rows.",
          captionLead: "Drafts from a connected client.",
          captionBody:
            "Drafts an MCP client proposes wait above the ledger and count nowhere until confirmed. Shown with synthetic data.",
        },
      ],
      considerations: [
        {
          area: "security",
          text: "Per-user isolation lives in PostgreSQL row-level security, and pgTAP suites check that one user cannot read or change another user’s rows.",
        },
        {
          area: "security",
          text: "The MCP endpoint is off unless enabled, clients are allowlisted by hand, and every request re-checks the token, a live session and the approved access level. Edit and delete levels stay switched off in the database.",
        },
        {
          area: "privacy",
          text: "CSV and XLSX imports are parsed in memory for review; the raw files are not persisted.",
        },
      ],
      testingStrategy: [
        "pgTAP suites for row-level security isolation between users, constraints, and atomic database functions.",
        "Vitest unit tests and Playwright end-to-end checks.",
        "All of it runs in CI against a local Supabase stack.",
      ],
      outcome: [
        "Shipped a live full-stack finance product with privacy-conscious workflows and authenticated, per-user data access.",
        "Backed the data boundary with database tests: pgTAP suites check row-level security isolation between users, constraints, and atomic database functions, and run in CI against a local Supabase stack alongside Vitest unit tests and Playwright end-to-end checks.",
        "Established deterministic finance logic across budgets, reports, forecasts, subscriptions, investments, and asset tracking.",
        "Created modern import and review workflows without depending on bank aggregation as the product baseline.",
        "Built an optional MCP endpoint, off by default, through which an approved assistant reads the same figures as the app and proposes transactions only as drafts.",
      ],
      nextImprovements: [
        "Expand more product-level evidence around forecast edge cases, import recovery, and mobile-specific workflow detail.",
        "Continue refining the boundary between deterministic finance output and optional AI explanations as the product grows.",
      ],
      diagrams: [
        {
          section: "context",
          spec: {
            type: "layers",
            title: "Where deterministic finance logic ends and AI begins",
            caption:
              "AI only explains figures the domain layer has already computed, so financial correctness never depends on model output.",
            layers: [
              {
                label: "PWA product workflows",
                detail:
                  "Dashboard, imports, budgets, reports, forecasts, subscriptions, investments, and assets, built for everyday mobile use.",
              },
              {
                label: "Optional AI explanations",
                detail:
                  "Constrained to explaining already-computed figures, never generating new financial advice.",
              },
              {
                label: "Optional MCP endpoint",
                detail:
                  "Approved clients read through the same readers and row-level security as the pages; new transactions arrive only as drafts.",
              },
              {
                label: "Pure finance domain modules",
                detail:
                  "Budgets, forecasts, reports, subscriptions, investments, and assets calculated deterministically and testably.",
              },
              {
                label: "Integer minor-unit storage",
                detail:
                  "Financial values are stored as integer minor units rather than scattered across UI and persistence math.",
              },
            ],
          },
        },
        {
          section: "problem",
          spec: {
            type: "compare",
            title: "Bank aggregation, spreadsheets, and a manual-first product",
            caption:
              "TallyFolio is the third option: manual-first and private, with modern product workflows built in.",
            columns: [
              {
                label: "Bank aggregation",
                items: [
                  "Requires handing over bank credentials",
                  "Product workflows depend on aggregation as the baseline",
                ],
              },
              {
                label: "Spreadsheets",
                items: [
                  "Manual and private, without bank aggregation",
                  "Leaves out the modern product workflows people expect",
                ],
              },
              {
                label: "Manual-first TallyFolio",
                items: [
                  "No bank credentials required",
                  "CSV import review before data becomes product state",
                  "Subscriptions and recurring schedules drive the forecast",
                  "Deterministic totals across budgets, reports, investments, and assets",
                ],
              },
            ],
          },
        },
      ],
    },
    liveLinks: [{ label: "Live product", href: "https://tallyfolio.com" }],
    relatedLinks: [],
  },
  {
    id: "alwaysgeeky",
    slug: "alwaysgeeky",
    hasDedicatedCaseStudy: true,
    name: "AlwaysGeeky Games",
    caseStudyTitle: "Shared Frontend Architecture",
    caseStudyMetaTitle: "AlwaysGeeky Games — Shared Frontend Architecture · Ali Pajand",
    caseStudyMetaDescription:
      "Case study: Owning a shared React and TypeScript component library across four product surfaces, with component APIs, Storybook conventions, adoption support, accessibility standards, and CI checks. Senior Frontend Engineer — Ali Pajand.",
    classification: "employment",
    employerContext:
      "Shared component library, frontend conventions, and product workflows across four product surfaces.",
    cardProblem:
      "Owned a React and TypeScript component library used across four product surfaces. Built shared component APIs, documented conventions, supported adoption across engineering teams, and maintained quality through code review, accessibility standards, and CI checks.",
    indexOutcome:
      "Marketplace, sign-in, product and account screens shipped on one React library with shared Storybook examples and CI checks.",
    role: "Senior Frontend Engineer",
    timeframe: "2024–2026",
    capabilityTags: ["React", "Next.js", "TypeScript", "Storybook", "GraphQL", "Accessibility"],
    caseStudy: {
      overview:
        "At AlwaysGeeky Games, I owned a shared React and TypeScript component library used across four product surfaces. I defined component APIs, documented conventions in Storybook, supported migrations and adoption with other engineers, and reinforced accessibility and code-quality standards through reviews and CI. I also delivered product features across marketplace, account, and authentication workflows.",
      context:
        "The surfaces included a marketplace, authentication, product, and account experiences, all in Next.js on top of the shared library, documented in Storybook and integrated over GraphQL. Alongside the product work, we ran an AI-assisted development workflow using Cursor with MCP tooling, so the same lint, type, and test signals engineers saw in CI were available in the editor.",
      problem:
        "Marketplace and account flows drift into one-off implementations the moment speed beats shared contracts. Four surfaces multiply that: the same empty state gets invented four times, accessibility gets handled well in one and forgotten in the others, and nobody notices until the library and the products disagree.",
      myRole: [
        "Owned the React and TypeScript component library used across all four surfaces.",
        "Established the frontend conventions the surfaces were built to: component API shape, accessibility expectations, TypeScript rules, and what reviewers were expected to push back on.",
        "Evolved the Storybook documentation so components were discoverable enough that reuse was the easier path.",
        "Wrote proposals for component API changes and paired with the engineers migrating each surface.",
        "Mentored engineers on component API design, accessibility, and TypeScript patterns through pairing and code review.",
        "Built Next.js marketplace and sign-in flows against GraphQL and .NET services, including expired sessions and failed requests.",
        "Worked on the Cursor and MCP setup so editor feedback lined up with the checks CI already ran.",
      ],
      constraints: [
        "Four surfaces, marketplace, authentication, product and account, on one library, so every API change multiplied.",
        "Product features shipped alongside the library work, and a one-off screen was always the faster option.",
        "Review attention was the scarcest resource on the team, so conventions could not depend on reviewers remembering them.",
      ],
      architecture: {
        summary:
          "Conceptual only: how the surfaces, the shared library, its tokens and documentation, and the CI gates relate, and the ownership loop that kept the library in use.",
        diagrams: [ALWAYSGEEKY_SYSTEM, ALWAYSGEEKY_OWNERSHIP],
      },
      whatIBuilt: [
        "Shared React and TypeScript components used across the marketplace and account surfaces.",
        "Storybook documentation covering component usage and the states each one is responsible for.",
        "Workflow UI for catalog browsing, login, and account-access states.",
        "CI quality gates that held the library and the product surfaces to the same baseline.",
      ],
      technicalDecisions: [
        {
          decision:
            "Treat component APIs as the contract, and Storybook as where that contract is written down, rather than as documentation produced after the fact.",
          why: "A component used on four surfaces is an interface other engineers depend on. If its states and escape hatches aren't explicit, each surface fills the gaps differently.",
          tradeOff:
            "Codifying a pattern is slower than writing the screen in front of you, and every component gains maintenance weight.",
          result:
            "The library stayed close to the surfaces it was meant to serve instead of becoming a parallel set of components nobody reached for.",
          alternatives: [
            "Documenting components after they ship: cheaper at first, but each surface fills undocumented states its own way and the library drifts from the products.",
          ],
        },
        {
          decision:
            "Put the design-system baseline behind CI gates instead of relying on reviewers to remember it.",
          why: "Conventions that only live in people's heads decay as soon as the team is busy, and review attention is the scarcest thing on a small frontend team.",
          tradeOff:
            "Gates add friction on individual screens, and a gate that fires too often gets routed around.",
          result:
            "Standards work stayed enforceable rather than aspirational, and review time went to design decisions instead of catching lint-level drift.",
          alternatives: [
            "Relying on reviewers to hold the baseline: no tooling cost, but conventions decay as soon as the team is busy.",
          ],
        },
        {
          decision:
            "Wire the AI-assisted workflow through MCP tooling that runs the same lint, type, and test commands as CI.",
          why: "Editor-level AI assistance is only useful if its feedback matches what will actually block the pull request.",
          tradeOff:
            "Maintaining the tooling is real work, and it only pays off if the underlying scripts stay the single source of truth.",
          result:
            "Assisted development stayed anchored to the project's real quality signals instead of to a model's guess about them.",
          alternatives: [
            "Editor AI without access to the project's checks: no setup, but its feedback reflects a model's guess about the rules rather than what blocks the pull request.",
          ],
        },
      ],
      uxDecisions: [
        "Kept loading, empty, and error states consistent across product surfaces instead of letting each workflow invent its own patterns.",
        "Used accessibility improvements such as semantic structure, keyboard support, and clearer state messaging where the product surfaces required it.",
        "Treated authentication and recovery UI as part of the same system as the main marketplace experience.",
      ],
      interfaceEvidence: [
        {
          type: "image",
          src: "/portfolio-media/alwaysgeeky-marketplace.png",
          width: 3456,
          height: 2234,
          trimTop: 67,
          alt: "AlwaysGeeky Games marketplace interface using shared design-system components.",
          captionLead: "Marketplace.",
          captionBody:
            "Catalog browsing and calls to action sit on top of reusable UI patterns rather than page-specific one-offs.",
        },
        {
          type: "image",
          src: "/portfolio-media/alwaysgeeky-login.png",
          host: "login.voxies.io",
          layout: "side",
          width: 3456,
          height: 2234,
          trimTop: 67,
          alt: "AlwaysGeeky Games login flow using shared form and recovery patterns.",
          captionLead: "Authentication.",
          captionBody:
            "Login and recovery states follow the same component rules as the broader product UI.",
        },
      ],
      considerations: [
        {
          area: "accessibility",
          text: "Accessibility was part of the component conventions reviewers held the surfaces to: semantic structure, keyboard support and clear state messaging.",
        },
      ],
      testingStrategy: [
        "Used the same lint, type and test checks across the component library and its consumers.",
        "The same commands ran in the editor through MCP tooling, so assisted changes met the checks before review.",
      ],
      outcome: [
        "A component baseline four product surfaces were built on, with the conventions and gates that kept them aligned.",
        "Closer agreement between Storybook documentation, shipped UI, and what CI actually enforced.",
        "Better accessibility, responsive behaviour, API integration, and testing standards across the surfaces, plus an AI-assisted workflow tied to the project's real checks.",
      ],
      nextImprovements: [
        "Expand product-level regression coverage around key marketplace paths so system-level changes are easier to validate.",
        "Document more workflow-specific usage guidance inside Storybook as the shared system grows.",
      ],
      relatedWriting: ["design-systems-that-stick", "why-i-automate-code-review-with-mcp"],
      diagrams: [
        {
          section: "problem",
          spec: {
            type: "compare",
            title: "Per-surface one-offs vs a shared contract",
            caption:
              "Four surfaces multiply every inconsistency, so the shared contract has to be easier to use than writing a one-off.",
            columns: [
              {
                label: "One-offs per surface",
                items: [
                  "The same empty state gets invented four times",
                  "Accessibility handled well in one surface and forgotten in the others",
                  "The library and the products disagree before anyone notices",
                  "Conventions live only in reviewers' heads",
                ],
              },
              {
                label: "Shared library with gates",
                items: [
                  "Loading, empty, and error states defined once and reused",
                  "Accessibility defaults built into shared components",
                  "Storybook documents each component's states and API",
                  "CI gates enforce the baseline instead of reviewer memory",
                ],
              },
            ],
          },
        },
        {
          section: "technical-decisions",
          spec: {
            type: "flow",
            title: "The same checks from editor to merge",
            caption:
              "Assisted development is only useful when its feedback matches what will actually block the pull request.",
            steps: [
              {
                label: "Build in editor",
                detail: "Engineers work against the shared library with Cursor and MCP tooling.",
              },
              {
                label: "Editor checks",
                detail: "MCP tooling runs the same lint, type, and test commands CI runs.",
              },
              {
                label: "CI quality gates",
                detail: "The same scripts block the pull request when the baseline breaks.",
              },
              {
                label: "Code review",
                detail:
                  "With lint-level drift already caught, review time goes to design decisions.",
              },
            ],
            loop: "The underlying scripts stay the single source of truth, so editor feedback and CI cannot drift apart.",
          },
        },
      ],
    },
    liveLinks: [
      { label: "Marketplace", href: "https://market.voxies.io" },
      { label: "Login", href: "https://login.voxies.io/" },
    ],
    relatedLinks: [],
  },
  {
    id: "emplifi",
    slug: "emplifi",
    hasDedicatedCaseStudy: true,
    name: "Emplifi",
    caseStudyTitle: "Enterprise Analytics & Performance",
    caseStudyMetaTitle: "Emplifi — Enterprise Analytics & Performance · Ali Pajand",
    caseStudyMetaDescription:
      "Case study: React, TypeScript, and D3.js enterprise analytics dashboards on shared accessible components, with rendering cost profiled and reduced on lower-powered mobile webviews. Senior Frontend Engineer — Ali Pajand.",
    classification: "employment",
    employerContext: "Enterprise analytics dashboards with dense data views and embedded contexts.",
    cardProblem:
      "Developed React and TypeScript analytics interfaces with D3.js for desktop and embedded environments. Profiled the mobile-webview path to cut unnecessary re-renders and chart-update paint cost on lower-powered devices, alongside reusable accessible components and engineering mentorship.",
    indexOutcome:
      "Cut redundant React renders and reduced chart painting in mobile webviews while keeping the full dataset on screen.",
    role: "Senior Frontend Engineer",
    timeframe: "2022–2023",
    capabilityTags: [
      "React",
      "TypeScript",
      "D3.js",
      "Design systems",
      "Performance",
      "Accessibility",
      "Sentry",
    ],
    caseStudy: {
      overview:
        "At Emplifi, I developed data-intensive React and TypeScript dashboards using D3.js across desktop, embedded, and mobile-webview contexts. I investigated rendering bottlenecks, improved chart-update performance on constrained devices, built reusable accessible components, and mentored engineers through the company's formal mentoring program.",
      context:
        "The dashboards were React, TypeScript, D3.js, and GSAP, shipped to standard browsers and to embedded mobile webviews. The webviews were the constraint that mattered: they surfaced animation and layout cost that desktop testing never showed.",
      problem:
        "Dense analytics degrade quietly. Interaction cost, layout pressure, and host constraints each look tolerable on their own, and then a customer opens the dashboard in a webview on a mid-range phone and the charts stop being usable. Cutting the data down would have solved the symptom and broken the product.",
      myRole: [
        "Built dashboard modules in React, TypeScript, and D3.js.",
        "Profiled and reduced rendering cost in dense views, focusing on the embedded webview path where problems showed up first.",
        "Built and documented accessible components that other engineers could reuse across dashboards.",
        "Used Sentry and Hotjar to understand how the dashboards behaved after release rather than only in local testing.",
        "Deployed a React app on Amazon S3 behind CloudFront and automated releases with GitHub Actions. I configured HTTPS and caching for the deployed site.",
        "Mentored one to two engineers through Emplifi’s formal program. We profiled real dashboard tickets together until they could bring their own diagnosis and proposed fix to review.",
      ],
      constraints: [
        "Embedded mobile webviews on mid-range phones, where animation and layout cost showed up long before desktop testing caught it.",
        "Dense data had to stay: cutting what the charts showed would have fixed the symptom and broken the product.",
        "Chart rendering (D3.js, GSAP) and React composition had to be tuned without one undoing the other.",
      ],
      architecture: {
        summary:
          "Conceptual: where React composition ends and D3.js chart work begins inside a dashboard module, and the profiling loop used on the webview path.",
        diagrams: [EMPLIFI_RENDERING, EMPLIFI_METHOD],
      },
      whatIBuilt: [
        "Metric-heavy dashboard modules with chart interactions and the UI around them.",
        "Shared, accessible UI components and the usage documentation around them, so dashboard work started from an existing baseline instead of from scratch.",
        "Responsive behaviour tuned separately for desktop and embedded mobile webview contexts.",
        "GSAP motion used where it helped people keep their place in the data, not as decoration.",
      ],
      technicalDecisions: [
        {
          decision:
            "Use D3.js for chart behavior and React for surrounding product composition rather than trying to collapse the whole dashboard into a single abstraction.",
          why: "The product needed both tailored data visualization behavior and maintainable UI composition around it.",
          tradeOff:
            "This requires careful coordination between chart rendering and the broader React surface.",
          result:
            "The team could tune chart-specific behavior without losing control of the surrounding dashboard UI.",
          alternatives: [
            "One abstraction for the whole dashboard, all React or all D3.js: simpler to explain, but it gives up either tailored chart behaviour or maintainable composition.",
          ],
        },
        {
          decision:
            "Work on rendering performance specifically for embedded and mobile webview paths instead of assuming desktop behavior would translate well.",
          why: "Those contexts expose animation and layout problems earlier than standard desktop testing does.",
          tradeOff:
            "Host-specific tuning adds more QA complexity and more edge conditions to account for.",
          result:
            "Dashboard modules stayed more usable in constrained contexts where performance issues would otherwise surface first.",
          alternatives: [
            "Assuming desktop results would carry over: less QA work, but the webview path is where the problems surfaced first.",
            "Reducing data density instead: faster, but it removes what customers opened the dashboards for.",
          ],
        },
      ],
      uxDecisions: [
        "Treated readability and interaction pacing as part of performance work, not as separate concerns.",
        "Used production monitoring with Sentry and Hotjar to understand how dense dashboard UI behaved after release.",
        "Made motion serve orientation and hierarchy rather than decorative movement.",
      ],
      considerations: [
        {
          area: "accessibility",
          text: "The shared UI components were built to be accessible and documented, so dashboard modules started from that baseline rather than each solving it again.",
        },
      ],
      testingStrategy: [
        "Profiled the embedded mobile-webview path before and after each change, rather than relying on desktop testing.",
        "Watched post-release behaviour with Sentry and Hotjar, not only local runs.",
      ],
      outcome: [
        {
          text: "Cut unnecessary re-renders and chart-update paint cost on lower-powered devices by about 80%, from profiling the embedded mobile-webview path before and after the change.",
          evidence: {
            kind: "reported",
            source:
              "Profiling during the engagement, 2022–2023. There is no public report of the measurement.",
          },
        },
        "Left behind reusable accessible components and documentation that colleagues credited with helping the team ship faster.",
        "Left behind patterns for balancing chart interaction against readability in dense product surfaces.",
        "Kept performance work anchored to the environments the dashboards actually ran in.",
      ],
      interfaceEvidenceIntro:
        "Beyond the chart-heavy dashboards, these are the product areas I worked across as a frontend engineer. The screenshots show the current product, which has gained AI features since I left.",
      interfaceEvidence: [
        {
          type: "image",
          src: "/portfolio-media/emplifi-content-performance.png",
          width: 2388,
          height: 1386,
          provenance: "Current product",
          alt: "Emplifi Unified Analytics showing the Content performance report: a sidebar of reporting sections, filters for profile, date range and interval, and bar charts comparing engagement by post format and the media types used on Facebook and Instagram, with an onboarding tour step open over the charts.",
          captionLead: "Unified Analytics.",
          captionBody:
            "The Content performance report compares post formats and media types across networks, here with an onboarding tour step open. Screenshot of the current product.",
        },
        {
          type: "image",
          src: "/portfolio-media/emplifi-community.png",
          layout: "side",
          width: 768,
          height: 768,
          provenance: "Current product",
          alt: "Emplifi Community inbox with a direct message and a comment from Instagram, each with assign, note and resolve actions and an urgency label, an AI reply assistant menu for changing the tone and length of a reply, and a tooltip explaining an AI priority score.",
          captionLead: "One inbox for conversations.",
          captionBody:
            "High-volume DMs, comments and mentions in one place, so a team can see what needs a reply first. Emplifi Community today; the AI reply assistant and priority scores came after my time.",
        },
        {
          type: "image",
          src: "/portfolio-media/emplifi-listening.png",
          layout: "side",
          width: 768,
          height: 768,
          provenance: "Current product",
          alt: "Emplifi social listening dashboard for a sample brand, with icons for X, Instagram, Facebook, TikTok, YouTube and Reddit, an AI query highlights panel summarising discussion topics, a mention count card, a negative comment with reply and mark-as-done actions, and a spike alert listing the users notified.",
          captionLead: "Listening across networks.",
          captionBody:
            "Monitoring what people say about a brand across social networks, and picking out the mentions that need a response. Emplifi Listening today; the AI query highlights came after my time.",
        },
        {
          type: "image",
          src: "/portfolio-media/emplifi-cross-platform.png",
          layout: "side",
          width: 768,
          height: 768,
          provenance: "Current product",
          alt: "Emplifi Unified Analytics cross-platform overview with tabs for profile comparison and campaigns, a follower count card, a prompt box for generating charts with AI, a monthly content trend bar chart comparing two networks, and an AI insights panel.",
          captionLead: "Cross-platform analytics.",
          captionBody:
            "Comparing performance across platforms and profiles in one report instead of one network at a time. Emplifi Unified Analytics today; the AI chart prompts and insights came after my time.",
        },
      ],
      nextImprovements: [
        "Document clearer motion and rendering budgets so new modules inherit the same constraints more consistently.",
        "Capture more product-specific evidence around embedded edge cases as part of the portfolio narrative.",
      ],
      diagrams: [
        {
          section: "problem",
          spec: {
            type: "compare",
            title: "Cutting the data vs cutting the rendering cost",
            caption:
              "Reducing what the dashboard shows would have fixed the symptom and broken the product, so the cost had to come out of rendering instead.",
            columns: [
              {
                label: "Reduce what the dashboard shows",
                items: [
                  "Makes charts usable again on lower-powered devices",
                  "Removes the dense data the product exists to show",
                  "Leaves interaction and layout cost unexamined",
                ],
              },
              {
                label: "Reduce what rendering costs",
                items: [
                  "Keeps dense views intact",
                  "Targets unnecessary re-renders and chart-update paint work",
                  "Tunes desktop and embedded webview contexts separately",
                  "Treats readability and interaction pacing as part of performance",
                ],
              },
            ],
          },
        },
      ],
    },
    liveLinks: [{ label: "Company website", href: "https://emplifi.io" }],
    relatedLinks: [],
  },
  {
    id: "controltech",
    slug: "controltech",
    hasDedicatedCaseStudy: true,
    name: "ControlTech",
    caseStudyTitle: "Startup Studio Frontend Delivery",
    caseStudyMetaTitle: "ControlTech — Startup Studio Frontend Delivery · Ali Pajand",
    caseStudyMetaDescription:
      "Case study: Multi-product frontend delivery across early-stage SaaS products. PWAs, workflow-heavy interfaces, Playwright/Cypress/Jest test automation, CI/CD. Frontend Engineer — Ali Pajand.",
    classification: "employment",
    employerContext:
      "Frontend delivery across early-stage SaaS products, dashboards, and workflow-heavy tools.",
    cardProblem:
      "Four years across multiple early-stage SaaS products, dashboards, and PWAs, taken from MVP to production. Workflow-heavy interfaces built around multi-step processes, validation, async state, API integration, and the Playwright, Cypress, and Jest coverage that made repeated releases survivable.",
    indexOutcome:
      "Shipped PWAs and dashboards from MVP to production with automated tests for the workflows each release depended on.",
    role: "Frontend Engineer",
    timeframe: "2018–2022",
    capabilityTags: ["React", "TypeScript", "PWA", "Testing", "CI/CD"],
    caseStudy: {
      overview:
        "At ControlTech I built interfaces for several early-stage products. A recurring problem was a multi-step form on an unreliable connection. I worked out the API behaviour with backend engineers and wrote browser tests for the flows we depended on at release.",
      context:
        "The products differed, but the constraints repeated: small teams, moving scope, unreliable networks in the field, and release cycles short enough that a regression in a core flow was expensive within days. I worked across the frontend/backend boundary where API integration required it.",
      problem:
        "Early-stage products accumulate fragile UI because everyone is moving fast and the requirements keep changing underneath them. Without reusable patterns and automated checks, workflow-heavy interfaces get harder to ship every release, and eventually nobody trusts a deploy without manually walking the flows.",
      myRole: [
        "Frontend implementation, workflow design, and release quality across several products.",
        "Built PWAs, dashboards, and form-heavy interfaces from MVP through production, often with little spec to start from.",
        "Added the test automation and CI/CD checks that covered core workflows.",
      ],
      whatIBuilt: [
        "Built multi-step forms with validation and recovery from failed requests.",
        "PWAs for products that had to keep working on unreliable connections.",
        "Automated coverage of the critical paths with Jest, React Testing Library, Playwright, and Cypress.",
        "API integrations, and the reusable frontend patterns that carried between products.",
      ],
      technicalDecisions: [
        {
          decision:
            "Invest in reusable patterns and validation early instead of treating them as cleanup for later startup phases.",
          why: "Fast-moving products need guardrails before the complexity compounds across multiple releases.",
          tradeOff: "Building those foundations takes time away from short-term feature work.",
          result:
            "Core workflows stayed easier to ship repeatedly without depending only on manual verification.",
          alternatives: [
            "Leaving patterns and validation as cleanup for a later phase: more features early, but complexity compounds across releases and the cleanup rarely arrives.",
          ],
        },
        {
          decision:
            "Use CI/CD quality checks to support release cadence instead of relying on ad-hoc final verification.",
          why: "Workflow regressions are expensive when multiple products are shipping under small-team conditions.",
          tradeOff:
            "Automation setup adds maintenance and sometimes slows down rapid iteration in the short term.",
          result:
            "The delivery process had more consistent quality signals around primary product paths.",
          alternatives: [
            "Manual verification before each release: no setup cost, but the effort grows with every product and flow, and regressions slip through under time pressure.",
          ],
        },
      ],
      uxDecisions: [
        "Treated validation, retries, and async state handling as core interaction design concerns.",
        "Designed flows that remain readable under slow-network or unstable conditions instead of assuming ideal connectivity.",
        "Prioritized predictable workflows over visually clever one-off implementations.",
      ],
      outcome: [
        "Shipped frontend work across multiple early-stage products, MVP through production.",
        "Raised the testing and release-quality baseline on workflow-heavy interfaces.",
        "Built the breadth that later turned into end-to-end product ownership.",
      ],
      nextImprovements: [
        "Capture more project-specific examples so individual product engagements can be represented separately in the portfolio.",
        "Extend the evidence set with more screenshots or implementation artifacts where public sharing is possible.",
      ],
      diagrams: [
        {
          section: "problem",
          spec: {
            type: "compare",
            title: "Shipping fast without guardrails vs building them early",
            caption:
              "Guardrails cost feature time up front, but without them every release of a workflow-heavy product gets harder to trust.",
            columns: [
              {
                label: "Guardrails as later cleanup",
                items: [
                  "Fragile UI accumulates as requirements change underneath it",
                  "Workflow-heavy interfaces get harder to ship every release",
                  "Nobody trusts a deploy without manually walking the flows",
                  "Each product rebuilds the same patterns",
                ],
              },
              {
                label: "Guardrails from the start",
                items: [
                  "Reusable patterns and validation invested in early",
                  "Critical paths covered by Jest, React Testing Library, Playwright, and Cypress",
                  "CI/CD checks around primary product paths",
                  "Frontend patterns carried between products",
                ],
              },
            ],
          },
        },
        {
          section: "technical-decisions",
          spec: {
            type: "flow",
            title: "Release path for workflow-heavy products",
            caption:
              "Automated checks at each stage replaced ad-hoc final verification, which is what made repeated releases survivable.",
            steps: [
              {
                label: "Reusable patterns",
                detail:
                  "Build workflows on shared validation, multi-step, and async-state patterns.",
              },
              {
                label: "Component tests",
                detail: "Jest and React Testing Library cover component and workflow behavior.",
              },
              {
                label: "End-to-end tests",
                detail: "Playwright and Cypress cover the critical paths through core workflows.",
              },
              {
                label: "CI/CD checks",
                detail:
                  "Quality checks run in the pipeline instead of relying on manual verification.",
              },
              {
                label: "Release",
                detail: "Ship with consistent quality signals around primary product paths.",
              },
            ],
          },
        },
      ],
    },
    liveLinks: [{ label: "Company website", href: "https://ctrltech.org" }],
    relatedLinks: [],
  },
  {
    id: "ci-kit",
    slug: "ci-kit",
    hasDedicatedCaseStudy: true,
    name: "ci-kit",
    caseStudyTitle: "Change-Aware CI That Fails Closed",
    caseStudyMetaTitle: "ci-kit — Change-Aware CI That Fails Closed · Ali Pajand",
    caseStudyMetaDescription:
      "Case study: ci-kit plans which GitHub Actions jobs a pull request needs from what it affects, runs everything when it can't decide, and fails one required check unless every planned job succeeded. Release 1.7.0, its security advisories, and an interactive planner simulation.",
    classification: "open-source",
    employerContext:
      "Open-source change-aware CI for GitHub Actions, which I design, build and maintain.",
    cardProblem:
      "Running every CI job on every pull request wastes job-minutes, but skipping jobs is risky: GitHub counts a skipped required job as passing. ci-kit plans jobs from the components a change affects, runs everything when it can't decide, and fails one required check, CI result, unless every job the plan needed succeeded.",
    indexOutcome:
      "Published signed releases and reproducible builds. Each of the three published security advisories links to a fix and regression tests.",
    role: "Maintainer",
    timeframe: "2026–Present",
    capabilityTags: [
      "GitHub Actions",
      "JavaScript",
      "Node.js",
      "CI/CD",
      "Supply-chain safety",
      "Developer Experience",
    ],
    caseStudy: {
      overview:
        "ci-kit is change-aware CI for GitHub Actions. It decides which jobs a pull request needs from what the change affects, then one required check, CI result, fails unless every job the plan needed succeeded. I design, build, release and maintain it. This case study describes release 1.7.0, published on December 5, 2026, and keeps what is released apart from what is planned.",
      context:
        "In a repository with several apps and shared packages, running every job on every pull request spends most of its job-minutes testing code the change could not have touched. A documentation fix waits on the database checks; a change to one app runs the others' suites. Path filters are the usual answer, and each one is a rule somebody has to keep in step with how the code actually depends on itself.",
      problem:
        "Skipping jobs moves the risk from cost to verification. GitHub counts a skipped required job as passing, so a job skipped by a wrong if: condition, a stale path filter, or a pull request that edits the rules that judge it looks the same as a job that genuinely wasn't needed. Unless something checks that every skipped job was allowed to skip, the required check stops meaning that the change was verified.",
      myRole: [
        "Sole maintainer: design, implementation, tests, documentation, releases and security response.",
        "Built the planner, the judge, six GitHub Actions, the CLI, the workflow linter and its rule set, and the release pipeline.",
        "Wrote and published three security advisories against my own releases, each with a fix and regression tests.",
      ],
      constraints: [
        "The pull request author controls the checkout: source, manifests, the config file, and the workflow file unless review or a required workflow covers it. Anything read from the change is untrusted.",
        "When the planner can't decide, it must run more jobs, never fewer. No option may let a required job be missing and still pass.",
        "No runtime dependencies in the core, and no language model in normal CI operation.",
        "1.x stays compatible: action paths, inputs, outputs, the config format and the CLI keep working, and anything that changes an outcome is opt-in until 2.0.",
      ],
      architecture: {
        summary:
          "Four steps on every pull request. The plan reads the change and the policy and decides which jobs run; the jobs run or skip; CI result judges every job against the plan; and, optionally, the protected verifier judges the finished run again from the default branch.",
        diagrams: [CI_KIT_PIPELINE],
      },
      simulation: "ci-planner",
      whatIBuilt: [
        "Dependency-aware planning. Each changed file maps to the workspace or component that owns it, by longest match, and the plan follows everything that depends on it, transitively and across ecosystems. Adapters read Node.js, Python, Go, Rust, JVM, .NET, Ruby, Docker and Terraform/OpenTofu manifests.",
        "A conservative fallback. A broken config, a failed plan, an unreadable manifest or a change the planner can't place plans every job.",
        "A fail-closed judge. CI result passes a skipped job only when the plan didn't need it, and requires every job when there is no usable plan.",
        "Trusted policy. With config-source: base, a pull request is planned and judged by its base branch's config, and plan evidence lets the judge check, or recompute, the plan it was given.",
        "A workflow linter, ci-kit lint, that checks workflows against a written rule set, so the wiring CI result depends on is reviewed rather than assumed.",
        "A protected verifier that runs from the default branch after CI and judges the run through the API, outside the pull request's own workflow.",
      ],
      technicalDecisions: [
        {
          decision: "Fail closed: whatever the planner can't decide, it runs.",
          why: "A plan that skips too much is invisible, because the skipped jobs read as passing. A plan that runs too much only costs job-minutes.",
          tradeOff:
            "A change to a file no component owns, or a manifest the planner can't read, runs the whole suite.",
          result:
            "Every failure mode of the planner costs time, not coverage, and the release notes list each change that can make a plan run more.",
          alternatives: [
            "Treat an unknown file as affecting nothing: cheaper on average, and it turns every gap in the component map into a silently skipped job.",
          ],
        },
        {
          decision: "Judge every job against the plan in one required check, CI result.",
          why: "Requiring each job separately can't work when jobs skip by design, since a skipped check passes. One judge that knows the plan can tell an allowed skip from a mistaken one.",
          tradeOff:
            "The judge runs inside the pull request's own workflow, so it is only as trusted as that workflow file. The docs say so and name what has to sit outside it: code-owner review of the policy files, a required workflow, or the protected verifier.",
          result: "A job skipped by mistake fails CI result instead of passing as not needed.",
        },
        {
          decision:
            "Remove remerge mode instead of patching it, after its advisory (GHSA-6w26-j475-gv7x).",
          why: "remerge skipped every job when a head re-merged an earlier head that had passed. The earlier run couldn't establish what it had verified: it may have run under a different workflow, config or base, and the merge candidate itself never ran.",
          tradeOff:
            "Repositories that relied on it run their planned jobs on every re-merge again.",
          result:
            "Since 1.3.2 the plan never produces remerge, and CI result rejects a remerge plan, requiring every job.",
          alternatives: [
            "Tighten the conditions under which an earlier run counts: still an optimization that can't prove what it verified.",
          ],
        },
        {
          decision:
            "Read the policy from the base branch, and plan from the base graph as well as the checkout.",
          why: "A pull request that can edit its own config or manifests can choose which of its jobs run. The first advisory (GHSA-22rh-jppg-7h4h) was exactly that: renaming a workspace's package could move a change out of every job's reach.",
          tradeOff:
            "The plan needs the base commit in the clone and reads manifests twice; a base it can't read fails the plan, so every job runs.",
          result:
            "A pull request's own manifests can only add to a change's impact, never remove from it.",
        },
      ],
      uxDecisions: [
        "Every plan prints a mode and a reason, so a reviewer can see why a job ran or skipped without reading the planner.",
        "CI result's job summary says why the run is in the state the judge found and what to do about it, one item per finding.",
        "ci-kit explain <path> plans a single path as if a pull request changed only it, so a maintainer can check the component map before relying on it.",
        "Each guarantee's limits are written next to it: the README, the trust model and the release notes say what each check proves and what it doesn't.",
      ],
      considerations: [
        {
          area: "security",
          text: "The protected verifier judges GitHub's record of the run from the default branch, where a pull request can't edit it. In 1.7.0 it is implemented and not independently trusted until it is set up with its own GitHub App as documented; ci-kit's own repository doesn't require it, and its component-graph reconstruction is off, so with ecosystem components configured it requires every job.",
        },
        {
          area: "security",
          text: "Run evidence, added in 1.7.0, is consistency, not authentication: ci-kit verify-evidence says a saved verdict is intact and matches what you check it against, not who wrote it. Only an attestation over the file says that.",
        },
      ],
      advisories: [
        {
          id: "GHSA-22rh-jppg-7h4h",
          title:
            "A pull request's own package manifests could make the plan skip a workspace's jobs",
          severity: "high",
          published: "2026-11-28",
          affected: "1.0.0 to 1.3.0",
          fixedIn: "1.3.1",
          issueClass: "CWE-807, reliance on untrusted inputs in a security decision",
          impact:
            "The plan read the workspace graph only from the pull request's checkout, so a changed manifest could leave a source change owned by a workspace no job selects. CI result then passed without the tests that should have run. A maintainer still had to merge the pull request.",
          fix: "On a pull request the plan also reads the workspace graph at the base commit, and owners and dependents from both graphs count. A base it can't read fails the plan, so every job runs.",
          verification:
            "Regression tests in test/workspace-graph.test.mjs cover a renamed or removed workspace, a dropped dependency edge and a manifest added inside a workspace; the ecosystem adapters and the protected verifier are held to the same rule.",
          href: "https://github.com/alipajand/ci-kit/security/advisories/GHSA-22rh-jppg-7h4h",
        },
        {
          id: "GHSA-6w26-j475-gv7x",
          title:
            "remerge mode accepted an earlier passing run that didn't verify the merge candidate",
          severity: "high",
          published: "2026-11-29",
          affected: "1.0.0 to 1.3.1",
          fixedIn: "1.3.2",
          issueClass:
            "CWE-345 and CWE-807, insufficient verification of data authenticity and reliance on untrusted inputs",
          impact:
            "When a head re-merged an earlier passing head with the base, the plan skipped every job, so CI result could report success for a merge candidate that never ran under its own workflow and config.",
          fix: "remerge is disabled. The plan never produces it, and CI result rejects a remerge plan and requires every job.",
          verification:
            "Tests in test/plan.test.mjs, test/merge-queue.test.mjs and test/compat.test.mjs plan a re-merge, and a re-queued merge group, from their own changes.",
          href: "https://github.com/alipajand/ci-kit/security/advisories/GHSA-6w26-j475-gv7x",
        },
        {
          id: "GHSA-65r6-pc6f-g83v",
          title:
            "The protected verifier ignored ecosystem adapter components, so it could pass a run that skipped a required job",
          severity: "high",
          published: "2026-11-30",
          affected: "the protected verifier in 1.4.0",
          fixedIn: "1.4.1",
          issueClass: "CWE-693, protection mechanism failure",
          impact:
            "With ecosystem components configured, the verifier treated a job selected only through a component edge as optional, so it could pass a run that skipped it.",
          fix: "When the base's config sets components, the verifier requires every job.",
          verification:
            "An adversarial test in test/adversarial/protected-verifier.test.mjs and tests in test/verify.test.mjs require every job when components are set.",
          href: "https://github.com/alipajand/ci-kit/security/advisories/GHSA-65r6-pc6f-g83v",
        },
      ],
      testingStrategy: [
        "Property tests with fast-check hold the fail-closed rule over generated configs and changes, and print a seed to replay any failure.",
        "An adversarial suite tries to make CI result or the verifier pass a run that skipped a required job.",
        "CI runs the tests on Node.js 22 and 24 on Linux, and the CLI tests on macOS and Windows.",
        "ci-kit plans its own CI, and CI result is the required check on its main branch.",
      ],
      releaseEvidence: [
        {
          label: "Signed, immutable release",
          detail:
            "v1.7.0 is a signed annotated tag, GitHub marks the release immutable, and gh release verify v1.7.0 passes (checked December 5, 2026).",
          source: {
            label: "ci-kit v1.7.0 release",
            href: "https://github.com/alipajand/ci-kit/releases/tag/v1.7.0",
          },
        },
        {
          label: "Reproducible tarball",
          detail:
            "The release job packs the tag twice, and a separate job rebuilds it on its own runner with plain npm pack and sha256sum. All three digests must match, or nothing is released.",
          source: {
            label: "release.yml at v1.7.0, lines 35–112",
            href: "https://github.com/alipajand/ci-kit/blob/v1.7.0/.github/workflows/release.yml#L35-L112",
          },
        },
        {
          label: "Coverage gate",
          detail:
            "The test job runs with coverage on every supported Node.js line and fails below its line, branch and function thresholds.",
          source: {
            label: "ci.yml at v1.7.0, lines 151–186",
            href: "https://github.com/alipajand/ci-kit/blob/v1.7.0/.github/workflows/ci.yml#L151-L186",
          },
        },
        {
          label: "Checks before packing",
          detail:
            "The tag must match the package version, the commit must be on main, and the changelog must have the release's section; the full test suite runs before anything is packed.",
          source: {
            label: "release.yml at v1.7.0, lines 90–103",
            href: "https://github.com/alipajand/ci-kit/blob/v1.7.0/.github/workflows/release.yml#L90-L103",
          },
        },
        {
          label: "SBOM and build provenance",
          detail:
            "A CycloneDX SBOM, checked to list no runtime dependencies, and Sigstore attestations for the tarball's build provenance and for the SBOM, verifiable with gh attestation verify.",
          source: {
            label: "release.yml at v1.7.0, lines 117–150",
            href: "https://github.com/alipajand/ci-kit/blob/v1.7.0/.github/workflows/release.yml#L117-L150",
          },
        },
        {
          label: "Distribution, as it is",
          detail:
            "Actions are pinned to a release commit SHA and the CLI runs from GitHub. The npm package @alipajand/ci-kit and a GitHub Marketplace listing are prepared and not published.",
          source: {
            label: "docs/DISTRIBUTION.md at v1.7.0",
            href: "https://github.com/alipajand/ci-kit/blob/v1.7.0/docs/DISTRIBUTION.md",
          },
        },
      ],
      outcome: [
        "Released 1.7.0 on December 5, 2026, with six GitHub Actions and a CLI, no runtime dependencies, and adapters for nine ecosystems.",
        "Published three high-severity advisories against my own releases, each fixed in a patch release with regression tests.",
        {
          text: "In a trial against GitHub's real API, the verifier's component-graph reconstruction matched the planner's graph and selected the same jobs in 16 of 16 cases. The reconstruction stays off until its activation is decided.",
          evidence: {
            kind: "reported",
            source:
              "https://github.com/alipajand/ci-kit/blob/v1.7.0/docs/evidence/graph-trial/README.md",
          },
        },
      ],
      roadmap: {
        release: "1.7.0",
        released: [
          "Planning across nine ecosystems, with one dependency graph across them, merge-queue planning and draft profiles.",
          "config-source: base, plan evidence with verify and recompute, and plan authenticity through the API.",
          "Run evidence and ci-kit verify-evidence, the policy action and ci-kit policy check, and CI failure diagnostics.",
          "Signed, reproducible releases with an SBOM and provenance attestations.",
        ],
        planned: [
          "Turning on the protected verifier and its component-graph reconstruction, which are implemented and off.",
          "A verdict-only mode for the policy action, whose full report can expose workflow details.",
          "Optional AI contribution planning and an MCP server in 1.8 and 1.9, outside normal CI and never needed to plan or judge.",
          "config-source: base as the default in 2.0.",
          "Publishing the npm package and the Marketplace listing, which are prepared and not yet published.",
        ],
        source: {
          label: "ROADMAP.md at v1.7.0",
          href: "https://github.com/alipajand/ci-kit/blob/v1.7.0/ROADMAP.md",
        },
      },
      nextImprovements: [
        "Measure job-minutes on real repositories before and after adopting ci-kit, so a savings claim can rest on data instead of a model.",
        "Raise the bus factor above one with a second maintainer.",
      ],
      sources: [
        { label: "ci-kit repository", href: "https://github.com/alipajand/ci-kit" },
        {
          label: "Trust model at v1.7.0",
          href: "https://github.com/alipajand/ci-kit/blob/v1.7.0/docs/TRUST_MODEL.md",
        },
        {
          label: "CHANGELOG at v1.7.0",
          href: "https://github.com/alipajand/ci-kit/blob/v1.7.0/CHANGELOG.md",
        },
      ],
      relatedWriting: ["ci-tools-for-untrusted-pull-requests"],
      diagrams: [
        {
          section: "advisories",
          spec: {
            type: "compare",
            title: "What a passing CI result proves, and what it doesn't",
            caption:
              'From ci-kit\'s trust model at 1.7.0. Each guarantee is narrower than "CI passed", and the limits are part of the contract.',
            columns: [
              {
                label: "Proves",
                items: [
                  "Every job the plan required ran and succeeded",
                  "Without a usable plan, every job was required",
                  "With config-source: base, the policy came from the base commit",
                  "With plan evidence, the plan belongs to this run, commit and config",
                ],
              },
              {
                label: "Doesn't prove",
                items: [
                  "That the code or its tests are correct: the jobs run the pull request's code",
                  "That the workflow file was trusted, unless review or a required workflow covers it",
                  "Who wrote a saved verdict: run evidence is consistency, not authentication",
                  "That the verifier posted a check, unless the required check is pinned to its App",
                ],
              },
            ],
          },
        },
      ],
    },
    liveLinks: [],
    relatedLinks: [
      { label: "Open Source page", href: "/open-source#p-ci-kit" },
      { label: "ci-kit on GitHub", href: "https://github.com/alipajand/ci-kit" },
    ],
  },
  {
    id: "agent-tooling",
    slug: "agent-tooling",
    hasDedicatedCaseStudy: true,
    name: "Agent Engineering Tools",
    caseStudyTitle: "Repository checks and pull request review",
    caseStudyMetaTitle: "Agent Engineering Tools — Developer Experience Projects · Ali Pajand",
    caseStudyMetaDescription:
      "Deterministic repository audits through TypeScript CLIs, GitHub Actions, MCP, and editor skills and plugins, with human review in charge.",
    classification: "open-source",
    employerContext:
      "Independent tooling experiments for AI-assisted development and developer experience.",
    cardProblem:
      "I built TypeScript tools that flag stale repository instructions, inconsistent settings and changes that need closer review. The same checks run locally and in GitHub Actions.",
    indexOutcome:
      "Three CLIs, a GitHub Action and MCP, skill and plugin integrations, released from public repositories with deterministic output that is safe to run on untrusted pull requests.",
    role: "Independent / Ongoing",
    capabilityTags: [
      "TypeScript",
      "CLI",
      "GitHub Actions",
      "AI Agents",
      "Supply-chain safety",
      "Developer Experience",
    ],
    caseStudy: {
      overview:
        "These tooling projects explore how engineering teams can make AI-assisted development more reliable. The work stays intentionally small and focused on specific workflow problems instead of pretending to automate the entire development lifecycle.",
      context:
        "The projects emerged from practical friction points: weak agent instructions, risky agent settings committed to repositories, agent-written pull requests too large to review evenly, and teams adopting AI-assisted workflows before their conventions were ready for it. Each tool focuses on one gap and keeps the scope explicit.",
      problem:
        "AI-assisted development breaks down quickly when the repository context is vague, the review feedback is generic, or the workflow assumptions are unstable. Small tools can make those failure modes easier to detect before they become team habits.",
      myRole: [
        "Designed and implemented three TypeScript CLIs, the GitHub Action, and MCP, skill, and plugin integrations, with release and verification documentation.",
        "Defined the product scope and boundaries for each tool so the claims stayed smaller than the problem.",
        "Used the projects to explore developer experience as a product surface with explicit inputs and outputs.",
      ],
      constraints: [
        "The tools run in CI with a token in the environment, on repositories whose contents a pull-request author controls.",
        "Output has to be deterministic: the same input must give the same findings, or nobody can gate on them.",
        "The scope stays smaller than the problem: the tools report evidence for human review and do not decide on their own.",
      ],
      whatIBuilt: [
        "agent-context-doctor, because most bad agent output traces back to weak instructions rather than a weak model, and nobody was checking the instructions. It now also audits committed Claude Code and MCP settings, where a single bypassPermissions default or remote-script hook runs on every contributor's machine.",
        "agent-pr-reviewer-lite, because agent-written pull requests touch many files and reviewers need to know which ones matter. It flags auth, billing, migration, CI, secret, and agent-permission changes from fixed rules, and names each file's CODEOWNERS from the base branch.",
        "agent-readiness-kit, because a repository without clear conventions, boundaries, or validation paths will amplify agent mistakes instead of catching them. It scores 13 categories and scaffolds the missing files, including least-privilege Claude Code settings.",
        "agent-readiness-action, so the readiness score and the instruction audit run on every pull request, with both engines bundled at pinned commits instead of installed from a registry.",
        "Agent Readiness integrations: a published MCP server, a portable skill, and Claude Code and Cursor plugins that share the same read-only, offline scanner. Host clients may send reports and files they read to their model provider.",
      ],
      technicalDecisions: [
        {
          decision:
            "Keep the tools focused on deterministic checks and explicit heuristics instead of over-claiming broad autonomous intelligence.",
          why: "The goal was to make failure modes visible and actionable, not to replace engineering judgment with a black box.",
          tradeOff:
            "A smaller scope means the tools solve narrower problems and require more human interpretation.",
          result:
            "The projects stay clearer about what they evaluate, what they report, and what still requires human review.",
          alternatives: [
            "A broad autonomous reviewer: more impressive in a demo, but its findings would vary between runs and could not be gated on in CI.",
          ],
        },
        {
          decision:
            "Treat CLI output, configuration, and documentation as part of the product instead of as afterthoughts.",
          why: "Developer tooling only helps when the feedback is understandable and easy to integrate into existing workflows.",
          tradeOff: "Improving DX details takes time that could otherwise go into more features.",
          result:
            "The tools demonstrate a product-minded approach to developer experience instead of a script-only mindset.",
        },
        {
          decision:
            "Treat the repository under audit as untrusted input, because on a pull request it is written by whoever opened it.",
          why: "These tools run in CI with a token in the environment. An early version of the action ran npx agent-readiness-kit, and that npm name belongs to an unrelated author, so every run downloaded and executed someone else's code.",
          tradeOff:
            "Bundling engines at pinned commits, reading config and CODEOWNERS from the base branch, and refusing to follow symlinks adds build and release work.",
          result:
            "Nothing is downloaded at run time, a pull request cannot change the rules that review it, and file names cannot inject workflow commands or redirect report writes.",
          alternatives: [
            "Installing the engines from a registry at run time, as the early version did with npx: simpler to release, but that npm name belonged to an unrelated author, so the action ran someone else's code.",
          ],
        },
      ],
      uxDecisions: [
        "Every finding carries a severity, the file, and the evidence, and the same input always produces the same output, so results are easier to trust than a generic AI summary.",
        "Reports go where reviewers already look: terminal, Markdown, SARIF for code scanning, and inline pull-request annotations.",
        "Kept repository readiness and context quality visible as explicit engineering inputs.",
        "Avoided language that implies the tools fully automate review or readiness decisions when they are really evaluation aids.",
      ],
      outcome: [
        "Shipped v1.0 of all four projects in September 2026: three CLIs installable from GitHub release tags and a GitHub Action referenced as alipajand/agent-readiness-action@v1.",
        "Released Action v1.2.0 and integrations v0.1.2 in October 2026. The MCP package is published on npm and in the official MCP Registry; the skill and Claude Code plugin install from GitHub. The local Cursor plugin passed acceptance tests, while directory submissions remain under review in the October 14 record.",
        "Released the three engines as 1.1.0 and 1.1.1, Action v1.2.1 (a git hardening security fix), v1.3.0 (opt-in pull request risk review) and v1.3.1, and integrations 0.1.3 and 0.1.4 on December 19, 2026. Each action release was run in ci-kit's own workflow before the v1 tag moved. 1.1.1 fixes false positives found by running the engines on real repositories.",
        "Later on December 19, released the three engines as 1.2.0, Action v1.4.0, and integrations 0.1.5. Each engine's false-positive fixes were measured on a pinned corpus of manually labeled findings from public repositories, and v1 moved only after ci-kit's workflow produced the same results as v1.3.1.",
        "Released Action v1.4.1 and integrations 0.1.6 that night as a security release: the bundled engines (kit 1.2.1, context doctor 1.2.2, reviewer 1.2.1) replaced patterns that hostile repository or pull request content could make run for minutes.",
        {
          text: "On December 20, released agent-readiness-kit 1.2.2, agent-pr-reviewer-lite 1.2.2, agent-context-doctor 1.3.1, Action v1.4.2, and integrations 0.1.7. They mask credentials that the detection patterns match in every report format, stop a new credential from hiding behind a baselined one, audit hooks that could previously be hidden, and write complete reports when output is piped. Context precision on the labeled corpus rose from 52.0% to 56.1% with recall unchanged, and v1 moved after ci-kit's workflow produced the same results as v1.4.1.",
          evidence: {
            kind: "reported",
            source:
              "agent-context-doctor's pinned accuracy benchmark (bench/run.mjs) on 15 public repositories with manually labeled findings, as recorded when issue #103 closed on December 20, 2026.",
          },
        },
        "In October 2026, the integrations 0.1.2 commit in agent-readiness-action was selected for the XERJ Corpus Hub as an attributed open-source reference.",
        "Contributed Agent Readiness Doctor to the GitBot Library on October 12, 2026: a bot that checks repository instructions against the code and proposes fixes for review, using agent-context-doctor and agent-readiness-kit when available.",
        "Kept architecture, security, validation, and final decisions under human engineering review.",
      ],
      nextImprovements: [
        "Continue refining repository-specific evaluation rules so the tools produce more useful feedback in real teams.",
        "Add more examples and integration paths that show how the tools fit into broader engineering workflows.",
      ],
      codeEvidence: [
        {
          title: "Refusing option-shaped git refs from the repository under review",
          language: "typescript",
          code: [
            "/**",
            " * Refs can come from the config file of the repository under review, so a",
            " * value such as `--output=/some/file` must never reach git as an option.",
            " * `--end-of-options` is passed as well; this check gives a clear error first.",
            " */",
            "function assertSafeRef(value: string, name: string): void {",
            "  assertNoNullBytes(value, name);",
            '  if (value.trim() === "") {',
            "    throw new Error(`Failed to run git diff: ${name} is empty`);",
            "  }",
            '  if (value.startsWith("-")) {',
            "    throw new Error(",
            '      `Failed to run git diff: ${name} must be a git ref, not an option ("${value}")`,',
            "    );",
            "  }",
            "  if (/[\\x00-\\x1f\\x7f]/.test(value)) {",
            "    throw new Error(",
            "      `Failed to run git diff: ${name} contains a control character`,",
            "    );",
            "  }",
            "}",
          ].join("\n"),
          caption:
            "agent-pr-reviewer-lite reads base and head refs from the reviewed repository’s config. A ref that starts with a dash would reach git as an option, so it is rejected with a clear error before git runs, and --end-of-options is passed as a second line of defence.",
          source: {
            label: "agent-pr-reviewer-lite v1.0.0, src/git.ts, lines 18–38",
            href: "https://github.com/alipajand/agent-pr-reviewer-lite/blob/v1.0.0/src/git.ts#L18-L38",
          },
        },
      ],
      sources: [
        {
          label: "agent-context-doctor",
          href: "https://github.com/alipajand/agent-context-doctor",
        },
        {
          label: "agent-pr-reviewer-lite",
          href: "https://github.com/alipajand/agent-pr-reviewer-lite",
        },
        { label: "agent-readiness-kit", href: "https://github.com/alipajand/agent-readiness-kit" },
        {
          label: "agent-readiness-action",
          href: "https://github.com/alipajand/agent-readiness-action",
        },
      ],
      relatedWriting: [
        "agent-instructions-are-code",
        "ci-tools-for-untrusted-pull-requests",
        "deterministic-review-triage-for-agent-prs",
        "agent-readiness-doctor",
        "preparing-integrations-for-anthropic-and-cursor-directories",
      ],
      relatedContributions: [{ repository: "gitbot-hq/Library", number: 99 }],
      diagrams: [
        {
          section: "built",
          spec: {
            type: "flow",
            title: "Where each tool checks an AI-assisted workflow",
            caption:
              "Each tool targets one gap in the workflow, and the final decision stays with a human reviewer.",
            steps: [
              {
                label: "Repo readiness",
                detail:
                  "agent-readiness-kit checks for the conventions, boundaries, and validation paths that keep agent mistakes from being amplified.",
              },
              {
                label: "Agent context",
                detail:
                  "agent-context-doctor checks the instructions, since most bad agent output traces back to weak context.",
              },
              {
                label: "Agent change",
                detail: "The agent works inside a repository whose context has been checked.",
              },
              {
                label: "CI gate",
                detail:
                  "agent-readiness-action runs the readiness score and the instruction audit on the pull request and fails it below a threshold.",
              },
              {
                label: "Risk triage",
                detail:
                  "agent-pr-reviewer-lite flags the risk-sensitive files in the diff and names their owners, so a reviewer knows where to look first.",
              },
              {
                label: "Human decision",
                detail:
                  "Architecture, security, validation, and final decisions stay under human engineering review.",
              },
            ],
          },
        },
        {
          section: "technical-decisions",
          spec: {
            type: "compare",
            title: "Broad autonomous claims vs deterministic checks",
            caption:
              "Narrow, explicit checks make failure modes visible instead of hiding engineering judgment inside a black box.",
            columns: [
              {
                label: "Broad autonomous tooling",
                items: [
                  "Generic AI review comments that get ignored",
                  "Unclear about what was evaluated and what was not",
                  "Implies review and readiness decisions are automated",
                  "Output treated as an afterthought to the analysis",
                ],
              },
              {
                label: "Small deterministic tools",
                items: [
                  "Deterministic checks and explicit heuristics",
                  "Findings with severity, file, and evidence",
                  "Clear about what is reported and what still needs human review",
                  "CLI output, configuration, and documentation treated as product",
                ],
              },
            ],
          },
        },
      ],
    },
    liveLinks: [],
    relatedLinks: [
      { label: "Open Source page", href: "/open-source" },
      { label: "GitHub profile", href: "https://github.com/alipajand" },
      {
        label: "XERJ Corpus Hub contributor profile",
        href: "https://hub.xerj.org/contributors/alipajand",
      },
    ],
  },
  {
    id: "mapbylaw",
    slug: "mapbylaw",
    hasDedicatedCaseStudy: true,
    name: "MapBylaw",
    caseStudyTitle: "Map-Based Zoning Exploration",
    caseStudyMetaTitle: "MapBylaw — Map-Based Zoning Exploration · Ali Pajand",
    caseStudyMetaDescription:
      "Case study: An independent, experimental zoning and property-feasibility product for Montreal. Map-led information architecture, plus AI recommendations built as a typed contract shared by a Fastify API, React dashboard, and React-PDF report. Ali Pajand.",
    classification: "independent-product",
    employerContext:
      "Independent, experimental zoning and property-feasibility product for Montreal.",
    cardProblem:
      "The dashboard and the PDF report need to agree about the same property. I used one typed response for both and validated recommendations against the verified inputs.",
    indexOutcome:
      "The map, dashboard and PDF report share one typed contract for recommendations based on verified property inputs.",
    role: "Independent / Product experiment",
    capabilityTags: [
      "AI product UI",
      "Typed API contracts",
      "Information architecture",
      "Filtering UI",
      "React-PDF",
    ],
    caseStudy: {
      overview:
        "I built MapBylaw to explore how someone could move from a Montreal property on a map to the zoning details that matter for that lot. The React dashboard and the PDF report use the same typed response from the API.",
      context:
        "Zoning information is dense, technical, and easy to present in ways that overwhelm people quickly. The experiment focused on information architecture, progressive disclosure, and a more legible path through property-related questions.",
      problem:
        "When bylaw and zoning information is presented as an undifferentiated wall of detail, the product forces users to do too much translation themselves. The interface needed to reduce that friction without implying official completeness or certainty beyond the experiment’s scope.",
      myRole: [
        "Designed the frontend product direction and information architecture for the experiment.",
        "Built navigation and filtering patterns aimed at making property workflows easier to follow.",
        "Designed the AI recommendation contract and the boundaries on what the model is allowed to claim.",
        "Worked across the Fastify API, the React dashboard, and the React-PDF report so all three render the same recommendation payload.",
      ],
      whatIBuilt: [
        "A map-led product surface for browsing property context and zoning-related details.",
        "Filtering and progressive-disclosure patterns for moving from overview into more specific information.",
        "Workflow framing that treats complex bylaw information as a navigable product problem.",
        "A recommendation service with a narrow context builder over verified inputs (zoning, sector, policy flags, feasibility signals, and computed scenarios) and Zod-validated structured output.",
      ],
      technicalDecisions: [
        {
          decision:
            "Focus the product around information architecture and workflow clarity instead of trying to present every possible detail at once.",
          why: "The value of the experiment depends on whether people can navigate the information, not on how much text can fit on a page.",
          tradeOff:
            "Reducing surface complexity means some details appear later in the flow rather than immediately.",
          result:
            "The product experiment demonstrates a clearer path through complex information without over-claiming completeness.",
          alternatives: [
            "Show every bylaw detail on the first screen: complete, but it leaves people to do the translation themselves.",
          ],
        },
        {
          decision:
            "Use progressive disclosure and filtering to keep the interface oriented around tasks rather than raw document structure.",
          why: "Users need a guided path through the material, not only access to the underlying rules.",
          tradeOff:
            "Task-oriented presentation requires more careful curation of what appears first and what remains secondary.",
          result:
            "The interface makes exploration feel more intentional and less like reading an unstructured archive.",
          alternatives: [
            "Follow the bylaw document's own structure: faithful to the source, but it reads like an archive rather than a path to an answer.",
          ],
        },
        {
          decision:
            "Treat AI recommendations as a typed product service with one contract across the API, the dashboard, and the PDF report, instead of as presentation copy.",
          why: "Loosely typed recommendations make it hard to prove what the model saw, validate what it returned, or guarantee the dashboard and PDF say the same thing.",
          tradeOff:
            "A narrow context trades breadth for grounding: recommendations are less expansive, and output that steps outside the schema is rejected rather than cleaned up.",
          result:
            "Each recommendation references a computed scenario and the verified inputs it relied on, and the dashboard and PDF render the same payload.",
          alternatives: [
            "Free-form recommendation text, cleaned up after generation: more expansive, but there is no way to show what the model saw, and the dashboard and PDF could disagree.",
          ],
        },
      ],
      uxDecisions: [
        "Framed the work clearly as a product experiment rather than as a definitive municipal reference.",
        "Used filtering and disclosure patterns to reduce cognitive load before users reach lower-level detail.",
        "Kept the interface oriented around navigation and understanding instead of raw data density.",
        "Recommendations show their cited inputs and limitations instead of hiding missing data behind confident-sounding prose.",
      ],
      interfaceEvidence: [
        {
          type: "image",
          src: "/portfolio-media/mapbylaw-landing.png",
          width: 3456,
          height: 2234,
          trimTop: 67,
          alt: "MapBylaw landing page over a dark map of Montreal: a search box for a site, parcel, or address, the headline “Montreal development intelligence for acquisition and feasibility decisions”, and buttons to screen a site or see professional use.",
          captionLead: "Landing page.",
          captionBody:
            "The public entry point starts with a site search over the Montreal map and frames the product as early screening for acquisition and feasibility: zoning, PUM 2050 context, and heritage constraints before deeper diligence.",
        },
        {
          type: "image",
          src: "/portfolio-media/mapbylaw-dashboard-redacted.png",
          width: 3452,
          height: 1980,
          provenance: "Account row blurred",
          alt: "MapBylaw signed-in dashboard showing purchased-report totals, a Montreal zoning alerts panel for following a borough, and report cards with development signal scores. The account name and email in the sidebar are blurred.",
          captionLead: "Dashboard.",
          captionBody:
            "The signed-in overview summarizes purchased reports, lets the user follow a borough for zoning alerts, and lists each report with its development signal score and download. Captured from the live product; the account name and email are blurred.",
        },
      ],
      outcome: [
        "Created a product experiment that demonstrates information architecture and workflow thinking on a complex domain.",
        "Showed how filtering and progressive disclosure can make dense zoning information more approachable.",
        "Turned AI recommendations from free-form suggestions into specific, auditable output tied to verified inputs and computed scenarios.",
      ],
      nextImprovements: [
        "Continue exploring clearer task-based entry points for different property questions.",
        "Expand the evidence set carefully without implying official coverage or exhaustive zoning accuracy.",
      ],
      relatedWriting: [
        "mapbylaw-ai-recommendations",
        "building-tools-that-dont-fight-you",
        "how-i-approach-senior-frontend-architecture",
      ],
      diagrams: [
        {
          section: "problem",
          spec: {
            type: "compare",
            title: "A wall of bylaw detail vs a guided path",
            caption:
              "The value of the experiment depends on whether people can navigate the information, not on how much of it fits on one page.",
            columns: [
              {
                label: "Undifferentiated detail",
                items: [
                  "Every detail presented at once",
                  "Users translate bylaw language into answers themselves",
                  "Organized around raw document structure",
                  "Reads like an unstructured archive",
                ],
              },
              {
                label: "Task-oriented workflow",
                items: [
                  "A map-led overview comes first",
                  "Filtering narrows to the information a question needs",
                  "Progressive disclosure moves into lower-level detail later",
                  "Framed as an experiment, not an official municipal reference",
                ],
              },
            ],
          },
        },
        {
          section: "technical-decisions",
          spec: {
            type: "flow",
            title: "From map overview to specific zoning detail",
            caption:
              "Detail appears later in the flow on purpose, so users reach it with enough context to understand it.",
            steps: [
              {
                label: "Map overview",
                detail: "Browse property context on a map-led product surface.",
              },
              {
                label: "Filter",
                detail: "Narrow zoning-related details down to what the current question needs.",
              },
              {
                label: "Progressive detail",
                detail:
                  "Move from the overview into more specific information once the context is set.",
              },
            ],
          },
        },
      ],
    },
    liveLinks: [{ label: "Live product", href: "https://mapbylaw.ca/" }],
    relatedLinks: [],
  },
];
