/**
 * A small, deterministic model of change-aware CI planning, for the educational simulation on
 * the ci-kit case study. It follows the rules ci-kit documents (longest-match ownership,
 * dependents followed transitively, anything it cannot place runs every job, and a judge that
 * fails a required job that did not succeed), over a synthetic repository. It is not ci-kit's
 * planner: it reads no git history, manifests or workflow, and has no modes beyond impact and
 * full.
 */

export interface PlannerComponent {
  id: string;
  label: string;
  /** Directory prefixes the component owns, each ending in "/". */
  paths: readonly string[];
  /** Ids of the components this one depends on. */
  dependsOn: readonly string[];
  /** CI configuration: a change here changes the rules, so the plan runs every job. */
  policy?: boolean;
}

export interface PlannerJob {
  id: string;
  label: string;
  /** The components whose change makes this job required. */
  components: readonly string[];
  /** Runs on every plan, like ci-kit's alwaysRun jobs. */
  alwaysRun?: boolean;
}

export interface PlannerModel {
  components: readonly PlannerComponent[];
  jobs: readonly PlannerJob[];
}

export type PlanMode = "impact" | "full";

export type FallbackCause = { kind: "unmapped"; path: string } | { kind: "policy"; path: string };

export type ComponentState = "changed" | "affected" | "unaffected" | "fallback";

export interface ComponentImpact {
  id: string;
  state: ComponentState;
  /** Edges from the nearest changed component; 0 when changed, null when not reached. */
  depth: number | null;
  /** Component ids from a changed component to this one, both ends included. */
  chain: readonly string[];
  /** The changed files the component owns. */
  files: readonly string[];
}

export type JobReason =
  | { kind: "always-run" }
  | { kind: "changed"; component: string; files: readonly string[] }
  | { kind: "affected"; component: string; chain: readonly string[] }
  | { kind: "fallback"; causes: readonly FallbackCause[] }
  | { kind: "not-affected" };

export interface JobDecision {
  id: string;
  required: boolean;
  reason: JobReason;
}

/** One step of the propagation: the components reached at this depth and the edges that reached them. */
export interface PropagationStep {
  depth: number;
  nodes: readonly string[];
  /** Edge keys `dependency->dependent`, the direction a change travels. */
  edges: readonly string[];
}

export interface Plan {
  mode: PlanMode;
  files: readonly { path: string; owner: string | null }[];
  causes: readonly FallbackCause[];
  components: readonly ComponentImpact[];
  jobs: readonly JobDecision[];
  steps: readonly PropagationStep[];
}

export const impactEdgeKey = (from: string, to: string): string => `${from}->${to}`;

export const validatePlannerModel = (model: PlannerModel): string[] => {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const component of model.components) {
    if (ids.has(component.id)) errors.push(`duplicate component "${component.id}"`);
    ids.add(component.id);
    for (const path of component.paths) {
      if (!path.endsWith("/") || path.startsWith("/"))
        errors.push(`component "${component.id}" path "${path}" must be a relative directory`);
    }
  }
  for (const component of model.components) {
    for (const dependency of component.dependsOn) {
      if (!ids.has(dependency))
        errors.push(`component "${component.id}" depends on unknown "${dependency}"`);
      if (dependency === component.id) errors.push(`component "${component.id}" depends on itself`);
    }
  }
  const jobIds = new Set<string>();
  for (const job of model.jobs) {
    if (jobIds.has(job.id)) errors.push(`duplicate job "${job.id}"`);
    jobIds.add(job.id);
    for (const component of job.components) {
      if (!ids.has(component)) errors.push(`job "${job.id}" selects unknown "${component}"`);
    }
    if (!job.alwaysRun && job.components.length === 0)
      errors.push(`job "${job.id}" selects nothing and never runs`);
  }
  return errors;
};

/** The component owning a path: the one with the longest matching directory, as ci-kit does. */
export const ownerOf = (model: PlannerModel, path: string): string | null => {
  let best: { id: string; length: number } | null = null;
  for (const component of model.components) {
    for (const prefix of component.paths) {
      if (path.startsWith(prefix) && (!best || prefix.length > best.length)) {
        best = { id: component.id, length: prefix.length };
      }
    }
  }
  return best?.id ?? null;
};

const dependentsOf = (model: PlannerModel): Map<string, string[]> => {
  const dependents = new Map<string, string[]>(model.components.map(({ id }) => [id, []]));
  for (const component of model.components) {
    for (const dependency of component.dependsOn) {
      dependents.get(dependency)?.push(component.id);
    }
  }
  return dependents;
};

/**
 * Breadth first from the changed components along "is depended on by" edges. A component is
 * visited once, at its shortest depth, so cycles and diamonds terminate and every reached
 * component keeps one shortest chain back to a change.
 */
const propagate = (
  model: PlannerModel,
  changed: readonly string[]
): { reached: Map<string, { depth: number; chain: string[] }>; steps: PropagationStep[] } => {
  const dependents = dependentsOf(model);
  const order = new Map(model.components.map(({ id }, index) => [id, index]));
  const byOrder = (a: string, b: string) => order.get(a)! - order.get(b)!;

  const reached = new Map<string, { depth: number; chain: string[] }>();
  const steps: PropagationStep[] = [];
  let frontier = [...changed].sort(byOrder);
  for (const id of frontier) reached.set(id, { depth: 0, chain: [id] });
  if (frontier.length) steps.push({ depth: 0, nodes: frontier, edges: [] });

  for (let depth = 1; frontier.length > 0; depth += 1) {
    const nodes: string[] = [];
    const edges: string[] = [];
    for (const from of frontier) {
      for (const to of [...dependents.get(from)!].sort(byOrder)) {
        const known = reached.get(to);
        if (known && known.depth < depth) continue;
        edges.push(impactEdgeKey(from, to));
        if (!known) {
          reached.set(to, { depth, chain: [...reached.get(from)!.chain, to] });
          nodes.push(to);
        }
      }
    }
    if (nodes.length) steps.push({ depth, nodes: nodes.sort(byOrder), edges });
    frontier = nodes;
  }
  return { reached, steps };
};

const normalisePaths = (paths: Iterable<string>): string[] =>
  [...new Set([...paths].map((path) => path.trim()).filter(Boolean))].sort();

export const planChange = (model: PlannerModel, changedPaths: Iterable<string>): Plan => {
  const paths = normalisePaths(changedPaths);
  const files = paths.map((path) => ({ path, owner: ownerOf(model, path) }));
  const policy = new Set(model.components.filter((c) => c.policy).map((c) => c.id));

  const causes: FallbackCause[] = files.flatMap(({ path, owner }): FallbackCause[] => {
    if (owner === null) return [{ kind: "unmapped", path }];
    if (policy.has(owner)) return [{ kind: "policy", path }];
    return [];
  });
  const mode: PlanMode = causes.length ? "full" : "impact";

  const filesOf = (id: string) => files.filter((file) => file.owner === id).map((f) => f.path);
  const changed = model.components.filter((c) => filesOf(c.id).length > 0).map((c) => c.id);

  if (mode === "full") {
    const components = model.components.map(({ id }): ComponentImpact => ({
      id,
      state: changed.includes(id) ? "changed" : "fallback",
      depth: changed.includes(id) ? 0 : null,
      chain: changed.includes(id) ? [id] : [],
      files: filesOf(id),
    }));
    const jobs = model.jobs.map(({ id, alwaysRun }): JobDecision => ({
      id,
      required: true,
      reason: alwaysRun ? { kind: "always-run" } : { kind: "fallback", causes },
    }));
    const fallback = model.components.filter((c) => !changed.includes(c.id)).map((c) => c.id);
    const steps: PropagationStep[] = [
      { depth: 0, nodes: changed, edges: [] },
      { depth: 1, nodes: fallback, edges: [] },
    ];
    return { mode, files, causes, components, jobs, steps };
  }

  const { reached, steps } = propagate(model, changed);
  const components = model.components.map(({ id }): ComponentImpact => {
    const hit = reached.get(id);
    return {
      id,
      state: !hit ? "unaffected" : hit.depth === 0 ? "changed" : "affected",
      depth: hit?.depth ?? null,
      chain: hit?.chain ?? [],
      files: filesOf(id),
    };
  });

  const jobs = model.jobs.map(({ id, alwaysRun, components: selects }): JobDecision => {
    if (alwaysRun) return { id, required: true, reason: { kind: "always-run" } };
    const hits = selects
      .map((component) => ({ component, hit: reached.get(component) }))
      .filter((entry): entry is { component: string; hit: { depth: number; chain: string[] } } =>
        Boolean(entry.hit)
      )
      .sort((a, b) => a.hit.depth - b.hit.depth);
    const nearest = hits[0];
    if (!nearest) return { id, required: false, reason: { kind: "not-affected" } };
    if (nearest.hit.depth === 0) {
      return {
        id,
        required: true,
        reason: {
          kind: "changed",
          component: nearest.component,
          files: filesOf(nearest.component),
        },
      };
    }
    return {
      id,
      required: true,
      reason: { kind: "affected", component: nearest.component, chain: nearest.hit.chain },
    };
  });

  return { mode, files, causes, components, jobs, steps };
};

export type JobOutcome = "success" | "skipped" | "failure";

/**
 * What a run reports when every job does what the plan says, except, optionally, one required job
 * that skipped by mistake (a wrong `if:` condition, a misnamed output).
 */
export const simulateRun = (
  plan: Plan,
  skippedByMistake: string | null = null
): Record<string, JobOutcome> =>
  Object.fromEntries(
    plan.jobs.map(({ id, required }) => [
      id,
      !required || id === skippedByMistake ? "skipped" : "success",
    ])
  );

export interface VerdictLine {
  job: string;
  required: boolean;
  outcome: JobOutcome;
  ok: boolean;
}

export interface Verdict {
  passed: boolean;
  lines: readonly VerdictLine[];
}

/**
 * The required check, as ci-kit's CI result judges it: a job the plan required must have
 * succeeded; a job it didn't need may be skipped or succeed; nothing may fail.
 */
export const judgeRun = (plan: Plan, outcomes: Readonly<Record<string, JobOutcome>>): Verdict => {
  const lines = plan.jobs.map(({ id, required }): VerdictLine => {
    const outcome = outcomes[id] ?? "skipped";
    const ok = required ? outcome === "success" : outcome !== "failure";
    return { job: id, required, outcome, ok };
  });
  return { passed: lines.every((line) => line.ok), lines };
};

/**
 * Without a judge, each job is its own required check, and GitHub counts a skipped check as
 * passing: only a failure blocks the merge.
 */
export const passesWithoutJudge = (outcomes: Readonly<Record<string, JobOutcome>>): boolean =>
  Object.values(outcomes).every((outcome) => outcome !== "failure");

export interface JobCosts {
  /** Estimated minutes per job id. */
  jobs: Readonly<Record<string, number>>;
  /** The plan job, which only the planned strategies run. */
  plan: number;
  /** The judge (CI result), which only required verification runs. */
  result: number;
}

const tenth = (value: number) => Math.round(value * 10) / 10;

export const minutesOf = (jobIds: readonly string[], costs: JobCosts): number =>
  tenth(jobIds.reduce((sum, id) => sum + (costs.jobs[id] ?? 0), 0));

export type StrategyId = "full" | "dependency" | "fallback" | "verification";

export interface StrategyEstimate {
  id: StrategyId;
  /** Jobs this strategy runs, in model order. */
  jobs: readonly string[];
  /** Estimated aggregate job-minutes, planning and judging included. Not elapsed time. */
  minutes: number;
  /** Jobs the conservative plan requires that this strategy does not run. */
  missed: readonly string[];
  /** Whether a file the planner can't place, or a CI configuration change, runs everything. */
  runsAllWhenUnsure: boolean;
  /** Whether a required job that skipped by mistake fails the required check. */
  catchesMissingJob: boolean;
}

/**
 * Four ways to run CI for the same change. Dependency-aware planning without a fallback treats
 * a file it can't place as affecting nothing, which is what the fallback and the judge exist to
 * prevent.
 */
export const compareStrategies = (
  model: PlannerModel,
  changedPaths: Iterable<string>,
  costs: JobCosts
): StrategyEstimate[] => {
  const paths = normalisePaths(changedPaths);
  const all = model.jobs.map((job) => job.id);
  const conservative = planChange(model, paths);
  const required = conservative.jobs.filter((job) => job.required).map((job) => job.id);

  const placed = paths.filter((path) => {
    const owner = ownerOf(model, path);
    return owner !== null && !model.components.find((c) => c.id === owner)?.policy;
  });
  const optimistic = planChange(model, placed)
    .jobs.filter((job) => job.required)
    .map((job) => job.id);
  const missedBy = (jobs: readonly string[]) => required.filter((id) => !jobs.includes(id));

  return [
    {
      id: "full",
      jobs: all,
      minutes: minutesOf(all, costs),
      missed: [],
      runsAllWhenUnsure: true,
      catchesMissingJob: false,
    },
    {
      id: "dependency",
      jobs: optimistic,
      minutes: tenth(minutesOf(optimistic, costs) + costs.plan),
      missed: missedBy(optimistic),
      runsAllWhenUnsure: false,
      catchesMissingJob: false,
    },
    {
      id: "fallback",
      jobs: required,
      minutes: tenth(minutesOf(required, costs) + costs.plan),
      missed: [],
      runsAllWhenUnsure: true,
      catchesMissingJob: false,
    },
    {
      id: "verification",
      jobs: required,
      minutes: tenth(minutesOf(required, costs) + costs.plan + costs.result),
      missed: [],
      runsAllWhenUnsure: true,
      catchesMissingJob: true,
    },
  ];
};

export interface PlanReveal {
  states: ReadonlyMap<string, ComponentState>;
  /** Edges a change has travelled along so far. */
  edges: ReadonlySet<string>;
}

/**
 * The plan as a step-by-step view shows it after `through` propagation steps: components not
 * reached yet read as unaffected. Past the last step it is the whole plan.
 */
export const revealPlan = (plan: Plan, through: number): PlanReveal => {
  const upTo = Math.min(through, plan.steps.length - 1);
  const shown = new Set(plan.steps.slice(0, upTo + 1).flatMap((step) => step.nodes));
  const edges = new Set(plan.steps.slice(1, upTo + 1).flatMap((step) => step.edges));
  const states = new Map(
    plan.components.map(({ id, state }): [string, ComponentState] => [
      id,
      shown.has(id) ? state : "unaffected",
    ])
  );
  return { states, edges };
};
