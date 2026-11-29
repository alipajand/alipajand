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

export type CaseStudySectionKey =
  | "context"
  | "problem"
  | "role"
  | "built"
  | "engineering"
  | "technical-decisions"
  | "ux-decisions"
  | "evidence"
  | "outcome"
  | "improve";

export interface CaseStudyDiagram {
  section: CaseStudySectionKey;
  spec: FlowDiagramSpec | LayersDiagramSpec | CompareDiagramSpec;
}

export interface ProjectCaseStudy {
  overview: string;
  context: string;
  problem: string;
  myRole: string[];
  whatIBuilt: string[];
  engineeringAreas?: ProjectEngineeringArea[];
  technicalDecisions: ProjectDecision[];
  uxDecisions: string[];
  outcome: string[];
  nextImprovements: string[];
  interfaceEvidence?: ProjectFigure[];
  reviewSample?: ReviewSample;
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
  employerContext: string;
  cardProblem: string;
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
  "Production frontend engineering, shared design systems, performance optimization, and independently developed full-stack products. Each case study explains the problem, my responsibilities, the technical decisions, and the evidence behind the result.",
  "My professional background is strongest in React, TypeScript, Next.js, and frontend architecture. My independent product work extends across Node.js APIs, PostgreSQL, authentication, asynchronous processing, and developer tooling.",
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
      "Case study: An independently developed multi-tenant contract-intelligence application across Next.js, Node.js/Fastify, PostgreSQL, Redis/BullMQ jobs, and a Python extraction worker, with human review before any AI-extracted value becomes a confirmed record.",
    employerContext:
      "Independently developed contract-intelligence application for renewals, commitments, notice windows, and financial exposure.",
    cardProblem:
      "Designed and developed a multi-tenant contract-intelligence application across Next.js, Node.js/Fastify, PostgreSQL, and queue-backed processing. Built the document ingestion and review workflow so AI-extracted information remains unconfirmed until a person reviews its source evidence.",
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
        "LedgerGuard is an independently developed contract-intelligence application that connects document ingestion, extraction, review, and financial commitments. I designed and implemented its Next.js frontend, Node.js/Fastify API, PostgreSQL data model, and asynchronous processing infrastructure. The central technical challenge was ensuring AI-generated suggestions never became confirmed financial records without explicit human review.",
      context:
        "A Next.js App Router application sits in front of a Node.js/Fastify API, Supabase PostgreSQL/Auth/Storage, Redis/BullMQ orchestration, and a Python worker that uses AWS Textract for OCR and OpenAI models for structured extraction. Every tenant boundary, job contract, and API surface in that list is one I had to define, because there was nobody else to define them.",
      problem:
        "Extraction output is useless if the interface makes it look settled. Someone deciding whether to exercise a notice window needs to know whether a date came out of a model or out of a person confirming it against the document. The workflow had to carry that distinction from the database through to the screen, and stay legible while extraction was still running, partially done, or failed.",
      myRole: [
        "Product direction, architecture, implementation, testing, infrastructure, and release, across the whole stack.",
        "Built the Next.js App Router product, the Fastify API, the PostgreSQL data model, authentication and tenant scoping, background-job orchestration, and the Python worker integration.",
        "Set the rule the rest of the product follows: suggested values and confirmed values are stored differently, rendered differently, and only cross the boundary through explicit review.",
      ],
      whatIBuilt: [
        "Document ingestion and upload flows wired to async extraction state.",
        "Tenant-aware dashboard navigation and the review surfaces for contract data.",
        "A verification UI that keeps suggested values visually and structurally apart from confirmed ones, with source context attached.",
        "Renewal and portfolio views that stay honest about which records are still incomplete.",
        "API contracts, authentication, Stripe billing, job orchestration, deployment configuration, and the CI/CD pipeline.",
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
          title: "Trade-offs, known limitations, and lessons",
          points: [
            {
              label: "Trade-off",
              text: "Separating the deterministic API from the probabilistic worker cost extra job contracts, a queue runner, and more failure states to design. It paid for itself because extraction can fail or retry without touching confirmed data.",
            },
            {
              label: "Known limitations",
              text: "Large scanned documents need splitting before OCR, queue alerting is not yet routed, and some data-access code still carries a leftover parameter from an earlier tenant-database design.",
            },
            {
              label: "Lesson",
              text: "The review boundary had to exist in the schema and the API before the interface could show it honestly. A label in the UI alone would have been easy to bypass.",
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
        },
        {
          decision:
            "Draw a hard line in the App Router between server-rendered product surfaces and the client components that handle review interactions.",
          why: "Review is the only genuinely interactive part of the product. Everything else is composition and data fetching, and treating it that way keeps the client bundle and the state surface small.",
          tradeOff:
            "It takes more up-front structure than pushing the whole dashboard into one client-heavy tree, and every new feature has to be placed on one side of the line deliberately.",
          result:
            "Route, data, and interaction concerns stayed separable as the workflow grew past the original two screens.",
        },
        {
          decision:
            "Model extraction as an async workflow with visible intermediate states instead of hiding processing behind a single loading spinner.",
          why: "Document review depends on whether extraction has started, partially completed, failed, or produced values that still need review.",
          tradeOff: "More UI states mean more implementation and copy work across the review flow.",
          result:
            "Users can tell whether the product is waiting, recovering, or ready for confirmation instead of guessing from a generic pending state.",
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
        "Shipped a working end-to-end product: ingestion, extraction review, and contract visibility, live at ledgerguard.io.",
        "Reached 90% unit-test coverage on the web application.",
        "Held the boundary between suggested and confirmed contract data across the schema, the API, and the UI rather than only in the interface layer.",
      ],
      nextImprovements: [
        "Add more product-level evidence around exception handling so reviewers can prioritize the highest-risk contracts faster.",
        "Continue refining summary views so incomplete extraction states are easier to scan across larger contract sets.",
      ],
      diagrams: [
        {
          section: "context",
          spec: {
            type: "layers",
            title: "LedgerGuard system layers",
            caption:
              "Probabilistic extraction sits at the bottom of the stack, behind job contracts, so it cannot bypass authentication, tenant boundaries, or review.",
            layers: [
              {
                label: "Next.js App Router product",
                detail:
                  "Server-rendered product surfaces, with client components only where review interactions need them.",
              },
              {
                label: "Node.js/Fastify API",
                detail:
                  "Owns deterministic contract data, API rules, authentication, and tenant scoping.",
              },
              {
                label: "Supabase PostgreSQL, Auth, Storage",
                detail:
                  "The tenant-scoped data model, where suggested and confirmed values are stored differently.",
              },
              {
                label: "Redis/BullMQ orchestration",
                detail:
                  "Explicit job contracts that let document processing retry or fail independently.",
              },
              {
                label: "Python extraction worker",
                detail:
                  "AWS Textract and OpenAI extraction, isolated from deterministic contract state.",
              },
            ],
          },
        },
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
        {
          section: "technical-decisions",
          spec: {
            type: "flow",
            title: "From uploaded document to confirmed contract data",
            caption:
              "Each step has a visible state, so users can tell whether the product is waiting, recovering, or ready for confirmation.",
            steps: [
              {
                label: "Upload",
                detail: "Document ingestion is wired to async extraction state from the start.",
              },
              {
                label: "Queue job",
                detail:
                  "Redis/BullMQ hands the document to the Python worker behind an explicit job contract.",
              },
              {
                label: "Extract",
                detail:
                  "AWS Textract and OpenAI produce suggested values. The job can fail or retry without touching confirmed data.",
              },
              {
                label: "Review",
                detail:
                  "The verification UI shows suggested values apart from confirmed ones, with source context attached.",
              },
              {
                label: "Confirm",
                detail: "Values become confirmed contract data only through explicit user review.",
              },
            ],
            loop: "Failed or partial extraction stays visible as its own state and can be retried independently.",
          },
        },
      ],
    },
    liveLinks: [{ label: "Live product", href: "https://ledgerguard.io/" }],
    relatedLinks: [
      {
        label: "The quiet failure mode in contract AI: when the UI believes the wrong row",
        href: "/writing/ledgerguard-truth-between-extraction-and-finance",
      },
    ],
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
    employerContext:
      "Independently developed, manual-first personal finance PWA. No bank connections.",
    cardProblem:
      "An independently developed personal finance product where correctness comes first: money stored as integer minor units and calculated in pure, tested modules, per-user data access enforced by PostgreSQL row-level security and checked by database tests, and imported or proposed transactions held for review before they count. There are no bank integrations; data enters through CSV import or by hand.",
    role: "Founder · Product Engineer · Designer",
    timeframe: "Independent",
    capabilityTags: ["Full-stack product", "Financial correctness", "Privacy boundaries"],
    caseStudy: {
      overview:
        "TallyFolio is a personal finance PWA I develop independently on Next.js, TypeScript, and Supabase PostgreSQL. The engineering focus is correctness and data boundaries: integer money math in pure domain modules, per-user access enforced by row-level security, and transactions that pass through review before they reach any total. It does not connect to banks.",
      context:
        "TallyFolio is a manual-first personal finance product built around privacy, deterministic calculations, and everyday workflows that do not depend on bank aggregation. The product needed modern import, reporting, and forecasting UX without losing user control over the data model.",
      problem:
        "Most personal finance apps force users into either bank aggregation or spreadsheets. I wanted a private, manual-first system that could still provide modern product workflows: import review, categorization, subscriptions, cash-flow forecasting, investment contributions, reports, and asset tracking.",
      myRole: [
        "Defined the product strategy, UX, frontend architecture, backend shape, and data model.",
        "Built the authenticated product workflows for imports, reporting, budgets, forecasting, subscriptions, investments, and assets.",
        "Designed the system boundaries around deterministic finance logic, privacy, and optional AI explanations.",
      ],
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
        },
        {
          decision:
            "Make imports manual-first and parse CSV/XLSX files in memory for review rather than persisting raw files.",
          why: "The product needed modern import workflows without giving up user control or widening the privacy surface unnecessarily.",
          tradeOff:
            "Manual review adds friction compared with fully automated ingestion and requires more explicit UI states.",
          result:
            "Import review stays privacy-conscious and gives users a clearer verification step before data becomes product state.",
        },
        {
          decision:
            "Keep AI usage optional and constrained to explaining already-computed figures rather than generating new financial advice.",
          why: "Financial trust depends on the product staying explicit about what is deterministic system output versus optional interpretation.",
          tradeOff:
            "This keeps the AI surface narrower and less flashy than broader assistant-style features.",
          result:
            "The product can offer assistance without weakening the boundary around financial correctness.",
        },
        {
          decision:
            "Serve MCP clients through the app's own readers and row-level security, and land every transaction a client proposes as a draft.",
          why: "A connected assistant should see exactly the figures the pages show, and nothing it does should reach the ledger without the user.",
          tradeOff:
            "The endpoint is off unless enabled, clients are allowlisted by hand, and every request re-checks the token, a live session, and the access level the user approved, so connecting takes more setup than an API key.",
          result:
            "A figure read over MCP cannot disagree with the same figure on screen, and no MCP call creates a ledger row. Edit and delete levels are built but stay switched off in the database until separately approved.",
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
          src: "/portfolio-media/tallyfolio-landing-concept.png",
          width: 2880,
          height: 1800,
          provenance: "Redesign concept, synthetic data",
          alt: "Proposed TallyFolio landing page in the dark theme, first screen, with synthetic sample data: the headline Your money, on one line of time, a short pitch, Explore the sample timeline and Create account buttons, and a cash chart from August to November 2026 showing 21,827.88 CAD today, a dashed forecast to 23,178.75 on 27 November, a Today marker on Wednesday 28 October, and a scheduled Rent item on 1 November.",
          captionLead: "Landing page redesign.",
          captionBody:
            "The public page explains the product with one cash time line: recorded rows, drafts, and scheduled bills on the same line, with today's balance kept apart from the forecast. Shown from the redesign concept with synthetic sample data.",
        },
        {
          type: "image",
          src: "/portfolio-media/tallyfolio-dashboard-concept.png",
          width: 2880,
          height: 1800,
          provenance: "Redesign concept, synthetic data",
          alt: "Proposed TallyFolio dashboard redesign for one synthetic household, in the dark theme, first screen: an alert bar naming three things that need attention, summary tiles for October spending, income, and net, cash across three accounts, and a 27 November forecast, a cash time rail with a Today marker and October focused, and a year grid of spending by category and month with over-plan cells underlined and estimated November and December columns.",
          captionLead: "Dashboard redesign.",
          captionBody:
            "The alert bar, year grid, and projected months exist in the app today; the summary tiles and the time line are proposed and not built. Shown from the redesign concept with a synthetic household.",
        },
        {
          type: "image",
          src: "/portfolio-media/tallyfolio-transactions-concept.png",
          width: 2880,
          height: 1800,
          provenance: "Redesign concept, synthetic data",
          alt: "Proposed TallyFolio Transactions page in the dark theme, first screen, with synthetic data: filters and a summary of matching rows, a Drafts panel with two pending drafts not counted yet, upcoming subscription charges marked as not counted until recorded, the ledger with a Today line, and an open row detail panel for an uncategorized 63.18 CAD Visa order showing what it counts toward, what it is excluded from, its CSV import source, and similar rows.",
          captionLead: "Transaction details.",
          captionBody:
            "Opening a row shows how it counts: which totals it lands in, which it is left out of until categorized, where it came from, and similar rows from the same merchant. Shown from the redesign concept with synthetic data.",
        },
        {
          type: "image",
          src: "/portfolio-media/tallyfolio-drafts-concept.png",
          layout: "side",
          width: 780,
          height: 1240,
          provenance: "Redesign concept, synthetic data",
          alt: "TallyFolio Transactions screen at phone width in the dark theme, restyled, with synthetic data: a Drafts panel holding two proposed transactions, not counted yet, each with Confirm and Dismiss, one flagged as a possible duplicate of a Visa row, above the day's ledger rows.",
          captionLead: "Drafts from a connected client.",
          captionBody:
            "Drafts an MCP client proposes wait above the ledger and count nowhere until confirmed. The panel exists in the app today; shown restyled from the redesign concept with synthetic data.",
        },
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
        {
          section: "technical-decisions",
          spec: {
            type: "flow",
            title: "Manual-first import review",
            caption:
              "Raw files never persist and nothing enters the data model without an explicit review step, which keeps the privacy surface narrow.",
            steps: [
              {
                label: "Choose file",
                detail: "The user selects a CSV or XLSX export to import.",
              },
              {
                label: "Parse in memory",
                detail: "The file is parsed in memory for review. The raw file is not persisted.",
              },
              {
                label: "Review",
                detail: "The user verifies and categorizes transactions before anything is saved.",
              },
              {
                label: "Save",
                detail: "Reviewed transactions become product state.",
              },
              {
                label: "Compute",
                detail:
                  "Budgets, reports, and forecasts recalculate in pure domain modules using integer minor units.",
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
    employerContext:
      "Shared component library, frontend conventions, and product workflows across four product surfaces.",
    cardProblem:
      "Owned a React and TypeScript component library used across four product surfaces. Built shared component APIs, documented conventions, supported adoption across engineering teams, and maintained quality through code review, accessibility standards, and CI checks.",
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
        "Wrote the design docs for library and convention changes, and drove their adoption across the teams building the four surfaces.",
        "Mentored engineers on component API design, accessibility, and TypeScript patterns through pairing and code review.",
        "Shipped marketplace, authentication, product, and account workflows with consistent loading, empty, and error handling.",
        "Worked on the Cursor and MCP setup so editor feedback lined up with the checks CI already ran.",
      ],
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
        },
        {
          decision:
            "Put the design-system baseline behind CI gates instead of relying on reviewers to remember it.",
          why: "Conventions that only live in people's heads decay as soon as the team is busy, and review attention is the scarcest thing on a small frontend team.",
          tradeOff:
            "Gates add friction on individual screens, and a gate that fires too often gets routed around.",
          result:
            "Standards work stayed enforceable rather than aspirational, and review time went to design decisions instead of catching lint-level drift.",
        },
        {
          decision:
            "Wire the AI-assisted workflow through MCP tooling that runs the same lint, type, and test commands as CI.",
          why: "Editor-level AI assistance is only useful if its feedback matches what will actually block the pull request.",
          tradeOff:
            "Maintaining the tooling is real work, and it only pays off if the underlying scripts stay the single source of truth.",
          result:
            "Assisted development stayed anchored to the project's real quality signals instead of to a model's guess about them.",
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
      outcome: [
        "A component baseline four product surfaces were built on, with the conventions and gates that kept them aligned.",
        "Closer agreement between Storybook documentation, shipped UI, and what CI actually enforced.",
        "Better accessibility, responsive behaviour, API integration, and testing standards across the surfaces, plus an AI-assisted workflow tied to the project's real checks.",
      ],
      nextImprovements: [
        "Expand product-level regression coverage around key marketplace paths so system-level changes are easier to validate.",
        "Document more workflow-specific usage guidance inside Storybook as the shared system grows.",
      ],
      diagrams: [
        {
          section: "context",
          spec: {
            type: "layers",
            title: "One library under four product surfaces",
            caption:
              "Each layer restates the same contract a level lower, so drift gets caught before it depends on a reviewer remembering.",
            layers: [
              {
                label: "Four Next.js product surfaces",
                detail:
                  "Marketplace, authentication, product, and account experiences, integrated over GraphQL.",
              },
              {
                label: "Shared React and TypeScript library",
                detail:
                  "Components with explicit states and escape hatches, used across every surface.",
              },
              {
                label: "Storybook documentation",
                detail:
                  "Where each component's contract and the states it is responsible for are written down.",
              },
              {
                label: "Frontend conventions",
                detail:
                  "Component API shape, accessibility defaults, TypeScript rules, and what reviewers push back on.",
              },
              {
                label: "CI quality gates",
                detail: "Hold the library and the product surfaces to the same baseline.",
              },
            ],
          },
        },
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
      "Case study: React, TypeScript, and D3.js enterprise analytics dashboards on shared accessible components, with about 80% less unnecessary re-rendering and chart-update paint work on lower-powered mobile webviews. Senior Frontend Engineer — Ali Pajand.",
    employerContext: "Enterprise analytics dashboards with dense data views and embedded contexts.",
    cardProblem:
      "Developed React and TypeScript analytics interfaces with D3.js for desktop and embedded environments. Profiling the mobile-webview path cut unnecessary re-renders and chart-update paint cost by about 80% on lower-powered devices, alongside reusable accessible components and engineering mentorship.",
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
        "Built the reusable, accessible components the dashboard modules were assembled from, and wrote the documentation that let other engineers use them without asking.",
        "Used Sentry and Hotjar to understand how the dashboards behaved after release rather than only in local testing.",
        "Mentored one to two engineers through the company's formal mentoring program.",
      ],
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
        },
        {
          decision:
            "Work on rendering performance specifically for embedded and mobile webview paths instead of assuming desktop behavior would translate well.",
          why: "Those contexts expose animation and layout problems earlier than standard desktop testing does.",
          tradeOff:
            "Host-specific tuning adds more QA complexity and more edge conditions to account for.",
          result:
            "Dashboard modules stayed more usable in constrained contexts where performance issues would otherwise surface first.",
        },
      ],
      uxDecisions: [
        "Treated readability and interaction pacing as part of performance work, not as separate concerns.",
        "Used production monitoring with Sentry and Hotjar to understand how dense dashboard UI behaved after release.",
        "Made motion serve orientation and hierarchy rather than decorative movement.",
      ],
      outcome: [
        "Cut unnecessary re-renders and chart-update paint cost on lower-powered devices by about 80%, measured by profiling the embedded mobile-webview path.",
        "Left behind reusable accessible components and documentation that colleagues credited with helping the team ship faster.",
        "Left behind patterns for balancing chart interaction against readability in dense product surfaces.",
        "Kept performance work anchored to the environments the dashboards actually ran in.",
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
        {
          section: "built",
          spec: {
            type: "layers",
            title: "How a dashboard module is composed",
            caption:
              "Splitting chart behavior from product composition let chart tuning happen without losing control of the surrounding dashboard UI.",
            layers: [
              {
                label: "React product composition",
                detail: "The dashboard UI, controls, and layout around each chart.",
              },
              {
                label: "D3.js chart behavior",
                detail:
                  "Tailored data visualization and chart interactions, tuned on their own terms.",
              },
              {
                label: "GSAP motion",
                detail:
                  "Used where it helps people keep their place in the data, not as decoration.",
              },
              {
                label: "Shared accessible components",
                detail:
                  "The documented baseline dashboard modules were assembled from, instead of starting from scratch.",
              },
            ],
          },
        },
        {
          section: "technical-decisions",
          spec: {
            type: "flow",
            title: "Performance work anchored to the webview path",
            caption:
              "Embedded mobile webviews surfaced animation and layout cost that desktop testing never showed, so that is where profiling started.",
            steps: [
              {
                label: "Run in webview",
                detail:
                  "Test dashboard modules in embedded mobile webviews, not only desktop browsers.",
              },
              {
                label: "Profile rendering",
                detail: "Find unnecessary re-renders and chart-update paint work in dense views.",
              },
              {
                label: "Reduce cost",
                detail:
                  "Cut unnecessary re-renders and chart-update paint cost on lower-powered devices by about 80%, measured by profiling the embedded mobile-webview path.",
              },
              {
                label: "Monitor release",
                detail:
                  "Use Sentry and Hotjar to see how dense dashboards behave after release, not only in local testing.",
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
    employerContext:
      "Frontend delivery across early-stage SaaS products, dashboards, and workflow-heavy tools.",
    cardProblem:
      "Four years across multiple early-stage SaaS products, dashboards, and PWAs, taken from MVP to production. Workflow-heavy interfaces built around multi-step processes, validation, async state, API integration, and the Playwright, Cypress, and Jest coverage that made repeated releases survivable.",
    role: "Frontend Engineer",
    timeframe: "2018–2022",
    capabilityTags: ["React", "TypeScript", "PWA", "Testing", "CI/CD"],
    caseStudy: {
      overview:
        "A startup studio, so the work spanned several early-stage products rather than one flagship app. This is where the habits came from: turning vague requirements into something shippable, and building it so the next product could reuse the parts.",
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
        "Workflow-heavy interfaces with validation, multi-step processes, and async state handling.",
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
        },
        {
          decision:
            "Use CI/CD quality checks to support release cadence instead of relying on ad-hoc final verification.",
          why: "Workflow regressions are expensive when multiple products are shipping under small-team conditions.",
          tradeOff:
            "Automation setup adds maintenance and sometimes slows down rapid iteration in the short term.",
          result:
            "The delivery process had more consistent quality signals around primary product paths.",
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
    id: "agent-tooling",
    slug: "agent-tooling",
    hasDedicatedCaseStudy: true,
    name: "Agent Engineering Tools",
    caseStudyTitle: "Deterministic AI-Agent Developer Tools",
    caseStudyMetaTitle: "Agent Engineering Tools — Developer Experience Projects · Ali Pajand",
    caseStudyMetaDescription:
      "Deterministic repository audits through TypeScript CLIs, GitHub Actions, MCP, and editor skills and plugins, with human review in charge.",
    employerContext:
      "Independent tooling experiments for AI-assisted development and developer experience.",
    cardProblem:
      "Three TypeScript CLIs and a GitHub Action built out of the same frustration: teams adopt AI-assisted development before their conventions, agent settings, and review process can carry it. The tools make repository readiness, instruction and settings quality, and pull-request risk into things you can check in CI rather than assume. The work now includes Action v1.2.0 and integrations v0.1.2: an MCP server, a portable skill, and editor plugins.",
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
        "In October 2026, the integrations 0.1.2 commit in agent-readiness-action was selected for the XERJ Corpus Hub as an attributed open-source reference.",
        "Contributed Agent Readiness Doctor to the GitBot Library on October 12, 2026: a bot that checks repository instructions against the code and proposes fixes for review, using agent-context-doctor and agent-readiness-kit when available.",
        "Kept architecture, security, validation, and final decisions under human engineering review.",
      ],
      nextImprovements: [
        "Continue refining repository-specific evaluation rules so the tools produce more useful feedback in real teams.",
        "Add more examples and integration paths that show how the tools fit into broader engineering workflows.",
      ],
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
    caseStudyTitle: "AI-Assisted Zoning Exploration",
    caseStudyMetaTitle: "MapBylaw — AI-Assisted Zoning Exploration · Ali Pajand",
    caseStudyMetaDescription:
      "Case study: An independent, experimental zoning and property-feasibility product for Montreal. Map-led information architecture, plus AI recommendations built as a typed contract shared by a Fastify API, React dashboard, and React-PDF report. Ali Pajand.",
    employerContext:
      "Independent, experimental zoning and property-feasibility product for Montreal.",
    cardProblem:
      "An independent zoning and property-feasibility experiment for Montreal. Beyond the map-led exploration UI, the hard part was AI recommendations: one typed contract shared by the Fastify API, the React dashboard, and the React-PDF report, fed only inputs the product had already verified, with out-of-schema output rejected instead of cleaned up.",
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
        "MapBylaw is an independent experiment in making zoning and property-feasibility information easier to explore, with AI recommendations that have to stay grounded in the same verified data as the rest of the product. The work emphasizes navigation, filtering, and an honest recommendation contract rather than claims about complete municipal coverage or planning authority.",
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
        },
        {
          decision:
            "Use progressive disclosure and filtering to keep the interface oriented around tasks rather than raw document structure.",
          why: "Users need a guided path through the material, not only access to the underlying rules.",
          tradeOff:
            "Task-oriented presentation requires more careful curation of what appears first and what remains secondary.",
          result:
            "The interface makes exploration feel more intentional and less like reading an unstructured archive.",
        },
        {
          decision:
            "Treat AI recommendations as a typed product service with one contract across the API, the dashboard, and the PDF report, instead of as presentation copy.",
          why: "Loosely typed recommendations make it hard to prove what the model saw, validate what it returned, or guarantee the dashboard and PDF say the same thing.",
          tradeOff:
            "A narrow context trades breadth for grounding: recommendations are less expansive, and output that steps outside the schema is rejected rather than cleaned up.",
          result:
            "Each recommendation references a computed scenario and the verified inputs it relied on, and the dashboard and PDF render the same payload.",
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
    relatedLinks: [
      {
        label: "Teaching MapBylaw to give honest AI recommendations",
        href: "/writing/mapbylaw-ai-recommendations",
      },
    ],
  },
];
