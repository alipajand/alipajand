import type { MaintainedRepository, UpstreamRepository } from "data/contributionSources";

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
  /** For structured data; set only where the repository's language is known. */
  programmingLanguage?: string;
  caseStudyHref?: string;
  articles?: OpenSourceArticle[];
  externalReferences?: OpenSourceExternalReference[];
}

export interface OpenSourceHighlightLink {
  label: string;
  href: string;
  ariaLabel: string;
}

export interface OpenSourceHighlightImage {
  /** A copy served from public/, so the page makes no third-party request. */
  src: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
}

/**
 * A merged pull request worth reading on its own. utils/contributions.ts fails the build unless
 * the snapshot lists it as merged, so a refresh can never feature open or closed work. Its dates
 * and release come from the snapshot too: write what changed here, not when it shipped.
 */
export interface OpenSourceUpstreamHighlight {
  number: number;
  heading: string;
  /** The kind of engineering it shows, as a label on the homepage. */
  expertise: string;
  /** The homepage's account of it, for a reader who has never used the project. */
  plainSummary: string;
  problem: string;
  implementation: string;
  outcome: string;
  areas: readonly string[];
  links: readonly OpenSourceHighlightLink[];
  image?: OpenSourceHighlightImage;
}

/** Match the repository key to the GitHub snapshot to populate pull requests and issues. */
export interface OpenSourceUpstreamProject {
  title: string;
  /** The title inside a sentence, where it needs an article. */
  titleInText?: string;
  repository: UpstreamRepository;
  summary: string;
  /** My role and when it started, e.g. "Pull request author · first pull request December 5, 2026". */
  /** Without a date: upstreamRole in utils/contributions.ts adds the merge from the snapshot. */
  role: string;
  format: string;
  contribution: string;
  /** Context that belongs to no single pull request. */
  notes?: readonly string[];
  /**
   * No card under Upstream projects: the timeline already covers the work. The project still
   * counts on the homepage, the resume and llms.txt.
   */
  timelineOnly?: boolean;
  /** Left off the resume, which has to print on two Letter pages. */
  offResume?: boolean;
  articles?: OpenSourceArticle[];
  externalReferences?: OpenSourceExternalReference[];
  /** One line for the resume's upstream list, covering the highlights. */
  resumeLine?: string;
  /** Shown above the other upstream projects, across the full width. */
  highlights?: readonly OpenSourceUpstreamHighlight[];
}

export interface OpenSourcePrinciple {
  title: string;
  body: string;
}

export const OPEN_SOURCE_META_TITLE =
  "Open Source & Developer Tooling — Ali Pajand · Senior Software Engineer";
export const OPEN_SOURCE_META_DESCRIPTION =
  "Ali Pajand’s maintained GitHub Actions and TypeScript tools, and merged fixes in Storybook’s Vite builder and Archify’s TypeScript analysis and diagram errors.";

export const OPEN_SOURCE_HEADER_OVERLINE = "Open source";
export const OPEN_SOURCE_HEADER_HEADING = "Open Source & Tooling";
/** utils/contributions.ts fills in the project names from the snapshot. */
export const openSourceHeaderLede = (merged: string, inReview: string): string => {
  const status = [
    merged ? `merged in ${merged}` : null,
    inReview ? `in review at ${inReview}` : null,
  ].filter((part) => part !== null);
  const upstream = status.length ? ` My pull requests are ${status.join(", and ")}.` : "";
  return `I maintain tools for selecting CI jobs, checking repository instructions and reviewing diffs.${upstream}`;
};
export const OPEN_SOURCE_HEADER_INTRO =
  "In ci-kit, the interesting question is what to do when a change is hard to classify. The planner runs the full suite. Upstream, my Storybook fix keeps shared preview settings that its Vite builder used to drop. In Archify, I restored missing dependencies between TypeScript workspace packages and made workflow diagram errors name the label in the way.";

export const OPEN_SOURCE_PROJECTS_HEADING = "Projects";
export const OPEN_SOURCE_PROJECTS_LEDE =
  "ci-kit, three audit CLIs, a GitHub Action, an MCP server, a portable skill and plugins, and a contribution to the GitBot Library. The same readiness and context engines serve CI and editor workflows.";

export const OPEN_SOURCE_RELEASE_LABEL = "Latest release";

export const OPEN_SOURCE_INSTALL_LABEL = "Install";

export const OPEN_SOURCE_INSTALL_NOTE =
  "The three audit CLIs are published on npm as @alipajand/agent-context-doctor, @alipajand/agent-readiness-kit, and @alipajand/agent-pr-reviewer-lite, with build provenance; unscoped npm packages sharing their names are unrelated. ci-kit's CLI is published on npm as @alipajand/ci-kit with build provenance; pin its actions to a release tag or commit SHA. The MCP server is published as @alipajand/agent-readiness-mcp. The skill and Claude Code plugin install from GitHub; the GitBot bot installs through its Marketplace. Release and directory status follows the December 20, 2026 publishing record.";
export const OPEN_SOURCE_FORMAT_LABEL = "Format";

export const OPEN_SOURCE_CONTRIBUTION_LABEL = "What it demonstrates";

export const OPEN_SOURCE_REPOSITORY_LINK_LABEL = "Repository";

export const OPEN_SOURCE_CASE_STUDY_LINK_LABEL = "Case study";

export const openSourceCaseStudyAriaLabel = (projectTitle: string): string =>
  `Read the ${projectTitle} case study`;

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
  project: Pick<OpenSourceProject, "articles">,
  publishedArticleHrefs: ReadonlySet<string>
): OpenSourceArticle[] =>
  (project.articles ?? []).filter((article) => publishedArticleHrefs.has(article.href));

export const openSourceReleaseHeading = (project: OpenSourceProject): string =>
  project.releaseLabel ?? OPEN_SOURCE_RELEASE_LABEL;

export const openSourceReleaseLabel = (project: OpenSourceProject): string =>
  project.version ? `v${project.version} · ${project.releasedOn}` : project.releasedOn;

export const MAINTAINED_TOOL_SUMMARIES = {
  "alipajand/ci-kit":
    "Selects CI jobs for a pull request and runs the full suite when its impact is unclear.",
  "alipajand/agent-readiness-action":
    "Runs readiness and instruction checks on pull requests and reports changes from the base branch.",
  "alipajand/agent-context-doctor":
    "Finds stale commands, broken references and unsafe settings in repository instructions.",
  "alipajand/agent-pr-reviewer-lite":
    "Flags changes to authentication, billing, migrations and CI for human review.",
  "alipajand/agent-readiness-kit":
    "Checks a repository’s setup, documentation and test commands and reports what’s missing.",
} satisfies Record<MaintainedRepository, string>;

export const OPEN_SOURCE_PROJECTS: OpenSourceProject[] = [
  {
    title: "ci-kit",
    repositoryUrl: "https://github.com/alipajand/ci-kit",
    summary:
      "Change-aware CI for GitHub Actions. It plans which jobs a pull request needs, then checks that every job ran as planned, so one required check, CI result, cannot pass a job that was skipped by mistake.",
    version: "2.2.0",
    releasedOn: "December 20, 2026 · first release November 20, 2026",
    format: "Six GitHub Actions and a CLI · Node.js 22+ · no runtime dependencies · MIT license",
    install: "npx --yes @alipajand/ci-kit@2.2.0 lint",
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
    programmingLanguage: "JavaScript",
    caseStudyHref: "/portfolio/ci-kit",
    articles: [ARTICLE_UNTRUSTED_PRS],
  },
  {
    title: "Agent Readiness MCP",
    repositoryUrl:
      "https://github.com/alipajand/agent-readiness-action/tree/main/integrations/mcp-package",
    summary:
      "A local stdio MCP server that exposes repository readiness and agent-context audits to an editor or other MCP host. 0.1.8, with the current engines (agent-readiness-kit 1.2.3, agent-context-doctor 1.4.0), is published on npm with build provenance and in the official MCP Registry.",
    version: "0.1.8",
    releasedOn: "December 20, 2026 · integrations release",
    format: "MCP server · Node.js 22.13+ (23.5+ on Node.js 23)",
    install: "npx -y @alipajand/agent-readiness-mcp@0.1.8 --root /path/to/projects",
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
    version: "0.1.8",
    releasedOn: "December 20, 2026 · integrations release",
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
    title: "agent-context-doctor",
    repositoryUrl: "https://github.com/alipajand/agent-context-doctor",
    summary:
      "Audits the files that steer AI coding agents: AGENTS.md, CLAUDE.md, Cursor and Copilot rules, and committed Claude Code and MCP settings. Reports each problem with a severity and scores the repository from 0 to 100.",
    version: "1.4.0",
    releasedOn: "December 20, 2026 · first release September 2026",
    format: "TypeScript CLI (acd)",
    install: "npx @alipajand/agent-context-doctor@1.4.0 audit",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Agents follow their instruction files literally. A stray “skip tests if they’re slow,” a TODO placeholder, or two files that contradict each other quietly steer the agent toward bad changes.",
      "Committed agent settings run on every contributor’s machine. A bypassPermissions default, a hook that pipes a download into a shell, or an unpinned MCP server is reported as high severity.",
      "Also catches stale commands, broken file references, pasted secrets (redacted in the report), and hidden Unicode that can smuggle instructions past reviewers.",
      "Outputs terminal, JSON, Markdown, SARIF for code scanning, or pull-request annotations, with baselines and score or severity gates for CI.",
    ],
    contribution:
      "I treat agent instructions and agent settings as code: reviewed, linted, and gated in CI like anything else that changes behavior.",
    programmingLanguage: "TypeScript",
    articles: [ARTICLE_INSTRUCTION_FILES, ARTICLE_UNTRUSTED_PRS],
  },
  {
    title: "agent-pr-reviewer-lite",
    repositoryUrl: "https://github.com/alipajand/agent-pr-reviewer-lite",
    summary:
      "A deterministic risk pre-screen for pull requests. It reads the git diff and flags the files that deserve human review before merge: authentication, billing, migrations, CI pipelines, committed secrets, and agent permissions.",
    version: "1.2.2",
    releasedOn: "December 20, 2026 · first release September 2026",
    format: "TypeScript CLI",
    install: "pnpm add -D @alipajand/agent-pr-reviewer-lite@1.2.2",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Agent-written pull requests touch many files. An offline pre-screen that runs in about 100 ms tells reviewers, or an LLM reviewer, where attention is actually needed.",
      "It reads added lines too: skipped or focused tests, new lint suppressions, new dependencies, and agent commands that run shell without asking.",
      "Each finding names its CODEOWNERS, read from the base branch, and the config can be read from a trusted ref, so a pull request cannot change the rules that review it.",
      "Outputs text, Markdown, JSON, SARIF, JUnit, or pull-request annotations, and exits non-zero at a configurable risk level.",
    ],
    contribution:
      "It is deliberately not an AI reviewer: fixed, readable rules, conservative by design, and identical output for identical input.",
    programmingLanguage: "TypeScript",
    articles: [ARTICLE_REVIEW_TRIAGE, ARTICLE_UNTRUSTED_PRS],
  },
  {
    title: "agent-readiness-kit",
    repositoryUrl: "https://github.com/alipajand/agent-readiness-kit",
    summary:
      "Scores how ready a repository is for AI coding agents, from 0 to 100 across 13 categories: instruction files, architecture docs, scripts, tests, safety boundaries, and more.",
    version: "1.2.3",
    releasedOn: "December 20, 2026 · first release September 2026",
    format: "TypeScript CLI (ark)",
    install: "npx @alipajand/agent-readiness-kit@1.2.3 audit",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Teams often adopt AI-assisted development before their conventions, documentation, and validation paths can carry it. The score makes those gaps concrete.",
      "ark init, ark generate, and ark fix scaffold starter files for Cursor, Claude Code, Codex, Copilot, and CI, including least-privilege Claude Code settings that pre-approve nothing.",
      "Writes JSON, JUnit, SARIF, Markdown, or HTML reports, keeps a score history, and gates CI with a minimum score.",
    ],
    contribution:
      "I treat developer experience as a product problem: the score explains itself, and the fix is one command away.",
    programmingLanguage: "TypeScript",
    articles: [ARTICLE_UNTRUSTED_PRS],
  },
  {
    title: "agent-readiness-action",
    repositoryUrl: "https://github.com/alipajand/agent-readiness-action",
    summary:
      "A GitHub Action that runs agent-readiness-kit, agent-context-doctor, and, optionally, agent-pr-reviewer-lite in CI. It scores the repository, checks its instruction files and agent settings, flags pull request files that need a human reviewer, and reports the result on pull requests.",
    version: "1.4.3",
    releasedOn: "December 20, 2026",
    format: "GitHub Action",
    install: "uses: alipajand/agent-readiness-action@v1",
    testedCapabilitiesLabel: "Why it matters",
    testedCapabilities: [
      "Fails the build below a minimum score or when a pull request lowers the score from the base branch, writes a Markdown report, and can post a summary comment.",
      "Published in the GitHub Actions Marketplace as v1.4.3. The v1 tag moved to each release only after a run in ci-kit's own workflow matched the previous one. All three engines are bundled at pinned commits; no registry downloads at run time or LLM scoring.",
      "v1.2.1 fixed a case where a pull request could plant a bare git repository that the baseline audit would use; the action now refuses git repositories it did not ask for and disables hooks in its temporary worktrees.",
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

export const OPEN_SOURCE_UPSTREAM_PROJECTS: OpenSourceUpstreamProject[] = [
  {
    title: "Storybook",
    repository: "storybookjs/storybook",
    summary:
      "The open-source workshop for building, documenting and testing UI components in isolation. My merged fix is in its Vite builder, which generates the code that loads a project’s preview configuration.",
    role: "Pull request author",
    format: "UI component workshop · TypeScript monorepo · MIT license",
    contribution:
      "I fix shared tooling in the narrowest place that solves the problem. This is one check in the generated code, with no change for projects that define their preview directly, and the tests run the generated module instead of only comparing its text.",
    notes: [
      "An earlier proposal of mine, #37842, was closed without merging. An addon covered the immediate need, and the maintainers kept the wider API question open.",
    ],
    resumeLine:
      "Fixed shared preview configuration in Storybook’s Vite builder, preserving decorators, parameters and global settings across CSF 4 re-exports.",
    highlights: [
      {
        number: 38048,
        heading: "Preserving shared Storybook preview configurations",
        expertise: "Frontend infrastructure and developer experience",
        plainSummary:
          "Storybook is a workshop for building and documenting UI components. Teams that share one setup across projects could lose part of it when building with Vite. My fix keeps it intact.",
        problem:
          "Teams that share one Storybook setup across projects re-export it from a common module. With the Vite builder, a re-exported CSF 4 preview lost its decorators, parameters and global settings, and stories loaded with Storybook’s defaults.",
        implementation:
          "The builder chose how to load a preview by reading its source, and a re-export hides what it needs to see. The generated code now also checks the loaded module. If it is a preview wrapper, the code returns the project annotations already composed inside it. The check covers only the project’s own preview file, so an addon’s preview is never taken for it.",
        outcome:
          "Shared previews keep their settings with both re-export forms. Regression tests run the generated code for hot module replacement, legacy CSF 3 previews, preset combinations and projects with no preview file.",
        areas: [
          "TypeScript",
          "Vite",
          "CSF 4",
          "Component tooling",
          "Hot module replacement",
          "Regression testing",
        ],
        links: [
          {
            label: "Original issue #38034",
            href: "https://github.com/storybookjs/storybook/issues/38034",
            ariaLabel: "Original issue #38034: the Storybook bug report on GitHub",
          },
        ],
      },
    ],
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
    title: "Archify",
    repository: "tt-a1i/archify",
    summary:
      "Archify turns codebases into interactive architecture diagrams. Its code analysis uses the TypeScript compiler to trace imports between files and packages.",
    role: "Pull request author",
    format: "Agent skill · Code analysis and architecture diagrams",
    contribution:
      "Both changes prefer a precise answer to a plausible one. An import stays unresolved when more than one source could produce the output, and a diagram repair is suggested only after the whole diagram compiles with it.",
    notes: [
      "#2165 continues an earlier community pull request, #838 by @robll-v1, and its membership check comes from @BlueboxC’s port of that change. The commit credits both.",
    ],
    resumeLine:
      "Restored missing TypeScript workspace dependencies and made workflow diagram errors name the label blocking a route.",
    highlights: [
      {
        number: 1825,
        heading: "Restoring missing dependencies in TypeScript monorepos",
        expertise: "Static analysis and TypeScript module resolution",
        plainSummary:
          "Archify draws architecture diagrams from source code. It could miss the link between two packages in one repository once they had been built. My fix traces the built file back to its source.",
        problem:
          "Archify could lose dependencies between workspace packages when TypeScript resolved an import to a package’s compiled declarations instead of its source. The import counted as unknown and the edge disappeared from the graph.",
        implementation:
          "Mapped compiled outputs back to captured source files when exactly one source could produce them, and left ambiguous matches unresolved. Findings comparisons now report when a build output appears, disappears or maps to a different source, and saved change questions recheck output presence. Regression tests cover workspace configuration and build-output changes.",
        outcome:
          "Imports between built workspace packages can now appear as edges in the architecture graph when a single captured source maps to the output, so its coupling rules can see those dependencies.",
        areas: [
          "TypeScript Compiler API",
          "Static analysis",
          "Module resolution",
          "Monorepo architecture",
          "Dependency graphs",
          "Regression testing",
        ],
        links: [
          {
            label: "Original issue #1776",
            href: "https://github.com/tt-a1i/archify/issues/1776",
            ariaLabel: "Original issue #1776: the Archify bug report on GitHub",
          },
        ],
        image: {
          src: "/open-source-media/archify-pr-1825.webp",
          width: 1200,
          height: 630,
          alt: "Archify contributor card for alipajand: contributor 103, Code Analysis, first merge December 18, 2026",
          caption:
            "Archify’s GitHub Actions bot generated this card when #1825 merged, so it counts one pull request. It is automated recognition; it is not a maintainer endorsement.",
        },
      },
      {
        number: 2165,
        heading: "Making workflow diagram routing errors actionable",
        expertise: "Diagram tooling and developer diagnostics",
        plainSummary:
          "When a label blocked a connection in a workflow diagram, the error didn’t say which label. It now names it, and suggests moving a group only when that is known to work.",
        problem:
          "In a version 2 workflow diagram, the label of a group, lane or phase can sit in the path of a connection. The error named only the rule that failed, so the author couldn’t tell which label was in the way or which part of the route it blocked.",
        implementation:
          "The error now identifies the blocking label and the blocked segment or edge label. When it is a group label, Archify tries other starting columns for the group and compiles the whole diagram with the change. It suggests a position only if the diagram compiles, the group keeps exactly the same nodes and every node stays in its group.",
        outcome:
          "The author knows which label to look at and, when a safe move is found, gets an edit that has already been checked. Otherwise the label is still named and no group move is offered. Routing rules and diagrams that already compiled are unchanged.",
        areas: [
          "Developer diagnostics",
          "Diagram layout",
          "Constraint checking",
          "JavaScript",
          "Regression testing",
        ],
        links: [
          {
            label: "Original issue #821",
            href: "https://github.com/tt-a1i/archify/issues/821",
            ariaLabel: "Original issue #821: the Archify bug report on GitHub",
          },
        ],
      },
    ],
    externalReferences: [
      {
        title: "My Archify pull requests",
        body: "Every pull request I have opened on tt-a1i/archify, with its current status on GitHub.",
        href: "https://github.com/tt-a1i/archify/pulls?q=is%3Apr+author%3Aalipajand",
        linkLabel: "View my pull requests",
        linkAriaLabel: "View my pull requests to Archify on GitHub",
      },
    ],
  },
  {
    title: "next-intl",
    repository: "amannn/next-intl",
    summary:
      "next-intl is an internationalization library for Next.js. I fixed its navigation types, which rejected valid links once a union held more than 25 localized pathnames.",
    role: "Pull request author",
    format: "Internationalization for Next.js · TypeScript · MIT license",
    contribution:
      "The fix groups pathnames by their dynamic segments so TypeScript compares far fewer cases. Wrong or missing params are still rejected, and the runtime code does not change.",
    resumeLine:
      "Fixed navigation types that rejected valid links across more than 25 localized routes sharing the same parameters.",
    highlights: [
      {
        number: 2620,
        heading: "Typed links across large sets of localized routes",
        expertise: "TypeScript type systems",
        plainSummary:
          "next-intl adds translations and localized URLs to Next.js apps. Its typed links rejected valid code when a link could point to any of more than 25 routes. My fix accepts those routes when they take the same parameters, and still catches wrong ones.",
        problem:
          "With localized pathnames, a value that could be any of more than 25 valid routes failed type-checking in Link, useRouter, getPathname and redirect. TypeScript stops comparing an object with a discriminated union beyond 25 combinations, and the href type had one member per route.",
        implementation:
          "Routes are grouped by their dynamic segments, so the href type has one member per group instead of one per route. The change is limited to types: the public signatures and the emitted JavaScript stay the same.",
        outcome:
          "Large sets of routes that share the same params type-check, and wrong or missing params are still rejected. Routes with different dynamic segments still reach TypeScript’s limit, and a link to a single route takes the compiler more type instantiations.",
        areas: [
          "TypeScript",
          "Discriminated unions",
          "Library types",
          "Next.js routing",
          "Compiler performance",
          "Type tests",
        ],
        links: [
          {
            label: "Related issue #726",
            href: "https://github.com/amannn/next-intl/issues/726",
            ariaLabel: "Related issue #726: the next-intl report on GitHub",
          },
        ],
      },
    ],
    externalReferences: [
      {
        title: "My next-intl pull requests",
        body: "Every pull request I have opened on amannn/next-intl, with its current status on GitHub.",
        href: "https://github.com/amannn/next-intl/pulls?q=is%3Apr+author%3Aalipajand",
        linkLabel: "View my pull requests",
        linkAriaLabel: "View my pull requests to next-intl on GitHub",
      },
    ],
  },
  {
    title: "career-ops",
    repository: "career-ops-hq/career-ops",
    summary:
      "An open-source AI job search agent that scores roles against a CV, tailors application materials, and leaves Submit to the user. I am a member of the career-ops-hq organization and contribute to its web app, job-board providers, and agent docs.",
    role: "Organization member",
    format: "AI job search agent · Next.js web app · MIT license",
    contribution:
      "I added a warning when the installed web app falls behind the target release. My CV Studio pull request puts the job description and saved report beside the editor so someone can check a draft without leaving it.",
    highlights: [
      {
        number: 9100,
        heading: "Limiting what a background worker can do",
        expertise: "Security and least privilege",
        plainSummary:
          "career-ops runs AI command-line tools as background workers. Gemini workers weren’t limited to the tools their task needs. They now are, and the app won’t start one when it can see the limits wouldn’t apply.",
        problem:
          "The web app already limited Claude, Codex and Pi workers by capability, but not Gemini CLI. Without those limits, a worker that only needed to read could write files and start MCP servers from the user’s configuration.",
        implementation:
          "Each Gemini worker runs under a policy file generated from its capability record and passed so that it outranks user and workspace rules. MCP servers and extensions never start. The app refuses to launch a worker where it can see the policy would not hold, such as an older Gemini version or configured hooks.",
        outcome:
          "Gemini workers get the same kind of tool-level limits as the others. I tested them on macOS against two Gemini CLI versions with a deliberately hostile configuration. This restricts the tools a model is given; it is not an operating-system sandbox.",
        areas: [
          "Least privilege",
          "Tool permissions",
          "Node.js",
          "Policy generation",
          "Adversarial testing",
        ],
        links: [],
      },
    ],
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
    title: "GitBot Library",
    titleInText: "the GitBot Library",
    repository: "gitbot-hq/Library",
    summary:
      "GitBot publishes community-built tools in its Marketplace. I contributed Agent Readiness Doctor to the Library.",
    role: "Pull request author",
    format: "GitBot Marketplace tool",
    timelineOnly: true,
    contribution:
      "The tool checks a repository’s instructions against its code and presents proposed edits for review.",
  },
  {
    title: "Meshery",
    repository: "meshery/meshery",
    summary:
      "Meshery is a CNCF cloud native manager for Kubernetes infrastructure, written in Go with a React UI. I opened a pull request to the instructions its repository gives AI coding agents, which named Makefile targets that do not exist.",
    role: "Pull request author",
    format: "Cloud native manager · Go and React · Apache 2.0 license",
    contribution:
      "I check agent instructions against the build they describe: every replacement command is one the repository’s Makefile, AGENTS.md or CI workflow already runs.",
    externalReferences: [
      {
        title: "My Meshery pull requests",
        body: "Every pull request I have opened on meshery/meshery, with its current status on GitHub.",
        href: "https://github.com/meshery/meshery/pulls?q=is%3Apr+author%3Aalipajand",
        linkLabel: "View my pull requests",
        linkAriaLabel: "View my pull requests to Meshery on GitHub",
      },
    ],
  },
  {
    title: "Next.js",
    repository: "vercel/next.js",
    summary:
      "The React framework. I opened a fix to its Adapter API, the contract deployment platforms use to run Next.js applications.",
    role: "Pull request author",
    format: "React framework · TypeScript monorepo · MIT license",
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
    title: "Supabase",
    repository: "supabase/supabase",
    summary:
      "Supabase is an open-source Postgres development platform. I opened a pull request to its SSL enforcement guide, which told readers to put the CA certificate in a directory libpq does not read.",
    role: "Pull request author",
    format: "Postgres development platform · TypeScript monorepo · Apache 2.0 license",
    offResume: true,
    contribution:
      "I reproduce a documentation bug before correcting it. The guide’s own steps failed against a local PostgreSQL server with TLS, and each change made in review was tested the same way.",
    externalReferences: [
      {
        title: "My Supabase pull requests",
        body: "Every pull request I have opened on supabase/supabase, with its current status on GitHub.",
        href: "https://github.com/supabase/supabase/pulls?q=is%3Apr+author%3Aalipajand",
        linkLabel: "View my pull requests",
        linkAriaLabel: "View my pull requests to Supabase on GitHub",
      },
    ],
  },
  {
    title: "Vercel AI SDK",
    titleInText: "the Vercel AI SDK",
    repository: "vercel/ai",
    summary:
      "Vercel's open-source TypeScript toolkit for building AI applications and agents. I opened a pull request on its streaming and agent internals, starting with how subagent tool output streams to the UI.",
    role: "Pull request author",
    format: "TypeScript AI toolkit · monorepo · Apache 2.0 license",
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
];

export const OPEN_SOURCE_REPOSITORY_LABELS: Record<UpstreamRepository, string> = {
  "VoltAgent/awesome-design-md": "awesome-design-md",
  "vercel/next.js": "Next.js",
  "vercel/ai": "Vercel AI SDK",
  "storybookjs/storybook": "Storybook",
  "career-ops-hq/career-ops": "career-ops",
  "gitbot-hq/Library": "GitBot Library",
  "tt-a1i/archify": "Archify",
  "meshery/meshery": "Meshery",
  "amannn/next-intl": "next-intl",
  "supabase/supabase": "Supabase",
};

export const openSourceUpstreamRepositoryUrl = (project: OpenSourceUpstreamProject): string =>
  `https://github.com/${project.repository}`;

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

export const OPEN_SOURCE_ACTIVITY_HEADING = "Activity by month";
export const OPEN_SOURCE_ACTIVITY_ID = "activity";
export const OPEN_SOURCE_ACTIVITY_LEDE =
  "The chart shows months when I opened pull requests or issues in public repositories owned by others. The table includes quiet months too.";
export const OPEN_SOURCE_ACTIVITY_SERIES_LABELS = {
  merged: "Merged",
  open: "Open",
  closed: "Closed",
} as const;
export const OPEN_SOURCE_ACTIVITY_TABLE_SUMMARY = "Show the numbers";
export const OPEN_SOURCE_ACTIVITY_TABLE_REGION_LABEL = "Contributions by month, scrollable";
export const OPEN_SOURCE_ACTIVITY_TABLE_HEADERS = {
  month: "Month opened",
  merged: "Merged",
  open: "Open",
  closed: "Closed",
  total: "Total",
} as const;
export const OPEN_SOURCE_ACTIVITY_EVIDENCE_SOURCE =
  "Counted from the committed GitHub snapshot in data/contributionsSnapshot.json.";
export const openSourceActivityCaption = (first: string, last: string, asOf: string): string =>
  `Pull requests and issues opened per month, ${first} to ${last}, by status on GitHub as of ${asOf}`;
export const openSourceActivityRowLabel = (
  month: string,
  counts: { merged: number; open: number; closed: number }
): string => `${month}: ${counts.merged} merged, ${counts.open} open, ${counts.closed} closed`;

export const OPEN_SOURCE_UPSTREAM_ID = "upstream";
export const OPEN_SOURCE_UPSTREAM_HEADING = "Upstream projects";
export const OPEN_SOURCE_UPSTREAM_LEDE =
  "Selected projects with pull requests and issues I opened from 2026 onward. The timeline below includes earlier work and other public repositories.";
export const OPEN_SOURCE_UPSTREAM_ROLE_LABEL = "Role";
export const OPEN_SOURCE_HIGHLIGHT_FIELDS = {
  problem: "Problem",
  implementation: "Implementation",
  outcome: "Outcome",
  areas: "Technical areas",
} as const;
export const openSourceHighlightPullLabel = (number: number): string => `Pull request #${number}`;
export const openSourceHighlightPullAriaLabel = (projectTitle: string, number: number): string =>
  `Open ${projectTitle} pull request #${number} on GitHub`;
export const openSourceHighlightReleaseLabel = (tag: string): string => `Release ${tag}`;
export const openSourceHighlightReleaseAriaLabel = (projectTitle: string, tag: string): string =>
  `Release ${tag}: ${projectTitle} release notes on GitHub`;
export const openSourceUpstreamListLabel = (projectTitle: string): string =>
  `My ${projectTitle} pull requests and issues`;
/** A card lists its newest items; the timeline holds the rest. */
export const OPEN_SOURCE_UPSTREAM_SHOWN = 3;
export const openSourceUpstreamViewAllLabel = (total: number): string => `View all ${total}`;
export const openSourceUpstreamViewAllAriaLabel = (projectTitle: string, total: number): string =>
  `View all ${total} ${projectTitle} pull requests and issues`;

export const OPEN_SOURCE_TIMELINE_ID = "contributions";
export const OPEN_SOURCE_TIMELINE_HEADING = "Pull requests and issues";
export const OPEN_SOURCE_TIMELINE_LEDE =
  "Public pull requests and issues I opened outside my own repositories, newest first. GitHub supplies the titles, statuses and dates. I wrote the technical summaries where shown.";
export const openSourceFreshnessLabel = (date: string): string =>
  `Status from GitHub as of ${date}`;

export const OPEN_SOURCE_FILTERS_LABEL = "Filter contributions";
export const OPEN_SOURCE_FILTER_SEARCH_LABEL = "Search";
export const OPEN_SOURCE_FILTER_SEARCH_PLACEHOLDER = "Title, number or topic";
export const OPEN_SOURCE_FILTER_REPOSITORY_LABEL = "Repository";
export const OPEN_SOURCE_FILTER_REPOSITORY_ALL = "All repositories";
export const OPEN_SOURCE_FILTER_TYPE_LABEL = "Contribution type";
export const OPEN_SOURCE_FILTER_TYPE_ALL = "All types";
export const OPEN_SOURCE_FILTER_STATUS_LABEL = "Status";
export const OPEN_SOURCE_FILTER_STATUS_ALL = "All";
export const OPEN_SOURCE_FILTER_CLEAR_LABEL = "Clear filters";
export const OPEN_SOURCE_FILTER_EMPTY = "No contributions match these filters.";
export const openSourceResultCount = (shown: number, total: number): string =>
  shown === total
    ? `${total} ${total === 1 ? "contribution" : "contributions"}`
    : `${shown} of ${total} contributions`;

export const OPEN_SOURCE_CONTRIBUTION_SUMMARY_LABEL = "Technical summary";
export const OPEN_SOURCE_CONTRIBUTION_FIELDS = {
  problem: "Problem",
  summary: "What it does",
  evidence: "Verification",
  domain: "Domain",
} as const;
export const OPEN_SOURCE_KIND_LABELS = { pr: "Pull request", issue: "Issue" } as const;
export const OPEN_SOURCE_STATUS_LABELS = {
  open: "Open",
  draft: "Draft",
  merged: "Merged",
  closed: "Closed",
  closedUnmerged: "Closed, not merged",
} as const;
export const OPEN_SOURCE_DATE_LABELS = {
  opened: "Opened",
  merged: "merged",
  released: "released in",
  closed: "closed",
} as const;
export const OPEN_SOURCE_GITHUB_LINK_SUFFIX = " on GitHub";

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
  "Storybook",
  "Archify",
  "career-ops",
  "Next.js",
  "Vercel AI SDK",
  "Meshery",
  "next-intl",
  "Supabase",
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
