import type { UpstreamRepository } from "data/contributionSources";
import type { ContributionKind } from "utils/contributionSnapshot";

/**
 * Keep summaries status-neutral. GitHub supplies titles, dates and status through
 * data/contributionsSnapshot.json.
 */

export const CONTRIBUTION_TYPES = [
  "production-fix",
  "regression-test",
  "reproduction",
  "documentation",
  "security-remediation",
  "feature",
  "investigation",
] as const;
export type ContributionType = (typeof CONTRIBUTION_TYPES)[number];

export const CONTRIBUTION_TYPE_LABELS: Record<ContributionType, string> = {
  "production-fix": "Production fix",
  "regression-test": "Regression test",
  reproduction: "Reproduction",
  documentation: "Documentation",
  "security-remediation": "Security remediation",
  feature: "Feature implementation",
  investigation: "Investigation",
};

export interface CuratedContribution {
  repository: UpstreamRepository;
  number: number;
  kind: ContributionKind;
  type: ContributionType;
  /** The project area or workstream, e.g. "Adapter API". */
  category: string;
  /** The technical domain, e.g. "Streaming". */
  domain: string;
  problem: string;
  summary: string;
  /** How the change was checked, as stated in the pull request or issue. */
  evidence: readonly string[];
}

export const CURATED_CONTRIBUTIONS: readonly CuratedContribution[] = [
  {
    repository: "vercel/next.js",
    number: 102902,
    kind: "pr",
    type: "production-fix",
    category: "Adapter API",
    domain: "Framework API contracts · caching",
    problem:
      "The docs tell adapters to migrate to onCacheEntryV2 from the deprecated onCacheEntry, but an adapter that provided only onCacheEntryV2 received no cache entry notifications in apps without Cache Components (#102722).",
    summary:
      "Calls onCacheEntryV2 when Cache Components is disabled. Adapters that provide both callbacks keep today's precedence, so only adapters that had already migrated see a change, and exactly one callback runs per invocation.",
    evidence: [
      "New production tests fail on unchanged canary and pass with the fix under both Turbopack and webpack, 28 of 32 before and 32 of 32 after.",
      "The pull request lists what they do not cover: RSC requests, minimal mode, and callbacks that take over the response.",
    ],
  },
  {
    repository: "vercel/ai",
    number: 25862,
    kind: "pr",
    type: "reproduction",
    category: "Subagent streaming",
    domain: "Streaming · UI message protocol",
    problem:
      "A reported out-of-memory crash (#25838) in the documented subagent pattern: every streamed chunk resends the whole accumulated message, so the payload grows quadratically with the subagent's output.",
    summary:
      "Reproduces the growth and traces the cause through the streaming pipeline, from readUIMessageStream to the SSE serializer. It changes no production code and proposes no fix, leaving that choice to maintainers.",
    evidence: [
      "Adds six regression tests for behavior any fix must keep: final message integrity, replace semantics, parallel subagents, the replay copy, errors, and cancellation.",
      "I checked them against deliberate breakages, and left payload size unasserted so CI does not lock in one fix before maintainers choose.",
    ],
  },
  {
    repository: "storybookjs/storybook",
    number: 37842,
    kind: "pr",
    type: "feature",
    category: "CSF test tags",
    domain: "Testing API",
    problem:
      "A story.test() child inherits all of its story's tags, so a project-wide !snapshot cannot remove an inherited snapshot without tagging every test.",
    summary:
      "Adds a testTags annotation, set in definePreview or definePreviewAddon, that gives every story.test() child default tags. testTags apply before the built-in test-fn and !autodocs tags, so they cannot change how Storybook tells a test from a story, and a test's own tags still win.",
    evidence: [
      "Without testTags, every child's tags are unchanged.",
      "The pull request documents that testTags change runtime tags but not index.json tags, and leaves static-index support as an open question for maintainers instead of changing the public indexer contract on its own.",
    ],
  },
  {
    repository: "storybookjs/storybook",
    number: 38048,
    kind: "pr",
    type: "production-fix",
    category: "Builder Vite",
    domain: "Build tooling",
    problem:
      "Builder Vite dropped a definePreview() configuration that .storybook/preview re-exports from a shared package (#38034).",
    summary:
      "The generated code now checks whether the loaded preview is a Preview wrapper and, if so, returns the annotations composed inside it. It checks only the project's own preview file, so a preset is never mistaken for it. The direct CSF 4 path is unchanged.",
    evidence: [
      "Tests run the generated module for both re-export forms, a direct CSF 4 preview, legacy CSF 3 with presets, hot module replacement and a project with no preview file. 16 of the 39 fail on unchanged next.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 7610,
    kind: "pr",
    type: "regression-test",
    category: "Web app",
    domain: "Browser testing · job lifecycle",
    problem:
      "A report (#7564) said opening a running worker mid-evaluation reloaded the page and interrupted the run.",
    summary:
      "A browser regression suite for the reported reload. I could not reproduce the report on current main, so the pull request pins the expected behavior, records what I checked, and changes no product code.",
    evidence: [
      "Checked in the dev server with Chrome and WebKit and in the built app, with a real reload mid-run as the control: only the reload interrupted the worker.",
      "With the worker link changed to a full page load, the first test fails and the reload test still passes.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 7611,
    kind: "pr",
    type: "feature",
    category: "Job-board providers",
    domain: "Data normalization",
    problem:
      "Job had no department or team, although six job-board providers already return them in dedicated fields.",
    summary:
      "Optional department and team fields on Job, read from the dedicated fields six job-board providers already return (Ashby, Lever, Greenhouse, Workable, SmartRecruiters, Recruitee). Nothing is inferred from titles or descriptions.",
    evidence: [
      "Tests check every existing field is unchanged: each provider's fixture is parsed with and without the new keys and the rest compared.",
      "Field names were checked against live public boards before writing fixtures with fictional companies.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 7922,
    kind: "pr",
    type: "documentation",
    category: "Agent docs",
    domain: "Headless worker permissions",
    problem:
      "The headless worker table that the agent instructions point to had no command for Hermes Agent or Oh My Pi, two CLIs the project already documents.",
    summary:
      "Headless worker commands for Hermes Agent and Oh My Pi in the agent instructions, with each CLI's write restrictions next to the permission rule they depend on.",
    evidence: [
      "Documents limits the code already enforces and adds no approval flag, bypass, or permission.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 7923,
    kind: "issue",
    type: "investigation",
    category: "Agent docs",
    domain: "Headless worker permissions",
    problem:
      "The Hermes docs said the web refuses Hermes for evaluation workers, but the web's gate lets Hermes run them.",
    summary:
      "Traces the drift: the docs were right when written, and a later change that took write access away from evaluation workers changed the gate and its test but not the docs. The issue sets out both ways to align them and leaves the choice to maintainers.",
    evidence: [
      "Found by reading the code, not by running the Hermes CLI; the existing fencing test shows the gate's behavior.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 7959,
    kind: "pr",
    type: "feature",
    category: "Web app",
    domain: "CLI integration · permissions",
    problem:
      "career-ops had no Kimi Code CLI support, and an earlier community pull request for it (#2633) had open review threads.",
    summary:
      "Adopts #2633 with its four original commits and authorship, limits it to Kimi, addresses the open review threads and adds regression tests. It was approved, then closed when my fork was recreated; #8041 replaces it.",
    evidence: [
      "Regression tests cover registration, argument safety, the read-only fence, stream parsing and error classification. The pull request states it was not tested against a real Kimi binary.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 8037,
    kind: "pr",
    type: "feature",
    category: "Web app",
    domain: "Untrusted input · local archive",
    problem: "A job description without a URL could not be added or evaluated (#7854).",
    summary:
      "Add a job by pasting its description, archived locally and cited from the pipeline. It builds on an earlier community pull request, whose commit keeps its original author. The archive has a single writer that refuses symlinks and path traversal, and the evaluation reads the archive on the server instead of fetching it.",
    evidence: [
      "28 capture tests cover validation, duplicates, traversal and overlong row names, both action orders, and six captures from separate processes at once.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 8038,
    kind: "pr",
    type: "feature",
    category: "Web app",
    domain: "File parsing · untrusted uploads",
    problem:
      "A job description kept as a file still had to be copied into the app by hand (#7854).",
    summary:
      "Reads a PDF, DOCX, Markdown, or text job description into the same Paste text box. The upload route only reads and answers, so nothing is archived or evaluated before you have seen the text.",
    evidence: [
      "55 reader tests treat every upload as hostile: ZIP decoys and bombs, encrypted archives, DOCX edge cases, and PDF readers that spin, run out of memory or crash. Results are asserted, never durations.",
      "A route test checks that nothing is written.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 8041,
    kind: "pr",
    type: "feature",
    category: "Web app",
    domain: "CLI integration · permissions",
    problem:
      "The approved #7959 closed when my fork was recreated, and the merge queue found a Windows-only test failure.",
    summary:
      "Kimi Code CLI support for the web app. It replaces the approved #7959, fixes a Windows-only test assertion, and keeps the original contributor's commits and authorship.",
    evidence: [
      "The Windows fix compares executable paths case-insensitively on Windows only; production code is unchanged.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 8465,
    kind: "pr",
    type: "production-fix",
    category: "CV fact gate",
    domain: "Text analysis · false positives",
    problem:
      "The CV fact gate blocked source-backed claims as authorship escalations whenever the CV also had an unrelated bullet describing delegated work (#8457).",
    summary:
      "Fixes the three defects behind it: shared generic words no longer link a claim to unrelated delegated work, co-authorship is read as joint work, and reordered statements are matched on both sides. Genuine claims to have personally built delegated or teammate work still block.",
    evidence: [
      "The issue's reproduction fails on main and passes with the fix.",
      "15 new tests: 7 of the original 11 fail on main, and the guards that keep delegated work blocked pass before and after.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 8468,
    kind: "pr",
    type: "feature",
    category: "Web app",
    domain: "Agent permissions · secrets",
    problem:
      "On installs where the code and the data live in separate folders, five web routes start Claude workers without access to the code folder (#8433).",
    summary:
      "Passes --add-dir for the code root to the assistant, apply planner, CV ingest and explore workers; a single-folder install's arguments stay byte-for-byte the same. The apply planner, which reads untrusted form text, also gets absolute .env deny rules for the added folder, and is not granted it when the path cannot be written as a literal rule.",
    evidence: [
      "Each route's real handler is tested with only the CLI process stubbed; removing the grant from any one route fails two tests.",
      "A real-CLI smoke test found the grant was not needed for reads but does load the code root's skills. The pull request sets that out as a decision for maintainers.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 8478,
    kind: "pr",
    type: "feature",
    category: "Web app",
    domain: "Filtering · URL state",
    problem:
      "The commute plugin writes a drive time per posting, but the web Pipeline could not show or filter by it (#8452).",
    summary:
      "A commute column and filter on the Pipeline, with independent toggles for remote and unknown postings and the filter state kept in the URL. Without the plugin's file there is no column and no filter, and the web app makes no network calls for it.",
    evidence: [
      "23 new unit tests and a browser suite on a fictional fixture: a 45-minute limit keeps 45 and drops 46, the toggles work independently, and the state survives a reload and a trip to a report.",
    ],
  },
  {
    repository: "gitbot-hq/Library",
    number: 99,
    kind: "pr",
    type: "feature",
    category: "GitBot Library",
    domain: "Agent instructions · review workflow",
    problem:
      "Instruction files such as AGENTS.md and CLAUDE.md go stale quietly, and nobody reads them directly, so a wrong one makes every agent run slightly worse.",
    summary:
      "Adds the Agent Readiness Doctor bot. It finds instruction files and agent config, audits them with agent-context-doctor and agent-readiness-kit when they are installed, verifies each finding, and edits only what the user approves.",
    evidence: [
      "Tested end to end in GitBot with the final text on one fixture repository, and in headless runs on seven synthetic fixtures, mostly with earlier drafts: no audit wrote into a repository, the clean repository got no edits, and a planted prompt injection was flagged and not followed.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 9100,
    kind: "pr",
    type: "security-remediation",
    category: "Web workers",
    domain: "Least privilege · AI command-line tools",
    problem:
      "The web app limited what Claude, Codex and Pi workers could do, but not Gemini CLI workers.",
    summary:
      "Runs each Gemini worker under a policy file generated from its capability record, and refuses to start one where it can see the policy would not hold. It restricts the tools a model is given; it is not an operating-system sandbox.",
    evidence: [
      "Fourteen runtime tests pass on macOS against Gemini CLI 0.73.0 and 0.35.0 with a hostile configuration. Without the policy, the same setup writes files and starts the MCP server.",
      "The pull request says Linux and Windows were not tested against a real Gemini CLI.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 8574,
    kind: "pr",
    type: "production-fix",
    category: "Updater",
    domain: "Release compatibility",
    problem:
      "The core updater could report that an installation was current even when its web app lagged behind.",
    summary:
      "Compares the installed web version with the target release and prints a warning in the terminal and JSON output.",
    evidence: [
      "An offline fixture reproduces the missing warning on the original version and reports the stale web app with the change.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 8672,
    kind: "pr",
    type: "feature",
    category: "CV Studio",
    domain: "React editor state and accessibility",
    problem:
      "Editing a CV against a posting meant leaving the editor to read the job description or saved report.",
    summary:
      "Adds keyboard-accessible reference tabs beside the editor. Switching tabs keeps the draft and preview mounted, including on narrow screens.",
    evidence: [
      "Production browser tests check draft preservation, page estimates, keyboard navigation and switching without additional requests.",
    ],
  },
  {
    repository: "career-ops-hq/career-ops",
    number: 8674,
    kind: "pr",
    type: "production-fix",
    category: "Bug reports",
    domain: "HTTP diagnostics",
    problem:
      "Bug reports recorded the API path and status but omitted the method, so failures on different operations looked identical.",
    summary:
      "Includes the HTTP method and handles URL objects. The log still excludes query strings and request bodies.",
    evidence: [
      "The pull request includes tests for method precedence and URL inputs, and reports a passing full test run.",
    ],
  },
  {
    repository: "tt-a1i/archify",
    number: 1825,
    kind: "pr",
    type: "production-fix",
    category: "Code Analysis",
    domain: "TypeScript Compiler API · module resolution",
    problem:
      "In a TypeScript workspace, a package import can resolve through the exports map to compiled output such as dist/greet/index.d.ts. Build output is excluded from analysis, so Archify counted the import as unknown and dropped the edge between the two packages (#1776).",
    summary:
      "Maps a compiled output back to its captured source using the compiler's own output prediction, and only when a single source can produce it. A loaded project needs an explicit rootDir or composite layout to supply a match; build-only and excluded configurations can only block one. Unbuilt packages keep their previous behavior. Findings comparisons track presence and source mapping for outputs both sides consulted; saved change questions and pinned drift recheck output presence.",
    evidence: [
      "Regression tests cover overlapping output directories, excluded sources, declaration overwrites, path aliases and workspace links. Regressions added after review failed on the earlier heads they targeted.",
      "The focused suite passed 41 of 41 on TypeScript 5.6.3, 5.9.3 and 6.0.3 in local macOS runs. The pull request states it was not run on Windows.",
    ],
  },
  {
    repository: "tt-a1i/archify",
    number: 2165,
    kind: "pr",
    type: "production-fix",
    category: "Workflow renderer",
    domain: "Diagnostics · constraint checking",
    problem:
      "When a lane, phase or group label blocked an edge's preset route in a version 2 workflow diagram, the error named only the broken rule. The author could not tell which label was in the way of which part of the route (#821).",
    summary:
      "The error now identifies the blocking label and the blocked segment or edge label. For a group label it can also suggest a new starting column, but only when the complete workflow compiles with it, the group keeps exactly its nodes and every node keeps its group. Routing and clearance rules are unchanged. It continues an earlier community pull request (#838), credited in the commit.",
    evidence: [
      "Five new tests fail on the base sources and pass with the change. Removing either ownership guard or the compile check fails exactly one of them.",
      "All 39 tracked workflow inputs behave the same before and after: 36 render identical bytes and 3 fail identically. The pull request states that Windows and the full test suite were not run locally.",
    ],
  },
  {
    repository: "meshery/meshery",
    number: 26118,
    kind: "pr",
    type: "documentation",
    category: "Agent instructions",
    domain: "AI coding agents · developer experience",
    problem:
      "Meshery's code-contributor agent file told agents to run make lint-server and make test-server, but the Makefile defines neither target, so an agent following its Quality Assurance steps stopped at the first command.",
    summary:
      "Replaces them with commands the repository already documents and runs: make golangci, as AGENTS.md names, and go test --short ./server/..., as the Go testing workflow does. After review, the Quality Assurance block runs top to bottom from the repository root: the mesheryctl and ui steps run in subshells, and the CLI tests use the root module path the workflow uses.",
    evidence: [
      "A make dry run shows that neither old target exists and that make golangci resolves.",
      "The pull request states the server tests were not run locally because Go was not installed on the machine used for the edit.",
    ],
  },
  {
    repository: "amannn/next-intl",
    number: 2620,
    kind: "pr",
    type: "production-fix",
    category: "Typed navigation",
    domain: "TypeScript type system · localized routing",
    problem:
      "With localized pathnames, passing a union of more than 25 valid pathnames to Link, useRouter, getPathname or redirect failed type-checking. TypeScript stops relating an object to a discriminated union beyond 25 combinations, and the href type had one member per pathname (#726).",
    summary:
      "Groups pathnames by their dynamic segments, so the href type has one member per group and a union that shares the same params matches a single member. It changes types only; the emitted JavaScript is identical. Unions of more than 25 pathnames with different dynamic segments still reach the TypeScript limit.",
    evidence: [
      "The new type tests fail on the previous types and pass with the change. A reproducible matrix gave the same results on 13 TypeScript versions from 5.0 to 7.1, with up to 500 routes.",
      "The pull request states the cost: links to a single pathname need up to about 2.2 times the type instantiations, with no measured increase in check time beyond noise. Performance was not measured again after the review simplified the types.",
    ],
  },
  {
    repository: "supabase/supabase",
    number: 55816,
    kind: "issue",
    type: "investigation",
    category: "Platform docs",
    domain: "PostgreSQL TLS · libpq",
    problem:
      "The SSL enforcement guide tells readers to add the Supabase CA certificate to ~/.postgres/root.crt, but libpq reads ~/.postgresql/root.crt.",
    summary:
      "Reports the wrong path and what a reader sees: the guide's next command, a psql connection with sslmode=verify-full, fails with an error naming a path the guide never mentions. It fails closed, but a likely reaction is to lower sslmode.",
    evidence: [
      "A scripted test with psql against a throwaway local PostgreSQL server and a locally generated CA: the certificate in ~/.postgres/root.crt is refused, and the same certificate in ~/.postgresql/root.crt connects over TLS.",
      "A code search found no other occurrence of the path in the repository.",
    ],
  },
  {
    repository: "supabase/supabase",
    number: 55817,
    kind: "pr",
    type: "documentation",
    category: "Platform docs",
    domain: "PostgreSQL TLS · libpq",
    problem:
      "Following the SSL enforcement guide as written left the CA certificate in a directory libpq does not read, so the verify-full connection it leads to failed (#55816).",
    summary:
      "Corrects the path to ~/.postgresql/root.crt. After review, the commands also create the directory, keep certificates already in root.crt on their own lines, and write nothing if the downloaded file can't be read. A caution before them says the file applies to every libpq connection and gives the sslrootcert alternative.",
    evidence: [
      "Each review finding was reproduced against a local PostgreSQL server with TLS before it was fixed: a missing ~/.postgresql directory, a root.crt with no trailing newline, and a wrong source path that left an unreadable root.crt.",
      "The final commands were checked in bash and zsh, on a new file and on an existing bundle. No Supabase project was involved.",
    ],
  },
  {
    repository: "VoltAgent/awesome-design-md",
    number: 485,
    kind: "issue",
    type: "documentation",
    category: "Design reference request",
    domain: "Financial product interfaces",
    problem:
      "The directory accepts requests for public sites whose design conventions could be documented.",
    summary:
      "Requested a DESIGN.md for LedgerGuard covering contract review, dashboards and the design system.",
    evidence: ["The issue identifies ledgerguard.io as the proposed reference."],
  },
  {
    repository: "VoltAgent/awesome-design-md",
    number: 486,
    kind: "issue",
    type: "documentation",
    category: "Design reference request",
    domain: "Portfolio design",
    problem: "The directory accepts requests for examples of personal portfolio design.",
    summary: "Requested a DESIGN.md for the Ali Pajand portfolio.",
    evidence: ["The issue identifies alipajand.com as the proposed reference."],
  },
];
