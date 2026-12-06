/*
 * Copy for /engineering/quality. Every figure on the page comes from data/qualitySnapshot.json,
 * written by `pnpm data:quality`; this file holds only the words around them.
 */

export const QUALITY_PATH = "/engineering/quality";

export const QUALITY_META_TITLE = "Engineering quality — Ali Pajand · Senior Software Engineer";

export const QUALITY_META_DESCRIPTION =
  "The tests, page-weight budgets, accessibility checks and CI behind alipajand.com, measured from a committed snapshot that names the commit and date it describes.";

export const QUALITY_SUMMARY =
  "Tests, budgets, accessibility checks and CI for this site, from a committed snapshot.";

export const QUALITY_PAGE_LABEL = "Engineering quality";

export const QUALITY_TITLE = "How this site is checked";

export const QUALITY_LEDE = [
  "What this site's own checks report: unit and browser tests, JavaScript and CSS budgets, accessibility scans, and the CI that runs them before a change merges.",
  "Every figure comes from one snapshot that pnpm data:quality collects from a clean commit and that is committed with the code. Nothing is typed in by hand and nothing is fetched when the page loads. Each figure is labelled measured (taken from the build or a test run) or reported (read from configuration or from GitHub).",
];

export const QUALITY_COMMIT_LABEL = "Measured at";

export const QUALITY_COLLECTED_LABEL = "Collected";

export const QUALITY_DEPLOY_NOTE =
  "The deployed site may be built from a later commit; production deployments are not read.";

export const QUALITY_STALE_AFTER_DAYS = 30;

export const qualityStaleNotice = (days: number): string =>
  `This snapshot is ${days} days old, so the figures may no longer match the site you are reading.`;

export const QUALITY_SECTION_INDEX_LABEL = "Sections on this page";

export const QUALITY_SECTIONS = {
  glance: { id: "at-a-glance", title: "At a glance" },
  reliability: { id: "reliability", title: "Reliability" },
  performance: { id: "performance", title: "Performance" },
  accessibility: { id: "accessibility", title: "Accessibility" },
  architecture: { id: "architecture", title: "Architecture" },
  release: { id: "release", title: "Release process" },
  history: { id: "history", title: "History" },
  method: { id: "method", title: "Method and limits" },
} as const;

export const QUALITY_GLANCE_LABELS = {
  unit: "Unit and component tests",
  coverage: "Line coverage",
  browser: "Browser tests",
  ci: "CI at this commit",
  homeJs: "Home page JavaScript",
  advisories: "Advisories, production dependencies",
} as const;

export const qualityPassing = (passed: number, total: number): string =>
  `${passed.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} passing`;

export const qualitySpecCount = (tests: number, specs: number): string =>
  `${tests.toLocaleString("en-US")} in ${specs} spec files`;

export const qualityOfBudget = (size: string, budget: string): string => `${size} of ${budget}`;

export const QUALITY_CI_STATES = {
  unavailable: "Not available",
  none: "No finished runs",
  passed: (count: number) => `All ${count} workflows passed`,
  failed: (failed: number, count: number) => `${failed} of ${count} workflows did not pass`,
} as const;

export const QUALITY_SOURCES = {
  jest: "Jest, run by pnpm data:quality",
  build: "a production build, gzip level 9",
  playwright: "playwright test --list",
  vitals: "e2e/vitals.e2e.ts on a local production build",
  gates: "e2e/qualityGates.ts",
  github: "GitHub Actions runs for this commit",
  workflows: "the workflow files in .github/workflows",
  audit: "pnpm audit",
  source: "the source tree and build manifests",
} as const;

export const QUALITY_RELIABILITY = {
  lede: "Jest runs the unit and component tests; Playwright runs the browser tests in CI on Linux, split across parallel shards.",
  unitCaption: "Jest results",
  unitHeaders: {
    suites: "Suites",
    tests: "Tests",
    passed: "Passed",
    failed: "Failed",
    skipped: "Skipped",
  },
  coverageCaption: (files: number) => `Coverage across ${files} source files`,
  coverageHeaders: { measure: "Measure", covered: "Covered", total: "Total", share: "Share" },
  coverageLabels: {
    lines: "Lines",
    statements: "Statements",
    functions: "Functions",
    branches: "Branches",
  },
  coverageNote:
    "Every source file under app, components, data, features, scripts and utils counts, including files no test imports. CI does not run coverage, so these figures are reported, not enforced.",
  runsCaption: "GitHub Actions runs for this commit",
  runsHeaders: {
    workflow: "Workflow",
    event: "Trigger",
    result: "Result",
    jobs: "Jobs passed",
    duration: "Duration",
  },
  runsNone: "No GitHub Actions run had finished for this commit when the snapshot was collected.",
  runsUnavailable: "GitHub Actions could not be reached when the snapshot was collected.",
  runLink: (workflow: string) => `${workflow} run on GitHub`,
  browsersCaption: "Browser tests by engine",
  browsersHeaders: { browser: "Engine", tests: "Tests" },
  browserNames: { chromium: "Chromium", webkit: "WebKit", firefox: "Firefox" },
  browsersNote:
    "Every suite runs in Chromium. A test counts as WebKit or Firefox when its title or group names that browser; those tests launch it themselves. These are the tests that exist at this commit; whether they passed is the E2E workflow's result above.",
  inventorySummary: "Every browser test spec",
  inventoryCaption: "Browser tests per spec file",
  inventoryHeaders: {
    spec: "Spec",
    area: "Area",
    tests: "Tests",
    webkit: "WebKit",
    firefox: "Firefox",
    visual: "Visual",
  },
} as const;

export const QUALITY_SPEC_AREAS = {
  accessibility: "Accessibility",
  motion: "Motion and vitals",
  layout: "Layout and visual",
  features: "Pages and features",
} as const;

export type QualitySpecArea = keyof typeof QUALITY_SPEC_AREAS;

/** Specs outside this list count as pages and features. */
export const QUALITY_SPEC_AREA_BY_FILE: Readonly<Record<string, QualitySpecArea>> = {
  "a11y.e2e.ts": "accessibility",
  "theme.e2e.ts": "accessibility",
  "keyboard.e2e.ts": "accessibility",
  "contrast-pixels.e2e.ts": "accessibility",
  "scene-contrast.e2e.ts": "accessibility",
  "touch-targets.e2e.ts": "accessibility",
  "scroll-regions.e2e.ts": "accessibility",
  "motion.e2e.ts": "motion",
  "vitals.e2e.ts": "motion",
  "responsive.e2e.ts": "layout",
  "visual.e2e.ts": "layout",
};

export const QUALITY_PERFORMANCE = {
  lede: "Each page's first-load JavaScript and CSS, measured from a production build and held to a budget per kind of page. Both budgets fail CI.",
  classesCaption: "Page weight by kind of page, largest page in each, gzip",
  classesHeaders: {
    pages: "Pages",
    count: "Count",
    rendering: "Rendering",
    js: "JavaScript",
    jsBudget: "Budget",
    css: "CSS",
    status: "Status",
  },
  withinBudget: "Within budget",
  overBudget: "Over budget",
  reportedOnly: "Reported only",
  notBudgeted: "Not budgeted",
  lazy: (count: number, largest: string, budget: string) =>
    `${count} more chunks load only when a page needs them, such as lab experiments and the ci-kit simulator. The largest is ${largest}; the limit per chunk is ${budget}.`,
  vitalsCaption: "Lab vitals, one page of each kind",
  vitalsHeaders: {
    page: "Page",
    viewport: "Viewport",
    lcp: "Largest paint",
    cls: "Layout shift",
    longTask: "Longest task",
  },
  vitalsConditions: (machine: string, lcp: string, cls: string, task: string) =>
    `Chromium on ${machine}, a production build served locally, one page at a time, no network or CPU throttling. The suite fails above ${lcp} largest contentful paint or ${cls} cumulative layout shift, or on any task of ${task} or longer. Lab numbers catch regressions; they are not what visitors on slower devices and networks get.`,
  vitalsUnavailable: "The lab vitals run recorded nothing for this snapshot.",
  fieldNote:
    "Interaction to Next Paint and field Core Web Vitals need measurements from real visitors. The site collects none, so neither is shown.",
  routesSummary: "Every prerendered page",
  routesCaption: "First-load size of every prerendered page, gzip",
  routesHeaders: {
    page: "Page",
    rendering: "Rendering",
    js: "JavaScript",
    css: "CSS",
    html: "HTML",
  },
  htmlNote: "HTML is the uncompressed document and has no budget.",
} as const;

export const QUALITY_RENDERING = {
  static: "Static",
  revalidated: (seconds: number) =>
    seconds % 3600 === 0
      ? seconds === 3600
        ? "Static, refreshed hourly"
        : `Static, refreshed every ${seconds / 3600} hours`
      : `Static, refreshed every ${seconds} s`,
  mixed: (staticCount: number, revalidated: number) =>
    `${staticCount} static, ${revalidated} refreshed`,
} as const;

export const QUALITY_ACCESSIBILITY = {
  lede: "axe scans every audited page at a phone and a desktop width in Chromium and WebKit, and again in the light theme, alongside keyboard, contrast and target-size checks.",
  rulesCaption: "How axe is configured",
  rulesLabels: {
    tags: "Rule sets",
    disabled: "Rules switched off",
    known: "Findings allowed to remain",
  },
  areaCaption: "Accessibility suites",
  areaNote:
    "These are automated checks. They catch a known part of WCAG failures and are not a claim of conformance. No manual screen-reader audit is recorded in the repository.",
} as const;

export const QUALITY_ARCHITECTURE = {
  lede: "How the site is built, read from the build manifests and the source tree.",
  labels: {
    pages: "Prerendered pages",
    handlers: "Request handlers",
    modules: "Client modules",
    components: "Shared components",
    typescript: "TypeScript",
    dependencies: "Dependencies",
    advisories: "Known advisories",
    toolchain: "Toolchain",
  },
  pages: (total: number, rendering: string) => `${total}: ${rendering}`,
  handlers: (paths: readonly string[]) =>
    `${paths.length}, rendered per request: ${paths.join(", ")}`,
  modules: (client: number, total: number) =>
    `${client} of ${total} modules in app, components and features run in the browser; the rest render on the server only`,
  components: (count: number) => `${count} in components/hairline`,
  strict: "Strict mode on",
  notStrict: "Strict mode off",
  dependencies: (runtime: number, development: number, installed: number) =>
    `${runtime} runtime and ${development} development dependencies, ${installed} packages installed`,
  advisories: (production: string, all: string) =>
    `Production dependencies: ${production}. Including development tooling such as the linters and test runners: ${all}.`,
  noAdvisories: "none",
  auditUnavailable: "The audit could not run when the snapshot was collected.",
  toolchain: (versions: Record<string, string>) =>
    `Node.js ${versions.node}, Next.js ${versions.next}, React ${versions.react}, TypeScript ${versions.typescript}, Jest ${versions.jest}, Playwright ${versions.playwright}`,
} as const;

export const QUALITY_RELEASE = {
  lede: "The checks a change passes before it merges, read from the hook and workflow files at this commit.",
  hooks: { preCommit: "Before each commit", prePush: "Before each push" },
  triggers: (triggers: readonly string[]) => `Runs on ${triggers.join(", ").replaceAll("_", " ")}`,
  parallel: (count: number) => `${count} in parallel`,
  timeout: (minutes: number) => `${minutes}-minute limit`,
  manual: "Started by hand",
  branchNote:
    "Pull requests run every workflow on Linux. Visual baselines are rendered by a separate job started by hand, and CI fails if a test run writes one. Deploying is a separate step on Vercel, so this page cannot say which commit production serves.",
} as const;

export const QUALITY_HISTORY = {
  caption: "Earlier snapshots",
  headers: {
    collected: "Collected",
    commit: "Commit",
    unit: "Unit tests",
    browser: "Browser tests",
    coverage: "Line coverage",
    homeJs: "Home JavaScript",
  },
  single:
    "History starts with this snapshot. A table of earlier collections appears once there is more than one.",
} as const;

export const QUALITY_METHOD = {
  items: [
    "Tests and coverage: Jest with its JSON and coverage summary reporters, run on the recorded commit.",
    "Page weight: a production build, then every script, script preload and stylesheet each prerendered page's HTML references, gzipped at level 9. Chunks a page loads later are counted separately. Production serves Brotli, so real transfer sizes are somewhat smaller.",
    "Budgets: pnpm budget:js and pnpm budget:css run the same measurement in CI after every build and fail it when a page is over.",
    "Browser tests: the list Playwright reports without running them. Results come from the E2E workflow's runs for the commit.",
    "Lab vitals: e2e/vitals.e2e.ts against the same production build, read from the evidence files it writes.",
    "CI: the GitHub Actions API, keeping finished runs triggered by a pull request or a push.",
    "Dependencies: package.json, pnpm-lock.yaml and pnpm audit, against the advisory database on the collection date.",
  ],
  reproduceLabel: "To collect a new snapshot from a clean checkout",
  reproduceCommand: "pnpm install --frozen-lockfile\npnpm data:quality",
  limitsLabel: "What this page does not cover",
  limits: [
    "Field performance and Interaction to Next Paint: no data from real visitors is collected.",
    "Production: the snapshot describes a commit, not a deployment.",
    "Manual accessibility testing with screen readers or other assistive technology.",
    "Firefox, beyond the tests that launch it by name.",
    "Coverage thresholds: the Jest configuration declares them, but CI does not run coverage.",
  ],
} as const;
