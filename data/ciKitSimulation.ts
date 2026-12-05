import type { ArchitectureDiagramSpec, ArchitectureNodeKind } from "utils/architectureDiagram";
import type {
  ComponentState,
  FallbackCause,
  JobCosts,
  JobReason,
  PlannerComponent,
  PlannerJob,
  PlannerModel,
  PropagationStep,
  StrategyId,
} from "utils/ciPlanner";

/*
 * The synthetic repository behind the ci-kit planner simulation. Every name, path, dependency
 * and minute here is invented to illustrate the rules; none of it was measured on ci-kit or on a
 * real repository.
 */

interface SimulatedComponent extends PlannerComponent {
  kind: ArchitectureNodeKind;
  col: number;
  row: number;
  detail: string;
}

interface SimulatedJob extends PlannerJob {
  /** Synthetic minutes per run, the simulation's default parameter. */
  minutes: number;
}

const COMPONENTS: readonly SimulatedComponent[] = [
  {
    id: "utils",
    label: "Shared utilities",
    paths: ["packages/utils/"],
    dependsOn: [],
    kind: "package",
    col: 0,
    row: 0,
    detail: "Date, number and string helpers that the shared UI builds on.",
  },
  {
    id: "ui",
    label: "Shared UI",
    paths: ["packages/ui/"],
    dependsOn: ["utils"],
    kind: "package",
    col: 1,
    row: 0,
    detail: "The component library the web app renders.",
  },
  {
    id: "web",
    label: "Web app",
    paths: ["apps/web/"],
    dependsOn: ["ui"],
    kind: "app",
    col: 2,
    row: 0,
    detail: "The browser app customers use.",
  },
  {
    id: "db",
    label: "Database",
    paths: ["db/"],
    dependsOn: [],
    kind: "store",
    col: 0,
    row: 1,
    detail: "The schema and its migrations.",
  },
  {
    id: "api",
    label: "API",
    paths: ["apps/api/"],
    dependsOn: ["db"],
    kind: "service",
    col: 1,
    row: 1,
    detail: "The HTTP API. It reads and writes the database.",
  },
  {
    id: "infra",
    label: "Infrastructure",
    paths: ["infra/"],
    dependsOn: ["api"],
    kind: "infra",
    col: 2,
    row: 1,
    detail: "Terraform that deploys the API.",
  },
  {
    id: "docs",
    label: "Documentation",
    paths: ["docs/"],
    dependsOn: [],
    kind: "docs",
    col: 0,
    row: 2,
    detail: "Guides and reference pages.",
  },
  {
    id: "ci",
    label: "CI configuration",
    paths: [".github/"],
    dependsOn: [],
    policy: true,
    kind: "config",
    col: 1,
    row: 2,
    detail: "The workflow and the planner's config: the rules that decide what runs.",
  },
];

/** A drawing-only node: no component owns these files, so the planner can't place them. */
export const CI_PLANNER_UNMAPPED_NODE = "unmapped";

export const CI_PLANNER_JOBS: readonly SimulatedJob[] = [
  { id: "lint", label: "Lint and typecheck", components: [], alwaysRun: true, minutes: 3 },
  { id: "utils-test", label: "Utilities tests", components: ["utils"], minutes: 2 },
  { id: "ui-test", label: "UI tests", components: ["ui"], minutes: 5 },
  { id: "web-test", label: "Web app tests", components: ["web"], minutes: 8 },
  { id: "db-check", label: "Migration check", components: ["db"], minutes: 6 },
  { id: "api-test", label: "API tests", components: ["api"], minutes: 9 },
  { id: "infra-plan", label: "Infrastructure plan", components: ["infra"], minutes: 4 },
  { id: "docs-check", label: "Docs link check", components: ["docs"], minutes: 1 },
];

export const CI_PLANNER_MODEL: PlannerModel = { components: COMPONENTS, jobs: CI_PLANNER_JOBS };

export const CI_PLANNER_DEFAULT_COSTS: JobCosts = {
  jobs: Object.fromEntries(CI_PLANNER_JOBS.map((job) => [job.id, job.minutes])),
  plan: 1,
  result: 1,
};

export const CI_PLANNER_MAX_MINUTES = 240;

export interface SimulatedFileGroup {
  directory: string;
  files: readonly string[];
}

export const CI_PLANNER_FILES: readonly SimulatedFileGroup[] = [
  {
    directory: "apps/",
    files: ["apps/web/app/checkout/page.tsx", "apps/api/src/routes/orders.ts"],
  },
  {
    directory: "packages/",
    files: ["packages/ui/src/button.tsx", "packages/utils/src/format-date.ts"],
  },
  { directory: "db/", files: ["db/migrations/0042_orders_index.sql"] },
  { directory: "infra/", files: ["infra/api/main.tf"] },
  { directory: "docs/", files: ["docs/getting-started.md"] },
  { directory: ".github/", files: [".github/workflows/ci.yml", ".github/ci-kit.json"] },
  { directory: "scripts/", files: ["scripts/seed-demo.sh"] },
];

export const CI_PLANNER_ALL_FILES: readonly string[] = CI_PLANNER_FILES.flatMap((g) => g.files);

/** A change to the shared utilities: it reaches the web app two dependencies away. */
export const CI_PLANNER_DEFAULT_SELECTION: readonly string[] = [
  "packages/utils/src/format-date.ts",
];

export const CI_PLANNER_GRAPH: ArchitectureDiagramSpec = {
  id: "ci-planner-graph",
  title: "What a change reaches in the synthetic repository",
  caption:
    "Arrows point from a component to the components that depend on it: the direction a change travels.",
  evidence: "simulated",
  note: "A synthetic repository with hand-declared dependencies, not one ci-kit was run on.",
  nodes: [
    ...COMPONENTS.map(({ id, label, kind, col, row, detail }) => ({
      id,
      label,
      kind,
      col,
      row,
      detail,
    })),
    {
      id: CI_PLANNER_UNMAPPED_NODE,
      label: "Unmapped files",
      kind: "external",
      col: 2,
      row: 2,
      detail: "A file outside every component, such as a new script at the repository root.",
    },
  ],
  edges: COMPONENTS.flatMap((component) =>
    component.dependsOn.map((dependency) => ({
      from: dependency,
      to: component.id,
      kind: "impact" as const,
    }))
  ),
};

const COMPONENT_LABELS = new Map(COMPONENTS.map(({ id, label }) => [id, label]));
const JOB_LABELS = new Map(CI_PLANNER_JOBS.map(({ id, label }) => [id, label]));

export const ciComponentLabel = (id: string): string => COMPONENT_LABELS.get(id) ?? id;
export const ciJobLabel = (id: string): string => JOB_LABELS.get(id) ?? id;

const list = (items: readonly string[]): string =>
  items.length <= 1
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

export const ciFallbackCauseText = (cause: FallbackCause): string =>
  cause.kind === "unmapped"
    ? `${cause.path} is outside every component, so the planner can't tell what it affects.`
    : `${cause.path} changes CI configuration, the rules that decide what runs.`;

export const ciJobReasonText = (reason: JobReason, job: PlannerJob): string => {
  switch (reason.kind) {
    case "always-run":
      return "Runs on every plan.";
    case "changed":
      return `${ciComponentLabel(reason.component)} changed: ${list(reason.files)}.`;
    case "affected":
      return `Reached through ${reason.chain.map(ciComponentLabel).join(" → ")}.`;
    case "fallback":
      return `Runs anyway: ${reason.causes.map(ciFallbackCauseText).join(" ")}`;
    case "not-affected":
      return `No change reaches ${list(job.components.map(ciComponentLabel))}.`;
  }
};

export const CI_COMPONENT_STATE_LABELS: Record<ComponentState, string> = {
  changed: "Changed",
  affected: "Affected",
  unaffected: "Not affected",
  fallback: "Runs anyway",
};

export const CI_JOB_STATE_LABELS = {
  required: "Required",
  skipped: "Skipped",
  fallback: "Runs anyway",
} as const;

export type CiJobState = keyof typeof CI_JOB_STATE_LABELS;

export const ciPlanSummary = (mode: "impact" | "full", required: number, total: number): string =>
  mode === "full"
    ? `Full plan: all ${total} jobs run.`
    : `Impact plan: ${required} of ${total} jobs required, ${total - required} skipped.`;

export const ciPropagationStepText = (
  step: PropagationStep,
  mode: "impact" | "full",
  causes: readonly FallbackCause[]
): string => {
  const names = list(step.nodes.map(ciComponentLabel));
  if (mode === "full") {
    if (step.depth === 0) {
      const changed = names ? ` ${names} changed.` : "";
      return `${causes.map(ciFallbackCauseText).join(" ")}${changed}`;
    }
    return `Fallback: the jobs of ${names} run too.`;
  }
  if (step.depth === 0) return `${names} changed.`;
  const via = list(
    [...new Set(step.edges.map((edge) => edge.split("->")[0]))].map(ciComponentLabel)
  );
  return `${step.depth} ${step.depth === 1 ? "dependency" : "dependencies"} away: ${names}, through ${via}.`;
};

export const ciPlannerAnnouncement = (
  mode: "impact" | "full",
  required: number,
  total: number,
  minutes: number
): string =>
  `${ciPlanSummary(mode, required, total)} About ${formatMinutes(minutes)} estimated job-minutes.`;

export const formatMinutes = (minutes: number): string =>
  Number.isInteger(minutes) ? String(minutes) : minutes.toFixed(1);

export const CI_PLANNER_COPY = {
  lead: "Pick the files a pull request changes. The simulation applies ci-kit's rules to a small synthetic monorepo: it maps each file to the component that owns it, follows the components that depend on it, and decides which jobs are required. Anything it can't place runs every job.",
  differencesSummary: "How this simulation differs from ci-kit",
  differences: [
    "The repository, its files, its dependencies and its job-minutes are invented. ci-kit reads the change from git and the dependencies from the repository's own manifests, in nine ecosystems, at the base commit and in the checkout.",
    "It has two modes, impact and full. ci-kit also plans draft, conflict and Markdown-only changes, merge queues and draft profiles.",
    "A change to CI configuration runs every job here. In ci-kit, with config-source: base, the plan and the judge read the config from the base branch, and the protected verifier refuses to pass a pull request that changes the workflow or config without a maintainer's approval.",
    "The judge here checks one run's job results. ci-kit's CI result also checks that the plan fits the event, can check or recompute the plan's evidence, and compares the result job's needs with trusted inventories.",
    "Nothing here runs ci-kit's code: its planner reads a git checkout and isn't published on npm, so the page carries its own small model of the rules, with tests.",
  ],
  filesLegend: "Changed files",
  filesHint: "Select one or more files. Each one shows the component that owns it.",
  noScript:
    "JavaScript is off, so this shows the default change. The results below are computed for it.",
  loadFailed: "The interactive simulation didn't load. The default change is shown below.",
  ownerNone: "no component",
  resetSelection: "Default change",
  clearSelection: "Clear",
  graphLabel: "Dependency graph",
  stateLegendLabel: "Component states",
  graphHint: "Select a component for details. Arrow keys move between components.",
  play: "Play",
  pause: "Pause",
  replay: "Replay",
  stepBack: "Back",
  stepForward: "Next",
  showAll: "Show result",
  stepsLabel: "Propagation",
  stepStatus: (index: number, total: number) => `Step ${index + 1} of ${total}`,
  stepAll: "Result",
  noChange: "No file selected: only the always-run job runs.",
  planHeading: "Plan",
  modeLabel: "Mode",
  reasonLabel: "Reason",
  impactReason: "Every changed file belongs to a component, so the plan follows their dependents.",
  componentsHeading: "Components",
  requiredHeading: "Required jobs",
  skippedHeading: "Skipped jobs",
  noneSkipped: "None: every job runs.",
  depth: (depth: number) =>
    depth === 0 ? "changed" : `${depth} ${depth === 1 ? "dependency" : "dependencies"} away`,
  verifyHeading: "Required verification",
  verifyLead:
    "A skipped job reads as passing on GitHub. Make one required job skip by mistake, as a wrong if: condition would, and compare the two gates.",
  missingLabel: "Required job that skips by mistake",
  missingNone: "None",
  judgeLabel: "With CI result as the one required check",
  noJudgeLabel: "With each job as its own required check",
  passed: "Passes",
  failed: "Fails",
  judgePass: "Every required job succeeded.",
  judgeFail: (job: string) => `${job} was required and skipped, so CI result fails.`,
  noJudgePass: "No job failed, so the merge is allowed.",
  noJudgeMissing: (job: string) =>
    `${job} skipped, which GitHub counts as passing, so the merge is allowed without it.`,
  verdictOk: "ok",
  verdictFail: "FAIL",
  costLabel: "Estimated job-minutes",
  costNote: (full: string) => `Planning and judging included. Running every job: ${full}.`,
  detailClose: "Close details",
  detailFiles: "Changed files",
  detailDependsOn: "Depends on",
  detailDependents: "Depended on by",
  detailJobs: "Jobs",
  detailNone: "None",
} as const;

export const CI_STRATEGY_COPY: Record<StrategyId, { label: string; detail: string }> = {
  full: {
    label: "Full execution",
    detail: "Every job on every change.",
  },
  dependency: {
    label: "Dependency-aware",
    detail: "Only the jobs the changed components reach. A file it can't place selects nothing.",
  },
  fallback: {
    label: "Conservative fallback",
    detail:
      "Dependency-aware, but a file it can't place or a CI configuration change runs everything.",
  },
  verification: {
    label: "Required verification",
    detail: "The fallback plan, plus a judge that fails when a required job didn't succeed.",
  },
};

export const CI_COMPARISON_COPY = {
  heading: "Four ways to run the same change",
  lead: "The same selected files, planned four ways. Edit the minutes to see how the estimates move; the safety columns don't depend on them.",
  caption:
    "Synthetic component costs and simplified dependencies. Illustrates estimated aggregate CI job-minutes, not actual ci-kit measurements or elapsed pipeline time.",
  columns: {
    strategy: "Strategy",
    jobs: "Jobs run",
    minutes: "Est. job-minutes",
    unsure: "Unplaceable file or CI change",
    missing: "Required job skipped by mistake",
  },
  runsAll: "Runs every job",
  runsNone: "Selects nothing for it",
  missed: (jobs: string) => `Skips ${jobs}`,
  caught: "Fails the required check",
  notCaught: "Passes unnoticed",
  jobsOf: (run: number, total: number) => `${run} of ${total}`,
  parametersSummary: "Simulation parameters: minutes per job",
  parametersLead:
    "Synthetic estimates. The plan job runs in the three planned strategies; CI result runs only with required verification.",
  planJob: "Plan job",
  resultJob: "CI result",
  minutesUnit: "min",
  invalid: `Enter a number from 0 to ${CI_PLANNER_MAX_MINUTES}.`,
  resetMinutes: "Reset minutes",
} as const;
