import { ARCHITECTURE_NOTE_EMPLOYER, ARCHITECTURE_NOTE_INDEPENDENT } from "data/diagrams";
import type { ArchitectureDiagramSpec } from "utils/architectureDiagram";

/**
 * Architecture diagrams for the case studies. Every node, edge and boundary restates something
 * the case study in data/projects.ts (or the article it cites) already says; nothing here is a
 * new claim. Diagrams of former employers' systems are conceptual and say so; diagrams of my own
 * products are simplified and sanitized: no internal names, hosts, tables or policies.
 */

export const LEDGERGUARD_SYSTEM: ArchitectureDiagramSpec = {
  id: "ledgerguard-system",
  title: "System context: a deterministic core and an isolated extraction worker",
  caption:
    "The web app talks only to the API, the API only enqueues work, and the worker reports back through authenticated internal routes. Extraction can fail or retry without touching confirmed data.",
  evidence: "illustrative",
  note: ARCHITECTURE_NOTE_INDEPENDENT,
  nodes: [
    {
      id: "reviewer",
      label: "Signed-in user",
      kind: "actor",
      col: 0,
      row: 0,
      detail:
        "Uploads contracts and reviews what extraction suggests. Sign-in is passwordless: email link or one-time code, passkeys, and Google, Apple, or SSO.",
    },
    {
      id: "web",
      label: "Next.js web app",
      kind: "app",
      col: 1,
      row: 0,
      detail:
        "App Router product on Vercel. Server-rendered surfaces, with client components only where review interactions need them. It talks only to the API.",
    },
    {
      id: "api",
      label: "Node.js/Fastify API",
      kind: "service",
      col: 2,
      row: 0,
      detail:
        "Owns deterministic contract data and API rules. Every request carries a session token the API verifies; it then resolves the caller's organization and checks role-based permissions in route-level wrappers. Input is validated per route against schemas that also produce the OpenAPI description.",
      children: [
        {
          label: "Route-level permission wrappers",
          detail: "Role checks before any handler runs.",
        },
        {
          label: "Data-access layer",
          detail: "Every tenant-scoped query carries an explicit organization filter.",
        },
        { label: "Internal routes", detail: "Authenticated entry point for worker results." },
      ],
    },
    {
      id: "supabase",
      label: "Supabase",
      kind: "store",
      col: 3,
      row: 0,
      detail:
        "Managed PostgreSQL, authentication and file storage. Schema changes ship as append-only SQL migrations, and CI rejects edits to migrations that have already shipped.",
      children: [
        { label: "PostgreSQL", detail: "One shared database; organizations are the tenant unit." },
        { label: "Auth", detail: "Identity is Supabase Auth, not a custom identity service." },
        { label: "Storage", detail: "Uploaded contract files." },
      ],
    },
    {
      id: "queue",
      label: "Redis / BullMQ",
      kind: "queue",
      col: 2,
      row: 1,
      detail:
        "Six queues, document processing among them, with validated job payloads and exponential-backoff retries. A job out of attempts moves to a dead-letter queue, and scheduled recovery jobs mark documents stuck in processing as failed.",
    },
    {
      id: "worker",
      label: "Extraction worker",
      kind: "worker",
      col: 1,
      row: 1,
      detail:
        "A Python extraction service driven by a Node.js BullMQ runner. Every extracted value is stored with a confidence score, a source page and a citation excerpt. Failure codes it sends never include document content.",
      children: [
        { label: "BullMQ runner", detail: "Node.js process that takes jobs off the queue." },
        {
          label: "Python extraction service",
          detail: "Embedded PDF text first, OCR only for pages without text.",
        },
        { label: "Evaluation harness", detail: "For checking extraction changes." },
      ],
    },
    {
      id: "openai",
      label: "OpenAI models",
      kind: "external",
      col: 0,
      row: 1,
      detail:
        "Hosted models produce structured extraction against a schema. No training or fine-tuning.",
    },
    {
      id: "textract",
      label: "AWS Textract",
      kind: "external",
      col: 0,
      row: 2,
      detail:
        "OCR, page by page, for pages with no embedded text. Synchronous mode only, so very large documents are split first.",
    },
  ],
  edges: [
    { from: "reviewer", to: "web", kind: "request", label: "Upload, review" },
    { from: "web", to: "api", kind: "request", label: "Session token", flow: true },
    { from: "api", to: "supabase", kind: "data", label: "Org-scoped queries", flow: true },
    { from: "api", to: "queue", kind: "event", label: "Enqueue", flow: true },
    { from: "queue", to: "worker", kind: "event", label: "Job payload", flow: true },
    { from: "worker", to: "openai", kind: "request", label: "Structured extraction" },
    { from: "worker", to: "textract", kind: "request", label: "OCR" },
    { from: "worker", to: "api", kind: "request", label: "Internal routes", flow: true },
  ],
  groups: [
    {
      id: "core",
      label: "Deterministic core",
      kind: "trust",
      level: 1,
      nodes: ["api", "supabase"],
      detail:
        "Contract data, API rules, authentication and tenant scoping live here; CI checks keep AI and LLM dependencies out of the API",
    },
    {
      id: "tenant",
      label: "Organization scope",
      kind: "tenant",
      nodes: ["api", "supabase"],
      detail:
        "Isolation is enforced in the API's data-access layer, and CI checks that tenant-scoped routes keep their organization and document scope. Tenants share one database",
    },
    {
      id: "extraction",
      label: "Probabilistic extraction",
      kind: "trust",
      nodes: ["worker", "openai", "textract"],
      detail:
        "Can fail or retry independently; its output is only ever a suggestion until a person reviews it",
    },
  ],
  steps: [
    {
      label: "Upload",
      detail:
        "A signed-in user uploads a contract. The API verifies the session, resolves the organization and stores the file.",
      nodes: ["reviewer", "web", "api", "supabase"],
      edges: ["reviewer->web", "web->api", "api->supabase"],
    },
    {
      label: "Enqueue",
      detail:
        "The API does no extraction itself. It enqueues a validated job and the document shows that it is processing.",
      nodes: ["api", "queue"],
    },
    {
      label: "Extract",
      detail:
        "The worker reads embedded text, falls back to Textract OCR for pages without it, then asks hosted models for structured extraction against a schema.",
      nodes: ["queue", "worker", "openai", "textract"],
      edges: ["queue->worker", "worker->openai", "worker->textract"],
    },
    {
      label: "Report back",
      detail:
        "Results return through authenticated internal routes and are stored as suggestions, each with a confidence score, source page and citation. Out of retries, the document records a failed state instead.",
      nodes: ["worker", "api", "supabase"],
      edges: ["worker->api", "api->supabase"],
    },
    {
      label: "Review",
      detail:
        "A person verifies or corrects each field. Only verified or corrected values count in exports and the commitment ledger.",
      nodes: ["reviewer", "web", "api", "supabase"],
      edges: ["reviewer->web", "web->api", "api->supabase"],
    },
  ],
};

export const LEDGERGUARD_REVIEW: ArchitectureDiagramSpec = {
  id: "ledgerguard-review",
  title: "Review workflow: what becomes authoritative financial data",
  caption:
    "A value is a suggestion until a person confirms it through a version-checked update. Only verified or corrected values reach the ledger and exports.",
  evidence: "illustrative",
  note: ARCHITECTURE_NOTE_INDEPENDENT,
  nodes: [
    {
      id: "upload",
      label: "Uploaded contract",
      kind: "process",
      col: 0,
      row: 0,
      detail: "Ingestion is wired to asynchronous extraction state from the first upload.",
    },
    {
      id: "processing",
      label: "Processing",
      kind: "process",
      col: 1,
      row: 0,
      detail:
        "Started, partially done and failed are visible states, not a single spinner, so a user can tell whether the product is waiting, recovering or ready for review.",
    },
    {
      id: "failed",
      label: "Failed, with a reason",
      kind: "process",
      col: 1,
      row: 1,
      detail:
        "Out of retries, a job moves to a dead-letter queue and the document records a failure reason. Recovery jobs mark documents stuck in processing as failed, so nothing waits forever.",
    },
    {
      id: "suggested",
      label: "Suggested values",
      kind: "store",
      col: 2,
      row: 0,
      detail:
        "Every extracted field starts as suggested, stored with a confidence score, source page and citation excerpt. A high score still produces a suggestion, not a record.",
    },
    {
      id: "review",
      label: "Person reviews",
      kind: "actor",
      col: 3,
      row: 0,
      detail:
        "Values sit beside the clause they came from. The update is permission-checked and compares versions before writing, so two reviewers cannot silently overwrite each other; open findings must be acknowledged first.",
    },
    {
      id: "verified",
      label: "Verified or corrected",
      kind: "store",
      col: 3,
      row: 1,
      detail: "The only states that count. A suggestion crosses here only through explicit review.",
    },
    {
      id: "ledger",
      label: "Ledger and exports",
      kind: "store",
      col: 2,
      row: 1,
      detail: "The commitment ledger and exports count only verified or corrected values.",
    },
  ],
  edges: [
    { from: "upload", to: "processing", kind: "event", label: "Job" },
    { from: "processing", to: "suggested", kind: "data", label: "With source", flow: true },
    { from: "processing", to: "failed", kind: "event", label: "Out of retries" },
    { from: "failed", to: "processing", kind: "event", label: "Retry" },
    { from: "suggested", to: "review", kind: "data", label: "Beside the clause", flow: true },
    { from: "review", to: "verified", kind: "request", label: "Version-checked", flow: true },
    { from: "verified", to: "ledger", kind: "data", label: "Counted", flow: true },
  ],
  groups: [
    {
      id: "unconfirmed",
      label: "Never counted",
      kind: "trust",
      nodes: ["processing", "suggested"],
    },
    {
      id: "authoritative",
      label: "Authoritative",
      kind: "trust",
      nodes: ["verified", "ledger"],
    },
  ],
};

export const TALLYFOLIO_LIFECYCLE: ArchitectureDiagramSpec = {
  id: "tallyfolio-lifecycle",
  title: "Transaction lifecycle: nothing counts until a person confirms it",
  caption:
    "Rows enter by hand, through a reviewed CSV or XLSX import, or as drafts an approved MCP client proposes. Totals are computed in pure domain modules from integer minor units; AI only explains figures already computed.",
  evidence: "illustrative",
  note: ARCHITECTURE_NOTE_INDEPENDENT,
  nodes: [
    {
      id: "file",
      label: "CSV or XLSX export",
      kind: "process",
      col: 0,
      row: 0,
      detail: "There are no bank connections. Data enters through file import or by hand.",
    },
    {
      id: "person",
      label: "Person",
      kind: "actor",
      col: 1,
      row: 1,
      detail:
        "Reviews imports, confirms or dismisses drafts, and enters transactions by hand. The user stays in control of what enters the system.",
    },
    {
      id: "client",
      label: "Approved MCP client",
      kind: "external",
      col: 2,
      row: 0,
      detail:
        "An assistant the user connected and approved. It reads the same figures the pages show and can only propose transactions as drafts.",
    },
    {
      id: "import",
      label: "Import review",
      kind: "process",
      col: 0,
      row: 1,
      detail:
        "The file is parsed in memory for review; the raw file is not persisted. The user verifies and categorizes rows before anything is saved.",
    },
    {
      id: "drafts",
      label: "Drafts panel",
      kind: "process",
      col: 2,
      row: 1,
      detail:
        "Proposed transactions wait in their own panel on Transactions, flagged when they look like a duplicate, and count in no total until the user confirms them.",
    },
    {
      id: "ledger",
      label: "Ledger rows",
      kind: "store",
      col: 1,
      row: 2,
      detail:
        "Supabase PostgreSQL. Money is stored as integer minor units, and row-level security limits every user to their own rows.",
    },
    {
      id: "domain",
      label: "Finance domain modules",
      kind: "service",
      col: 1,
      row: 3,
      detail:
        "Pure, tested modules calculate budgets, reports, forecasts, subscriptions, investments and assets, so results are deterministic and explainable.",
      children: [
        { label: "Budgets and reports" },
        { label: "Recurring schedules and forecasts", detail: "Driven by schedules, not guesses." },
        { label: "Investments and assets" },
      ],
    },
    {
      id: "views",
      label: "Product views",
      kind: "app",
      col: 2,
      row: 3,
      detail:
        "Dashboard, reports, forecasts and exports in the PWA, built for everyday mobile use.",
    },
    {
      id: "ai",
      label: "Optional AI explanation",
      kind: "external",
      col: 0,
      row: 3,
      detail:
        "Explains figures the domain layer has already computed. It never generates financial advice or new figures.",
    },
  ],
  edges: [
    { from: "file", to: "import", kind: "data", label: "Parsed in memory" },
    { from: "person", to: "import", kind: "request", label: "Verify, categorize" },
    { from: "client", to: "drafts", kind: "request", label: "Propose" },
    { from: "person", to: "drafts", kind: "request", label: "Confirm or dismiss" },
    { from: "import", to: "ledger", kind: "data", label: "Saved after review", flow: true },
    { from: "drafts", to: "ledger", kind: "data", label: "Confirmed only", flow: true },
    { from: "person", to: "ledger", kind: "data", label: "Manual entry" },
    { from: "ledger", to: "domain", kind: "data", label: "Integer amounts", flow: true },
    { from: "domain", to: "views", kind: "data", label: "Deterministic totals", flow: true },
    { from: "domain", to: "ai", kind: "data", label: "Computed figures" },
  ],
  groups: [
    {
      id: "counted",
      label: "Counted",
      kind: "trust",
      nodes: ["ledger", "domain"],
      detail: "Only confirmed rows reach the calculation boundary",
    },
  ],
  steps: [
    {
      label: "Import",
      detail:
        "A file is parsed in memory and shown for review. Nothing is saved yet, and the raw file is never stored.",
      nodes: ["file", "person", "import"],
    },
    {
      label: "Propose",
      detail:
        "An approved MCP client proposes a transaction. It lands as a draft, flagged if it looks like a duplicate of an existing row.",
      nodes: ["client", "drafts"],
    },
    {
      label: "Confirm",
      detail:
        "The person confirms reviewed rows and drafts. Only now do they become ledger rows that count.",
      nodes: ["person", "import", "drafts", "ledger"],
      edges: ["import->ledger", "drafts->ledger", "person->ledger"],
    },
    {
      label: "Compute",
      detail:
        "Pure domain modules calculate totals, budgets and forecasts from integer minor units, the same way every time.",
      nodes: ["ledger", "domain", "views"],
    },
    {
      label: "Explain",
      detail: "Optionally, AI explains a figure that has already been computed.",
      nodes: ["domain", "ai"],
    },
  ],
};

export const TALLYFOLIO_ACCESS: ArchitectureDiagramSpec = {
  id: "tallyfolio-access",
  title: "Access control: one path to the data, for pages and assistants alike",
  caption:
    "Pages and MCP clients read through the same readers under the same row-level security, so a figure read over MCP cannot disagree with the one on screen.",
  evidence: "illustrative",
  note: ARCHITECTURE_NOTE_INDEPENDENT,
  nodes: [
    {
      id: "user",
      label: "Signed-in user",
      kind: "actor",
      col: 0,
      row: 0,
      detail: "Sees only their own data, in the app or through a client they approved.",
    },
    {
      id: "client",
      label: "Allowlisted MCP client",
      kind: "external",
      col: 2,
      row: 0,
      detail:
        "Clients are allowlisted by hand. Each connection has a consent screen naming the client, the host it returns to and the access level; read and propose drafts is the default.",
    },
    {
      id: "pages",
      label: "App pages",
      kind: "app",
      col: 0,
      row: 1,
      detail: "Next.js pages for the authenticated product workflows.",
    },
    {
      id: "security",
      label: "Settings › Security",
      kind: "app",
      col: 1,
      row: 0,
      detail: "Lists every signed-in session and connected MCP client, and can end any of them.",
    },
    {
      id: "mcp",
      label: "MCP endpoint",
      kind: "service",
      col: 2,
      row: 1,
      detail:
        "Off unless enabled. Every request re-checks the token, a live session and the access level the user approved. Edit and delete levels are built but stay switched off in the database until separately approved.",
    },
    {
      id: "readers",
      label: "Shared readers",
      kind: "service",
      col: 1,
      row: 2,
      detail:
        "The same functions serve the pages and MCP clients, so both see exactly the same figures.",
    },
    {
      id: "db",
      label: "PostgreSQL with RLS",
      kind: "store",
      col: 1,
      row: 3,
      detail:
        "Row-level security enforces per-user access in the database. pgTAP suites check isolation between users, constraints and atomic database functions, and run in CI against a local Supabase stack.",
    },
  ],
  edges: [
    { from: "user", to: "pages", kind: "request", label: "Session" },
    { from: "user", to: "security", kind: "request", label: "Review access" },
    { from: "security", to: "client", kind: "request", label: "End connection" },
    { from: "client", to: "mcp", kind: "request", label: "Re-checked per request" },
    { from: "pages", to: "readers", kind: "request", flow: true },
    { from: "mcp", to: "readers", kind: "request", flow: true },
    { from: "readers", to: "db", kind: "data", label: "Own rows only", flow: true },
  ],
  groups: [
    {
      id: "per-user",
      label: "Per-user data",
      kind: "tenant",
      nodes: ["readers", "db"],
      detail: "Row-level security, checked by database tests in CI",
    },
    {
      id: "opt-in",
      label: "Off by default",
      kind: "trust",
      nodes: ["client", "mcp"],
      detail: "The endpoint only exists for users who enable it",
    },
  ],
};

export const ALWAYSGEEKY_SYSTEM: ArchitectureDiagramSpec = {
  id: "alwaysgeeky-system",
  title: "Multi-product design system: applications, library, tokens and quality gates",
  caption:
    "Four product surfaces consume one shared library. Storybook is where its contract is written down; code and versioned tokens stay the executable sources of truth, and CI holds library and surfaces to the same baseline.",
  evidence: "illustrative",
  note: ARCHITECTURE_NOTE_EMPLOYER,
  nodes: [
    {
      id: "marketplace",
      label: "Marketplace",
      kind: "app",
      col: 0,
      row: 0,
      detail: "Catalog browsing and calls to action, built in Next.js on the shared library.",
    },
    {
      id: "auth",
      label: "Authentication",
      kind: "app",
      col: 1,
      row: 0,
      detail: "Login and recovery states follow the same component rules as the rest of the UI.",
    },
    {
      id: "product",
      label: "Product",
      kind: "app",
      col: 2,
      row: 0,
      detail: "A product surface built in Next.js and integrated over GraphQL.",
    },
    {
      id: "account",
      label: "Account",
      kind: "app",
      col: 3,
      row: 0,
      detail: "Account and access workflows, with consistent loading, empty and error handling.",
    },
    {
      id: "library",
      label: "Shared React + TypeScript library",
      kind: "package",
      col: 1.5,
      row: 1,
      detail:
        "The component library I owned. A component used on four surfaces is an interface other engineers depend on, so its states and escape hatches are explicit.",
      children: [
        { label: "Component APIs", detail: "The contract each surface depends on." },
        {
          label: "Loading, empty and error states",
          detail: "Defined once instead of four times.",
        },
        {
          label: "Accessibility defaults",
          detail: "Semantics, keyboard support and state messaging.",
        },
        {
          label: "Explicit escape hatches",
          detail: "For product behaviour that should stay local.",
        },
      ],
    },
    {
      id: "tokens",
      label: "Versioned design tokens",
      kind: "tokens",
      col: 0.5,
      row: 2,
      detail:
        "The executable source of truth for visual decisions, changed with versioning and changelog discipline.",
    },
    {
      id: "storybook",
      label: "Storybook",
      kind: "docs",
      col: 2.5,
      row: 2,
      detail:
        "The discovery surface and written contract: real product states, accessibility notes, and when to use a component and when not to.",
    },
    {
      id: "gates",
      label: "CI quality gates",
      kind: "check",
      col: 1.5,
      row: 3,
      detail:
        "Lint, type and test checks that hold the library and the product surfaces to the same baseline, so standards don't depend on reviewers remembering them. The same commands ran in the editor through MCP tooling.",
    },
  ],
  edges: [
    { from: "marketplace", to: "library", kind: "dependency" },
    { from: "auth", to: "library", kind: "dependency" },
    { from: "product", to: "library", kind: "dependency" },
    { from: "account", to: "library", kind: "dependency" },
    { from: "library", to: "tokens", kind: "dependency", label: "Visual decisions" },
    { from: "storybook", to: "library", kind: "data", label: "Documents" },
    { from: "gates", to: "library", kind: "request", label: "Same baseline", flow: true },
  ],
  groups: [
    {
      id: "surfaces",
      label: "Product surfaces",
      kind: "layer",
      nodes: ["marketplace", "auth", "product", "account"],
      detail: "Product-owned workflows assembled from shared parts",
    },
    {
      id: "shared",
      label: "Shared system",
      kind: "layer",
      nodes: ["library", "tokens", "storybook", "gates"],
    },
  ],
};

export const ALWAYSGEEKY_OWNERSHIP: ArchitectureDiagramSpec = {
  id: "alwaysgeeky-ownership",
  title: "Component ownership and versioning",
  caption:
    "How a pattern moves into the shared library and how a replaced one leaves it: contribution criteria in, versioned releases out, deprecation that is explicit and time-bounded, and migration one pattern at a time.",
  evidence: "illustrative",
  note: `${ARCHITECTURE_NOTE_EMPLOYER} It restates the practices in “Design systems that stick”.`,
  nodes: [
    {
      id: "bypass",
      label: "One-off in a product",
      kind: "process",
      col: 0,
      row: 0,
      detail:
        "A bypass usually points to a missing state or a narrow API. Treat it as a signal, not a discipline problem.",
    },
    {
      id: "criteria",
      label: "Contribution criteria",
      kind: "check",
      col: 1,
      row: 0,
      detail:
        "A pattern belongs in the system when it is reused across product areas, has a stable interface and can define accessible behaviour. Volatile domain logic stays product-owned.",
    },
    {
      id: "owner",
      label: "Core library, clear owner",
      kind: "package",
      col: 2,
      row: 0,
      detail:
        "One owner for the core library, with design docs for library and convention changes and required documentation and accessibility behaviour for new shared components.",
    },
    {
      id: "release",
      label: "Versioned release",
      kind: "process",
      col: 2,
      row: 1,
      detail: "Versioning and changelog discipline, so consumers know what changed.",
    },
    {
      id: "deprecation",
      label: "Explicit deprecation",
      kind: "process",
      col: 1,
      row: 1,
      detail:
        "Documented and time-bounded: what to use instead, how long the old path is supported, and where the breaking edge is. Breaking changes are rare and ship with migration notes.",
    },
    {
      id: "migration",
      label: "Incremental migration",
      kind: "process",
      col: 0,
      row: 1,
      detail:
        "Converge the highest-traffic repeated patterns first, with guidance next to the component docs, instead of an all-at-once rewrite.",
    },
  ],
  edges: [
    { from: "bypass", to: "criteria", kind: "data", label: "Signal" },
    { from: "criteria", to: "owner", kind: "request", label: "Accepted" },
    { from: "owner", to: "release", kind: "event", label: "Changelog" },
    { from: "release", to: "deprecation", kind: "event", label: "When replaced" },
    { from: "deprecation", to: "migration", kind: "data", label: "Migration notes" },
    { from: "migration", to: "bypass", kind: "dependency", label: "Fewer one-offs" },
  ],
};

export const EMPLIFI_RENDERING: ArchitectureDiagramSpec = {
  id: "emplifi-rendering",
  title: "Where rendering cost came from in a dashboard module",
  caption:
    "React composes the dashboard and D3.js owns chart behaviour. Profiling the embedded mobile-webview path found the cost in two places: re-renders the data did not need, and chart-update paint work.",
  evidence: "illustrative",
  note: ARCHITECTURE_NOTE_EMPLOYER,
  nodes: [
    {
      id: "data",
      label: "Metric data",
      kind: "store",
      col: 0,
      row: 0,
      detail: "Dense analytics the product exists to show. Cutting it down was ruled out.",
    },
    {
      id: "react",
      label: "React composition",
      kind: "app",
      col: 1,
      row: 0,
      detail:
        "The dashboard UI, controls and layout around each chart. The first bottleneck: re-renders the visible data did not need.",
    },
    {
      id: "components",
      label: "Shared accessible components",
      kind: "package",
      col: 1,
      row: 1,
      detail:
        "The documented baseline dashboard modules were assembled from, instead of starting from scratch.",
    },
    {
      id: "d3",
      label: "D3.js chart behaviour",
      kind: "package",
      col: 2,
      row: 0,
      detail:
        "Tailored visualization and chart interactions, tuned on their own terms without losing control of the surrounding UI.",
    },
    {
      id: "gsap",
      label: "GSAP motion",
      kind: "package",
      col: 2,
      row: 1,
      detail: "Used where it helps people keep their place in the data, not as decoration.",
    },
    {
      id: "paint",
      label: "Layout and paint",
      kind: "process",
      col: 3,
      row: 0,
      detail:
        "The second bottleneck: chart-update paint work, which lower-powered devices felt first.",
    },
    {
      id: "webview",
      label: "Embedded mobile webview",
      kind: "external",
      col: 3,
      row: 1,
      detail:
        "The constraint that mattered: it surfaced animation and layout cost that desktop testing never showed.",
    },
  ],
  edges: [
    { from: "data", to: "react", kind: "data", label: "Props and state", flow: true },
    { from: "components", to: "react", kind: "dependency", label: "Built from" },
    { from: "react", to: "d3", kind: "request", label: "Chart updates", flow: true },
    { from: "d3", to: "paint", kind: "data", label: "DOM updates", flow: true },
    { from: "gsap", to: "paint", kind: "data", label: "Animation" },
    { from: "paint", to: "webview", kind: "dependency", label: "Runs in" },
  ],
  groups: [
    {
      id: "host",
      label: "Constrained host",
      kind: "service",
      nodes: ["paint", "webview"],
      detail: "Where problems showed up first, so profiling started here",
    },
  ],
  steps: [
    {
      label: "Data changes",
      detail: "New metric data reaches the React layer that composes the dashboard module.",
      nodes: ["data", "react"],
    },
    {
      label: "Bottleneck 1: re-renders",
      detail:
        "Profiling showed re-renders the visible data did not need, in dense views assembled from shared components.",
      nodes: ["react", "components"],
    },
    {
      label: "Bottleneck 2: paint",
      detail:
        "Chart updates from D3.js, plus motion, turned into paint work that lower-powered devices in the webview felt first.",
      nodes: ["d3", "gsap", "paint", "webview"],
      edges: ["d3->paint", "gsap->paint", "paint->webview"],
    },
    {
      label: "After",
      detail:
        "Unnecessary re-renders and chart-update paint work came out of the webview path, and the dense views stayed intact. The size of the reduction is in the outcome, labelled as reported.",
      nodes: ["data", "react", "d3", "paint", "webview"],
      edges: ["data->react", "react->d3", "d3->paint", "paint->webview"],
    },
  ],
};

export const EMPLIFI_METHOD: ArchitectureDiagramSpec = {
  id: "emplifi-method",
  title: "Measurement method, as documented",
  caption:
    "The reduction was read from profiling the same embedded-webview path before and after the change, then watched in production with Sentry and Hotjar. There is no public report of the measurement.",
  evidence: "illustrative",
  note: ARCHITECTURE_NOTE_EMPLOYER,
  nodes: [
    {
      id: "run",
      label: "Run in the webview",
      kind: "process",
      col: 0,
      row: 0,
      detail: "Test dashboard modules in embedded mobile webviews, not only desktop browsers.",
    },
    {
      id: "profile",
      label: "Profile rendering",
      kind: "check",
      col: 1,
      row: 0,
      detail: "Find where the time goes in dense views on lower-powered devices.",
      children: [{ label: "Unnecessary re-renders" }, { label: "Chart-update paint work" }],
    },
    {
      id: "reduce",
      label: "Reduce rendering cost",
      kind: "process",
      col: 2,
      row: 0,
      detail:
        "Take the cost out of rendering rather than out of the data, tuning desktop and webview contexts separately.",
    },
    {
      id: "compare",
      label: "Re-profile the same path",
      kind: "check",
      col: 2,
      row: 1,
      detail:
        "Compare against the first profile on the same path. This comparison is the source of the reported figure in the outcome.",
    },
    {
      id: "monitor",
      label: "Monitor after release",
      kind: "external",
      col: 1,
      row: 1,
      detail:
        "Sentry and Hotjar show how the dashboards behave after release, not only in local testing.",
    },
  ],
  edges: [
    { from: "run", to: "profile", kind: "data", label: "Traces" },
    { from: "profile", to: "reduce", kind: "data", label: "Bottlenecks" },
    { from: "reduce", to: "compare", kind: "event", label: "Change" },
    { from: "compare", to: "monitor", kind: "event", label: "Ship" },
  ],
};

export const CI_KIT_PIPELINE: ArchitectureDiagramSpec = {
  id: "ci-kit-pipeline",
  title: "One pull request through ci-kit: plan, run, judge, verify",
  caption:
    "The plan decides which jobs run, the jobs run or skip, and CI result, the one required check, fails unless every job the plan needed succeeded. The protected verifier is optional and judges the run again from the default branch.",
  evidence: "illustrative",
  note: ARCHITECTURE_NOTE_INDEPENDENT,
  nodes: [
    {
      id: "author",
      label: "Pull request author",
      kind: "actor",
      col: 0,
      row: 0,
      detail:
        "Controls the checkout: source, manifests, the config file and, unless review or a required workflow covers it, the workflow file itself.",
    },
    {
      id: "checkout",
      label: "Checkout",
      kind: "app",
      col: 1,
      row: 0,
      detail:
        "The merge commit. Its changed files and workspace manifests are what the plan reads, and they are untrusted input.",
    },
    {
      id: "config",
      label: "Base branch config",
      kind: "config",
      col: 1,
      row: 1,
      detail:
        "With config-source: base, the plan and the judge read .github/ci-kit.json from the base commit, so a pull request is planned by the policy it is trying to merge into, not its own copy.",
    },
    {
      id: "plan",
      label: "ci-kit/plan",
      kind: "process",
      col: 2,
      row: 0,
      detail:
        "Maps each changed file to its workspace or component, follows their dependents, and prints a mode, a reason and the jobs. A broken config, a failed plan or an unreadable manifest plans every job.",
    },
    {
      id: "ruleset",
      label: "Branch ruleset",
      kind: "infra",
      col: 2,
      row: 1,
      detail:
        "Requires one check, CI result. ci-kit reads repository settings and never changes them.",
    },
    {
      id: "jobs",
      label: "Planned jobs",
      kind: "worker",
      col: 3,
      row: 0,
      detail:
        "Each job runs or skips on the plan's outputs. A skip the plan didn't ask for, from a wrong if: condition for example, still reads as passing on GitHub.",
    },
    {
      id: "result",
      label: "CI result",
      kind: "check",
      col: 3,
      row: 1,
      detail:
        "The judge. It reads every job's result and fails unless each job the plan required succeeded. Without a usable plan it requires every job.",
    },
    {
      id: "verifier",
      label: "Protected verifier",
      kind: "check",
      col: 3,
      row: 2,
      detail:
        "Optional. Runs from the default branch after the run and judges it against the base's policy through the API. Not independently trusted until it is set up with its own GitHub App, and ci-kit's own repository doesn't require it.",
    },
  ],
  edges: [
    { from: "author", to: "checkout", kind: "request", label: "Opens" },
    { from: "checkout", to: "plan", kind: "data", label: "Changed files", flow: true },
    { from: "config", to: "plan", kind: "data", label: "Policy" },
    { from: "plan", to: "jobs", kind: "event", label: "Run or skip", flow: true },
    { from: "plan", to: "result", kind: "data", label: "Plan" },
    { from: "jobs", to: "result", kind: "data", label: "Results", flow: true },
    { from: "ruleset", to: "result", kind: "dependency", label: "Requires" },
    { from: "result", to: "verifier", kind: "event", label: "After the run" },
  ],
  groups: [
    {
      id: "untrusted",
      label: "Written by the pull request",
      kind: "trust",
      nodes: ["author", "checkout"],
    },
    {
      id: "trusted",
      label: "Outside the pull request",
      kind: "trust",
      nodes: ["config", "ruleset"],
    },
  ],
  steps: [
    {
      label: "Plan",
      detail:
        "The plan reads the change from the checkout and the policy from the base commit, then decides which jobs the change needs.",
      nodes: ["checkout", "config", "plan"],
      edges: ["checkout->plan", "config->plan"],
    },
    {
      label: "Run",
      detail: "Each planned job runs or skips on the plan's outputs.",
      nodes: ["plan", "jobs"],
      edges: ["plan->jobs"],
    },
    {
      label: "Judge",
      detail:
        "CI result compares every job's result with the plan and fails if a required job did not succeed. The ruleset requires this one check.",
      nodes: ["plan", "jobs", "result", "ruleset"],
      edges: ["plan->result", "jobs->result", "ruleset->result"],
    },
    {
      label: "Verify",
      detail:
        "Optionally, the protected verifier judges the finished run again from the default branch, where the pull request can't edit it.",
      nodes: ["result", "verifier"],
      edges: ["result->verifier"],
    },
  ],
};
