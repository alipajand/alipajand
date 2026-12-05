export interface OpenSourceArticle {
  title: string;
  href: string;
}

export interface OpenSourceExternalReference {
  title: string;
  body: string;
  href: string;
  linkLabel: string;
  linkAriaLabel: string;
}

export interface OpenSourceProject {
  title: string;
  repositoryUrl: string;
  summary: string;
  version?: string;
  releaseLabel?: string;
  indexLabel?: string;
  releasedOn: string;
  format: string;
  install: string;
  testedCapabilitiesLabel: string;
  testedCapabilities: string[];
  contribution: string;
  articles?: OpenSourceArticle[];
  externalReferences?: OpenSourceExternalReference[];
}

export interface OpenSourcePrinciple {
  title: string;
  body: string;
}

export const OPEN_SOURCE_META_TITLE =
  "Open Source & Developer Tooling — Ali Pajand · Senior Software Engineer";
export const OPEN_SOURCE_META_DESCRIPTION =
  "Open-source CLIs, GitHub Actions, an MCP server, a skill, and plugins for change-aware CI, repository readiness, and pull-request review, plus GitBot, career-ops, Storybook, Next.js, and Vercel AI SDK contributions.";

export const OPEN_SOURCE_HEADER_OVERLINE = "Open source";
export const OPEN_SOURCE_HEADER_HEADING = "Open Source & Tooling";
export const OPEN_SOURCE_HEADER_LEDE =
  "I build open-source tools for CI, repository readiness, and code review, contributed Agent Readiness Doctor to the GitBot Library, and contribute to career-ops as an organization member and to Storybook, Next.js, and the Vercel AI SDK.";
export const OPEN_SOURCE_HEADER_INTRO =
  "The audit engines use deterministic checks without LLM scoring. The integration scanner is read-only and offline; a host client may send reports or files it reads to its model provider. The GitBot contribution adds a review workflow for instruction maintenance. On career-ops, I work on the web app, job-board providers, and agent docs through reviewed pull requests. ci-kit plans CI jobs from what a change affects and runs everything when it cannot decide. On Storybook, Next.js, and the Vercel AI SDK, I have pull requests in review on Storybook's test API and Vite builder, the Next.js Adapter API, and AI SDK subagent streaming.";

export const OPEN_SOURCE_PROJECTS_HEADING = "Projects";
export const OPEN_SOURCE_PROJECTS_LEDE =
  "ci-kit, three audit CLIs, a GitHub Action, an MCP server, a portable skill and plugins, a contribution to the GitBot Library, and ongoing work on career-ops, Storybook, Next.js, and the Vercel AI SDK. The same readiness and context engines serve CI and editor workflows.";

export const OPEN_SOURCE_RELEASE_LABEL = "Latest release";

export const OPEN_SOURCE_INSTALL_LABEL = "Install";

export const OPEN_SOURCE_INSTALL_NOTE =
  "Install the three audit CLIs from their GitHub release tags; unscoped npm packages sharing their names are unrelated. ci-kit runs from GitHub too; pin its actions to a release commit SHA, since its npm package is not yet published. The MCP server is published as @alipajand/agent-readiness-mcp. The skill and Claude Code plugin install from GitHub; the GitBot bot installs through its Marketplace. Release and directory status follows the October 14, 2026 publishing record. career-ops, Storybook, Next.js, and the Vercel AI SDK install with their maintainers' quick-start commands. career-ops pull-request status is as of November 30, 2026; Storybook, Next.js, and Vercel AI SDK status is as of December 5, 2026.";
export const OPEN_SOURCE_FORMAT_LABEL = "Format";

export const OPEN_SOURCE_CONTRIBUTION_LABEL = "What it demonstrates";

export const OPEN_SOURCE_REPOSITORY_LINK_LABEL = "Repository";

export const OPEN_SOURCE_ARTICLES_LABEL = "Related writing";

export const OPEN_SOURCE_EXTERNAL_REFERENCES_LABEL = "External reference";

const ARTICLE_INSTRUCTION_FILES: OpenSourceArticle = {
  title: "Agent instruction files are code. Lint them like code.",
  href: "/writing/agent-instructions-are-code",
};

const ARTICLE_DIRECTORY_PREPARATION: OpenSourceArticle = {
  title: "How to prepare integrations for the Anthropic and Cursor directories",
  href: "/writing/preparing-integrations-for-anthropic-and-cursor-directories",
};

const ARTICLE_REVIEW_TRIAGE: OpenSourceArticle = {
  title: "Which agent-written changes does a human need to read?",
  href: "/writing/deterministic-review-triage-for-agent-prs",
};

const ARTICLE_UNTRUSTED_PRS: OpenSourceArticle = {
  title: "Building CI tools for pull requests you don't trust",
  href: "/writing/ci-tools-for-untrusted-pull-requests",
};

export const openSourceRepositoryAriaLabel = (projectTitle: string): string =>
  `Open ${projectTitle} repository on GitHub`;

export const openSourcePublishedArticles = (
  project: OpenSourceProject,
  publishedArticleHrefs: ReadonlySet<string>
): OpenSourceArticle[] =>
  (project.articles ?? []).filter((article) => publishedArticleHrefs.has(article.href));

export const openSourceReleaseHeading = (project: OpenSourceProject): string =>
  project.releaseLabel ?? OPEN_SOURCE_RELEASE_LABEL;

export const openSourceReleaseLabel = (project: OpenSourceProject): string =>
  project.version ? `v${project.version} · ${project.releasedOn}` : project.releasedOn;

export const OPEN_SOURCE_PROJECTS: OpenSourceProject[] = [
  {
    title: "ci-kit",
    repositoryUrl: "https://github.com/alipajand/ci-kit",
    summary:
      "Change-aware CI for GitHub Actions. It plans which jobs a pull request needs, then checks that every job ran as planned, so one required check, CI result, cannot pass a job that was skipped by mistake.",
    version: "1.6.0",
    releasedOn: "December 1, 2026 · first release November 20, 2026",
    format: "Six GitHub Actions and a CLI · Node.js 22+ · no runtime dependencies · MIT license",
    install: "npx --yes --allow-git=all github:alipajand/ci-kit#v1.6.0 lint",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Skipping unaffected jobs makes CI faster, but GitHub counts a skipped required job as passing. ci-kit plans jobs from the workspaces and components a change affects, then fails CI result unless every job the plan needed succeeded.",
      "It fails closed: a broken config, a failed plan, or an unreadable manifest runs every job, never fewer. With config-source: base, a pull request is planned and judged by its base branch's config, not its own copy.",
      "Follows one dependency graph across Node.js, Python, Go, Rust, JVM, .NET, Ruby, Docker, and Terraform manifests, with merge-queue planning and draft profiles for cheap feedback before review.",
      "ci-kit lint checks workflows against a written rule set. An optional protected verifier judges each run from the default branch through the API; the README states it is not independently trusted until it is set up as documented.",
      "Releases ship with signed tags, a reproducible tarball, an SBOM, and build provenance. I published three high-severity advisories against my own releases with their fixes, including removing a CI optimization that could not prove what it had verified.",
    ],
    contribution:
      "I treat a required check as a security boundary: when CI cannot decide, it runs more, and each guarantee's limits are written down instead of implied.",
    articles: [ARTICLE_UNTRUSTED_PRS],
  },
  {
    title: "Agent Readiness MCP",
    repositoryUrl:
      "https://github.com/alipajand/agent-readiness-action/tree/main/integrations/mcp-package",
    summary:
      "A local stdio MCP server that exposes repository readiness and agent-context audits to an editor or other MCP host. Published on npm and in the official MCP Registry.",
    version: "0.1.2",
    releasedOn: "October 13, 2026 · integrations release",
    format: "MCP server · Node.js 22.13+ (23.5+ on Node.js 23)",
    install: "npx -y @alipajand/agent-readiness-mcp@0.1.2 --root /path/to/projects",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Exposes audit_repository, audit_agent_context, and get_audit_report, with structured findings, engine commits, and paginated reports.",
      "The scanner writes nothing, runs no repository scripts, and makes no network requests. Workers have read access confined to the selected directory and their own script.",
      "Credential masking is pattern-based and applies to scanner output only; paths remain visible. The host client may send results and files it reads to its model provider.",
      "Verified with the MCP SDK, Inspector, and signed-in headless Claude Code. MCP in Cursor and Windows remain untested.",
      "The October 14 publishing record also lists mcpserver.dev and MCPRush; MCPRush auto-indexed the package and approved the ownership claim that day. Glama rejected the submission on October 15 and a corrected one on October 17 without giving a reason; clarification has been requested.",
    ],
    contribution:
      "I made the same pinned audit engines available through MCP, with bounded workers and structured reports instead of model-generated scores.",
    articles: [ARTICLE_DIRECTORY_PREPARATION, ARTICLE_INSTRUCTION_FILES, ARTICLE_UNTRUSTED_PRS],
  },
  {
    title: "Agent Readiness skill and plugins",
    repositoryUrl:
      "https://github.com/alipajand/agent-readiness-action/tree/main/plugins/agent-readiness",
    summary:
      "A portable agent-readiness-audit skill and plugins for Claude Code and Cursor, using the same bundled audit engines as the MCP server.",
    version: "0.1.2",
    releasedOn: "October 13, 2026 · integrations release",
    format: "Agent Skill · Claude Code and Cursor plugins · Node.js 22.12+",
    install:
      "npx skills add alipajand/agent-readiness-action --skill agent-readiness-audit\n\nclaude plugin marketplace add alipajand/agent-readiness-action\nclaude plugin install agent-readiness@agent-readiness",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "The skill and Claude Code plugin install directly from the public repository. The plugin adds no hooks, MCP servers, or executables to PATH.",
      "Invoke /agent-readiness:audit in Claude Code or the agent-readiness-audit command in Cursor. Named invocation is the tested path; plain-language discovery is not verified as reliable.",
      "Signed-in headless Claude Code and the local Cursor plugin were tested, including denied execution. If the scanner cannot run, the loaded command must report that no audit ran and give no scores.",
      "As recorded October 14, the official plugin directory submission is scanning and the Cursor Marketplace submission awaits review. Local Cursor installation is tested; marketplace approval is not claimed.",
    ],
    contribution:
      "I packaged deterministic audits for existing editor workflows while keeping scanner behavior separate from the host client's data handling.",
    articles: [ARTICLE_DIRECTORY_PREPARATION, ARTICLE_INSTRUCTION_FILES, ARTICLE_UNTRUSTED_PRS],
  },
  {
    title: "Agent Readiness Doctor",
    repositoryUrl: "https://github.com/gitbot-hq/Library/tree/main/bots/agent-readiness-doctor",
    summary:
      "My open-source contribution to the GitBot Library, available in its in-app Marketplace.",
    releasedOn: "Added to the Library · October 12, 2026",
    format: "GitBot bot · MIT license",
    install: "GitBot → Marketplace → Agent Readiness Doctor → Install",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Checks repository instructions against the code.",
      "Proposes fixes for review before editing.",
      "Uses agent-context-doctor and agent-readiness-kit when available.",
    ],
    contribution:
      "I contributed a repeatable workflow for maintaining the instructions developers rely on between refactors.",
    articles: [
      {
        title: "Keeping repository instructions useful with Agent Readiness Doctor",
        href: "/writing/agent-readiness-doctor",
      },
    ],
  },
  {
    title: "career-ops",
    repositoryUrl: "https://github.com/career-ops-hq/career-ops",
    summary:
      "An open-source AI job search agent that scores roles against a CV, tailors application materials, and leaves Submit to the user. I am a member of the career-ops-hq organization and contribute to its web app, job-board providers, and agent docs.",
    releaseLabel: "Role",
    indexLabel: "Member",
    releasedOn: "Organization member · first merge November 23, 2026",
    format: "AI job search agent · Next.js web app · MIT license",
    install: "npx @santifer/career-ops init",
    testedCapabilitiesLabel: "What I contributed",
    testedCapabilities: [
      "Merged #7611: optional department and team fields on Job, read from the dedicated fields six job-board providers already return (Ashby, Lever, Greenhouse, Workable, SmartRecruiters, Recruitee). Nothing is inferred from titles or descriptions, and tests check every existing field is unchanged.",
      "Merged #7610: a browser regression suite for a reported reload when opening a running worker mid-evaluation. I could not reproduce the report on current main, so the PR pins the expected behavior, records what I checked, and changes no product code.",
      "Merged #7922: headless worker commands for Hermes Agent and Oh My Pi in the agent instructions, with each CLI's write restrictions next to the permission rule they depend on.",
      "Merged #8041: Kimi Code CLI support for the web app. It replaces the approved #7959, which closed when my fork was recreated, fixes a Windows-only test assertion, and keeps the original contributor's commits and authorship.",
      "Merged #8037: add a job by pasting its description, archived locally and cited from the pipeline. It builds on an earlier community pull request, whose commit keeps its original author.",
      "In review as of November 30: #8038, which reads a PDF, DOCX, Markdown, or text job description into the same Paste text box. The upload route only reads and answers, so nothing is archived or evaluated before you have seen the text. I am also working on other open issues in the project.",
    ],
    contribution:
      "I work inside a large codebase I don't own: narrow scope, credit kept for adopted work, tests that prove what stays unchanged, and pull-request descriptions that say what I could not verify.",
    articles: [
      {
        title: "career-ops: an AI job search agent that leaves Submit to you",
        href: "/writing/career-ops-ai-job-search-agent",
      },
    ],
    externalReferences: [
      {
        title: "Member of career-ops-hq",
        body: "Public member of the GitHub organization that maintains career-ops. My pull requests, merged and open, are listed on GitHub.",
        href: "https://github.com/career-ops-hq/career-ops/pulls?q=is%3Apr+author%3Aalipajand",
        linkLabel: "View my pull requests",
        linkAriaLabel: "View my pull requests to career-ops on GitHub",
      },
    ],
  },
  {
    title: "Storybook",
    repositoryUrl: "https://github.com/storybookjs/storybook",
    summary:
      "The open-source workshop for building, documenting, and testing UI components in isolation. I contribute to its core and its Vite builder, starting with how tags apply to tests written with story.test().",
    releaseLabel: "Role",
    indexLabel: "Contributor",
    releasedOn: "Contributor · first pull request November 30, 2026",
    format: "UI component workshop · TypeScript monorepo · MIT license",
    install: "npm create storybook@latest",
    testedCapabilitiesLabel: "What I contributed",
    testedCapabilities: [
      "In review as of December 5: #37842 adds a testTags annotation, set in definePreview or definePreviewAddon, that gives every story.test() child default tags. Today a child inherits all of its story's tags, so a project-wide !snapshot cannot remove an inherited snapshot without tagging every test.",
      "testTags apply before the built-in test-fn and !autodocs tags, so they cannot change how Storybook tells a test from a story, and a test's own tags still win. Without testTags, every child's tags are unchanged.",
      "The pull request documents that testTags change runtime tags but not index.json tags, and leaves static-index support as an open question for maintainers instead of changing the public indexer contract on its own.",
      "In review as of December 5: #38048 fixes Builder Vite dropping a definePreview() configuration that .storybook/preview re-exports from a shared package (#38034). The generated code now uses the loaded preview's composed annotations; the direct CSF 4 path is unchanged, and new tests fail on unchanged next for both re-export forms.",
      "I am also working on other open issues in the Storybook repository.",
    ],
    contribution:
      "I propose changes to a widely used framework the way its maintainers can review them: a narrow API, tag precedence spelled out and tested, docs in the same pull request, and limits stated instead of worked around.",
    externalReferences: [
      {
        title: "My Storybook pull requests",
        body: "Every pull request I have opened on storybookjs/storybook, with its current status on GitHub.",
        href: "https://github.com/storybookjs/storybook/pulls?q=is%3Apr+author%3Aalipajand",
        linkLabel: "View my pull requests",
        linkAriaLabel: "View my pull requests to Storybook on GitHub",
      },
    ],
  },
  {
    title: "Next.js",
    repositoryUrl: "https://github.com/vercel/next.js",
    summary:
      "The React framework. I contribute fixes to its Adapter API, the contract deployment platforms use to run Next.js applications.",
    releaseLabel: "Role",
    indexLabel: "Contributor",
    releasedOn: "Contributor · first pull request December 5, 2026",
    format: "React framework · TypeScript monorepo · MIT license",
    install: "npx create-next-app@latest",
    testedCapabilitiesLabel: "What I contributed",
    testedCapabilities: [
      "In review as of December 5: #102902 calls onCacheEntryV2 when Cache Components is disabled (#102722). The docs tell adapters to migrate to it from the deprecated onCacheEntry, but an adapter that provided only onCacheEntryV2 received no cache entry notifications in apps without Cache Components.",
      "Adapters that provide both callbacks keep today's precedence, so only adapters that had already migrated see a change, and exactly one callback runs per invocation.",
      "New production tests fail on unchanged canary and pass with the fix under both Turbopack and webpack, 28 of 32 before and 32 of 32 after. The pull request lists what they do not cover: RSC requests, minimal mode, and callbacks that take over the response.",
    ],
    contribution:
      "I fix framework behavior at the contract level: match the documented API, leave existing callers' behavior alone, and show the bug on unchanged code before fixing it.",
    externalReferences: [
      {
        title: "My Next.js pull requests",
        body: "Every pull request I have opened on vercel/next.js, with its current status on GitHub.",
        href: "https://github.com/vercel/next.js/pulls?q=is%3Apr+author%3Aalipajand",
        linkLabel: "View my pull requests",
        linkAriaLabel: "View my pull requests to Next.js on GitHub",
      },
    ],
  },
  {
    title: "Vercel AI SDK",
    repositoryUrl: "https://github.com/vercel/ai",
    summary:
      "Vercel's open-source TypeScript toolkit for building AI applications and agents. I contribute to its streaming and agent internals, starting with how subagent tool output streams to the UI.",
    releaseLabel: "Role",
    indexLabel: "Contributor",
    releasedOn: "Contributor · first pull request December 5, 2026",
    format: "TypeScript AI toolkit · monorepo · Apache 2.0 license",
    install: "npm install ai",
    testedCapabilitiesLabel: "What I contributed",
    testedCapabilities: [
      "In review as of December 5: #25862 reproduces a reported out-of-memory crash (#25838) in the documented subagent pattern, where every streamed chunk resends the whole accumulated message, so the payload grows quadratically with the subagent's output.",
      "The pull request traces the cause through the streaming pipeline, from readUIMessageStream to the SSE serializer, and changes no production code, leaving the choice of fix to maintainers.",
      "Adds six regression tests for behavior any fix must keep: final message integrity, replace semantics, parallel subagents, the replay copy, errors, and cancellation. I checked them against deliberate breakages, and left payload size unasserted so CI does not lock in one fix before maintainers choose.",
    ],
    contribution:
      "When the right fix is a design decision for maintainers, I make the problem measurable and the constraints testable instead of pushing my preferred patch.",
    externalReferences: [
      {
        title: "My Vercel AI SDK pull requests",
        body: "Every pull request I have opened on vercel/ai, with its current status on GitHub.",
        href: "https://github.com/vercel/ai/pulls?q=is%3Apr+author%3Aalipajand",
        linkLabel: "View my pull requests",
        linkAriaLabel: "View my pull requests to the Vercel AI SDK on GitHub",
      },
    ],
  },
  {
    title: "agent-context-doctor",
    repositoryUrl: "https://github.com/alipajand/agent-context-doctor",
    summary:
      "Audits the files that steer AI coding agents: AGENTS.md, CLAUDE.md, Cursor and Copilot rules, and committed Claude Code and MCP settings. Reports each problem with a severity and scores the repository from 0 to 100.",
    version: "1.0.0",
    releasedOn: "September 2026",
    format: "TypeScript CLI (acd)",
    install: "npm install -g github:alipajand/agent-context-doctor#v1.0.0",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Agents follow their instruction files literally. A stray “skip tests if they’re slow,” a TODO placeholder, or two files that contradict each other quietly steer the agent toward bad changes.",
      "Committed agent settings run on every contributor’s machine. A bypassPermissions default, a hook that pipes a download into a shell, or an unpinned MCP server is reported as high severity.",
      "Also catches stale commands, broken file references, pasted secrets (redacted in the report), and hidden Unicode that can smuggle instructions past reviewers.",
      "Outputs terminal, JSON, Markdown, SARIF for code scanning, or pull-request annotations, with baselines and score or severity gates for CI.",
    ],
    contribution:
      "I treat agent instructions and agent settings as code: reviewed, linted, and gated in CI like anything else that changes behavior.",
    articles: [ARTICLE_INSTRUCTION_FILES, ARTICLE_UNTRUSTED_PRS],
  },
  {
    title: "agent-pr-reviewer-lite",
    repositoryUrl: "https://github.com/alipajand/agent-pr-reviewer-lite",
    summary:
      "A deterministic risk pre-screen for pull requests. It reads the git diff and flags the files that deserve human review before merge: authentication, billing, migrations, CI pipelines, committed secrets, and agent permissions.",
    version: "1.0.0",
    releasedOn: "September 2026",
    format: "TypeScript CLI",
    install: "pnpm add -D github:alipajand/agent-pr-reviewer-lite#v1.0.0",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Agent-written pull requests touch many files. An offline pre-screen that runs in about 100 ms tells reviewers, or an LLM reviewer, where attention is actually needed.",
      "It reads added lines too: skipped or focused tests, new lint suppressions, new dependencies, and agent commands that run shell without asking.",
      "Each finding names its CODEOWNERS, read from the base branch, and the config can be read from a trusted ref, so a pull request cannot change the rules that review it.",
      "Outputs text, Markdown, JSON, SARIF, JUnit, or pull-request annotations, and exits non-zero at a configurable risk level.",
    ],
    contribution:
      "It is deliberately not an AI reviewer: fixed, readable rules, conservative by design, and identical output for identical input.",
    articles: [ARTICLE_REVIEW_TRIAGE, ARTICLE_UNTRUSTED_PRS],
  },
  {
    title: "agent-readiness-kit",
    repositoryUrl: "https://github.com/alipajand/agent-readiness-kit",
    summary:
      "Scores how ready a repository is for AI coding agents, from 0 to 100 across 13 categories: instruction files, architecture docs, scripts, tests, safety boundaries, and more.",
    version: "1.0.0",
    releasedOn: "September 2026",
    format: "TypeScript CLI (ark)",
    install: "npm install -g github:alipajand/agent-readiness-kit#v1.0.0",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Teams often adopt AI-assisted development before their conventions, documentation, and validation paths can carry it. The score makes those gaps concrete.",
      "ark init, ark generate, and ark fix scaffold starter files for Cursor, Claude Code, Codex, Copilot, and CI, including least-privilege Claude Code settings that pre-approve nothing.",
      "Writes JSON, JUnit, SARIF, Markdown, or HTML reports, keeps a score history, and gates CI with a minimum score.",
    ],
    contribution:
      "I treat developer experience as a product problem: the score explains itself, and the fix is one command away.",
    articles: [ARTICLE_UNTRUSTED_PRS],
  },
  {
    title: "agent-readiness-action",
    repositoryUrl: "https://github.com/alipajand/agent-readiness-action",
    summary:
      "A GitHub Action that runs agent-readiness-kit and agent-context-doctor in CI. It scores the repository, checks its instruction files and agent settings, and reports the result on pull requests.",
    version: "1.2.0",
    releasedOn: "October 12, 2026",
    format: "GitHub Action",
    install: "uses: alipajand/agent-readiness-action@v1",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Fails the build below a minimum score or when a pull request lowers the score from the base branch, writes a Markdown report, and can post a summary comment.",
      "Published in the GitHub Actions Marketplace as v1.2.0, with the v1 tag pointing to it. Both engines are bundled at pinned commits; no registry downloads at run time or LLM scoring.",
      "Built for pull requests you don’t trust: file names cannot inject workflow commands, reports are never written through symlinks, and only the action’s own comment is ever updated.",
    ],
    contribution:
      "I design CI tooling on the assumption that the repository it runs on may be hostile, because on a pull request it can be.",
    articles: [ARTICLE_UNTRUSTED_PRS, ARTICLE_INSTRUCTION_FILES],
    externalReferences: [
      {
        title: "Selected for the XERJ Corpus Hub",
        body: "Agent Readiness integration work was selected as an attributed open-source reference for AI-assisted software development.",
        href: "https://hub.xerj.org/contributors/alipajand",
        linkLabel: "View contributor profile",
        linkAriaLabel: "View contributor profile on the XERJ Corpus Hub",
      },
    ],
  },
];

export const OPEN_SOURCE_SHARED_PRINCIPLES_HEADING = "Working principles";

export const OPEN_SOURCE_SHARED_PRINCIPLES: OpenSourcePrinciple[] = [
  {
    title: "Context is part of the system",
    body: "Agent output quality depends heavily on the instructions, constraints, and repository guidance that exist before implementation starts.",
  },
  {
    title: "Feedback should be actionable",
    body: "Review tools are most useful when they produce categorized output that tells people what changed, why it matters, and where to look.",
  },
  {
    title: "Developer experience is product work",
    body: "Teams adopt tools more successfully when the workflow feels coherent and the friction is reduced intentionally.",
  },
];

export const OPEN_SOURCE_TECHNOLOGY_HEADING = "Technology and scope";

export const OPEN_SOURCE_TECHNOLOGY_BADGES = [
  "TypeScript",
  "Node.js",
  "Next.js",
  "CLI design",
  "MCP server",
  "Agent Skills",
  "Editor plugins",
  "GitHub Actions",
  "SARIF / code scanning",
  "Claude Code & MCP settings",
  "CI/CD",
  "Static analysis",
  "Developer experience",
] as const;

export const OPEN_SOURCE_ACTIVITY_HEADING = "Contribution activity";

export const OPEN_SOURCE_CTA_HEADING = "Explore the repositories";
export const OPEN_SOURCE_CTA_BODY =
  "Browse the repositories directly for source, usage, and current status. The writing section covers the engineering ideas behind these tools.";
export const OPEN_SOURCE_CTA_PRIMARY_LABEL = "Browse GitHub profile";
export const OPEN_SOURCE_CTA_PRIMARY_HREF = "https://github.com/alipajand";
export const OPEN_SOURCE_CTA_SECONDARY_LABEL = "Read my writing";
export const OPEN_SOURCE_CTA_SECONDARY_HREF = "/writing";

export const OPEN_SOURCE_DISPLAY_WORDS = ["Open", "Source"] as const;

export const openSourceProjectCountLabel = (count: number): string => `${count} projects`;

export const OPEN_SOURCE_HERO_PROJECTS_CTA_LABEL = "See the projects";

export const OPEN_SOURCE_ROUTE_NOTE = "No LLM scoring";

export const OPEN_SOURCE_INSTALL_NOTE_LABEL = "[ Install note ]";

export const OPEN_SOURCE_PROJECTS_INDEX_ARIA_LABEL = "Projects on this page";

export const OPEN_SOURCE_UNVERSIONED_LABEL = "Library";

export const OPEN_SOURCE_COPY_LABEL = "Copy";
export const OPEN_SOURCE_COPIED_LABEL = "Copied";
export const OPEN_SOURCE_SELECTED_LABEL = "Selected";
export const openSourceCopyAriaLabel = (projectTitle: string): string =>
  `Copy the ${projectTitle} install command`;
export const openSourceCopiedAnnouncement = (projectTitle: string): string =>
  `${projectTitle} install command copied`;
export const openSourceSelectedAnnouncement = (projectTitle: string): string =>
  `${projectTitle} install command selected`;
export const openSourceInstallAriaLabel = (projectTitle: string): string =>
  `${projectTitle} install command`;

export const OPEN_SOURCE_TECHNOLOGY_TICKER = [
  "TypeScript",
  "Node.js",
  "CLI design",
  "MCP server",
  "Agent Skills",
  "Editor plugins",
  "GitHub Actions",
  "SARIF / code scanning",
  "Static analysis",
  "Developer experience",
] as const;

export const OPEN_SOURCE_SHARED_PRINCIPLES_NOTE = "[ Shared across every tool ]";

export const OPEN_SOURCE_ACTIVITY_SNAPSHOT_LEDE =
  "A dated snapshot of the GitHub contribution calendar on github.com/alipajand, kept up to date. GitHub counts private contributions there too, so it shows when I was active, not how much open-source work shipped.";
export const OPEN_SOURCE_ACTIVITY_STAT_LABELS = {
  total: "Last year",
  totalUnit: "contributions",
  active: "Active days",
  streak: "Longest streak",
  busiest: "Busiest day",
} as const;
export const OPEN_SOURCE_ACTIVITY_GITHUB_LABEL = "View on GitHub";
export const OPEN_SOURCE_ACTIVITY_GITHUB_HREF = "https://github.com/alipajand";
export const OPEN_SOURCE_ACTIVITY_LEGEND = { less: "Less", more: "More" } as const;
export const OPEN_SOURCE_ACTIVITY_GRAPH_LABEL = "Contribution calendar, scrollable";

export const OPEN_SOURCE_CTA_EYEBROW = "[ Source ]";
export const OPEN_SOURCE_CTA_LINKS_LABEL = "Next";
export const OPEN_SOURCE_CTA_WRITING_HINT = "alipajand.com/writing";
export const OPEN_SOURCE_CTA_CONTACT_LABEL = "Get in touch";
export const OPEN_SOURCE_CTA_CONTACT_HINT = "Contact";
export const OPEN_SOURCE_CTA_CONTACT_HREF = "/#contact";

export const OPEN_SOURCE_TITLE_ID = "page-title";
export const OPEN_SOURCE_PROJECTS_ID = "projects";

export const OPEN_SOURCE_TOOL_TICKER = [
  "ci-kit",
  "agent-context-doctor",
  "agent-pr-reviewer-lite",
  "agent-readiness-kit",
  "agent-readiness-action",
  "Agent Readiness MCP",
  "Agent Readiness Doctor",
  "career-ops",
  "Storybook",
  "Next.js",
  "Vercel AI SDK",
] as const;

export const openSourceProjectSlug = (title: string): string =>
  `p-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}`;

export const openSourceIndexVersionLabel = (project: OpenSourceProject): string =>
  project.version ? `v${project.version}` : (project.indexLabel ?? OPEN_SOURCE_UNVERSIONED_LABEL);

export const openSourceInstallIsSteps = (project: OpenSourceProject): boolean =>
  project.install.includes("→");
export const openSourceInstallIsYaml = (project: OpenSourceProject): boolean =>
  project.install.startsWith("uses:");

export type OpenSourceRouteNodeKey =
  "repo" | "diff" | "ark" | "acd" | "apr" | "action" | "mcp" | "skill" | "gitbot" | "review";

export interface OpenSourceRouteNode {
  col: 0 | 1 | 2;
  slot: number;
  label: string;
  short: string;
  full?: string;
  files?: readonly string[];
}

export const OPEN_SOURCE_ROUTE_COLUMNS = ["Input", "Engine", "Surface"] as const;

export const OPEN_SOURCE_ROUTE_NODES: Record<OpenSourceRouteNodeKey, OpenSourceRouteNode> = {
  repo: {
    col: 0,
    slot: 1.5,
    label: "Repository",
    short: "Repo",
    files: ["AGENTS.md", "CLAUDE.md", ".cursor/rules", ".mcp.json"],
  },
  diff: { col: 0, slot: 5, label: "Pull request diff", short: "PR diff" },
  ark: { col: 1, slot: 1, label: "agent-readiness-kit", short: "ark" },
  acd: { col: 1, slot: 2, label: "agent-context-doctor", short: "acd" },
  apr: { col: 1, slot: 5, label: "agent-pr-reviewer-lite", short: "pr-reviewer" },
  action: {
    col: 2,
    slot: 0,
    label: "GitHub Action",
    short: "Action",
    full: "agent-readiness-action",
  },
  mcp: { col: 2, slot: 1, label: "MCP server", short: "MCP", full: "Agent Readiness MCP" },
  skill: { col: 2, slot: 2, label: "Skill + plugins", short: "Skill", full: "Skill and plugins" },
  gitbot: { col: 2, slot: 3, label: "GitBot bot", short: "GitBot", full: "Agent Readiness Doctor" },
  review: {
    col: 2,
    slot: 5,
    label: "Files to review",
    short: "Review",
    full: "agent-pr-reviewer-lite",
  },
};

export const OPEN_SOURCE_ROUTE_SURFACES: readonly OpenSourceRouteNodeKey[] = [
  "action",
  "mcp",
  "skill",
  "gitbot",
  "review",
];

const pad2 = (value: number) => String(value).padStart(2, "0");

export const openSourceRouteReadout = (active: number): string => {
  const surface = OPEN_SOURCE_ROUTE_NODES[OPEN_SOURCE_ROUTE_SURFACES[active]];
  return `${pad2(active + 1)} / ${pad2(OPEN_SOURCE_ROUTE_SURFACES.length)} · ${surface.full ?? surface.label}`;
};

export const openSourceActivitySnapshotLabel = (day: string): string => `[ Snapshot · ${day} ]`;
export const openSourceActivityDaysLabel = (days: number): string => `of ${days}`;
export const openSourceActivityStreakUnit = (days: number): string => (days === 1 ? "day" : "days");
export const openSourceActivitySummary = (total: string, first: string, last: string): string =>
  `${total} on GitHub between ${first} and ${last}`;
export const openSourceActivityTableCaption = (first: string, last: string): string =>
  `Contributions per month, ${first} to ${last}`;
export const OPEN_SOURCE_ACTIVITY_TABLE_HEADERS = {
  month: "Month",
  total: "Contributions",
} as const;
