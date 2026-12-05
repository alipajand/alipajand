/**
 * @jest-environment node
 */
import {
  CI_PLANNER_ALL_FILES,
  CI_PLANNER_DEFAULT_COSTS,
  CI_PLANNER_DEFAULT_SELECTION,
  CI_PLANNER_GRAPH,
  CI_PLANNER_JOBS,
  CI_PLANNER_MODEL,
  CI_PLANNER_UNMAPPED_NODE,
} from "data/ciKitSimulation";
import { validateArchitectureDiagram } from "utils/architectureDiagram";
import {
  compareStrategies,
  judgeRun,
  minutesOf,
  ownerOf,
  passesWithoutJudge,
  type Plan,
  planChange,
  type PlannerModel,
  revealPlan,
  simulateRun,
  validatePlannerModel,
} from "utils/ciPlanner";

const MODEL: PlannerModel = {
  components: [
    { id: "lib", label: "Lib", paths: ["lib/"], dependsOn: [] },
    { id: "lib-core", label: "Lib core", paths: ["lib/core/"], dependsOn: [] },
    { id: "ui", label: "UI", paths: ["ui/"], dependsOn: ["lib"] },
    { id: "app", label: "App", paths: ["app/"], dependsOn: ["ui", "lib"] },
    { id: "ops", label: "Ops", paths: ["ops/"], dependsOn: ["app"] },
    { id: "other", label: "Other", paths: ["other/"], dependsOn: [] },
    { id: "ci", label: "CI", paths: [".github/"], dependsOn: [], policy: true },
  ],
  jobs: [
    { id: "lint", label: "Lint", components: [], alwaysRun: true },
    { id: "lib-test", label: "Lib tests", components: ["lib", "lib-core"] },
    { id: "ui-test", label: "UI tests", components: ["ui"] },
    { id: "app-test", label: "App tests", components: ["app"] },
    { id: "ops-plan", label: "Ops plan", components: ["ops"] },
    { id: "other-test", label: "Other tests", components: ["other"] },
  ],
};

const COSTS = {
  jobs: { lint: 1, "lib-test": 2, "ui-test": 3, "app-test": 4, "ops-plan": 5, "other-test": 6 },
  plan: 0.5,
  result: 0.5,
};

const state = (plan: Plan, id: string) => plan.components.find((c) => c.id === id)?.state;
const required = (plan: Plan) => plan.jobs.filter((job) => job.required).map((job) => job.id);

describe("ownerOf", () => {
  it("gives a file to the component with the longest matching directory", () => {
    expect(ownerOf(MODEL, "lib/core/index.ts")).toBe("lib-core");
    expect(ownerOf(MODEL, "lib/format.ts")).toBe("lib");
  });

  it("returns null for a file outside every component", () => {
    expect(ownerOf(MODEL, "README.md")).toBeNull();
    expect(ownerOf(MODEL, "library/x.ts")).toBeNull();
  });
});

describe("planChange", () => {
  it("follows dependents transitively and records each component's depth and chain", () => {
    const plan = planChange(MODEL, ["lib/format.ts"]);
    expect(plan.mode).toBe("impact");
    expect(state(plan, "lib")).toBe("changed");
    expect(state(plan, "ui")).toBe("affected");
    expect(state(plan, "app")).toBe("affected");
    expect(state(plan, "ops")).toBe("affected");
    expect(state(plan, "other")).toBe("unaffected");
    const ops = plan.components.find((c) => c.id === "ops")!;
    expect(ops.depth).toBe(2);
    expect(ops.chain).toEqual(["lib", "app", "ops"]);
  });

  it("requires the jobs of reached components and skips the rest, with reasons", () => {
    const plan = planChange(MODEL, ["ui/button.tsx"]);
    expect(required(plan)).toEqual(["lint", "ui-test", "app-test", "ops-plan"]);
    const reasons = Object.fromEntries(plan.jobs.map((job) => [job.id, job.reason]));
    expect(reasons.lint).toEqual({ kind: "always-run" });
    expect(reasons["ui-test"]).toEqual({
      kind: "changed",
      component: "ui",
      files: ["ui/button.tsx"],
    });
    expect(reasons["ops-plan"]).toEqual({
      kind: "affected",
      component: "ops",
      chain: ["ui", "app", "ops"],
    });
    expect(reasons["lib-test"]).toEqual({ kind: "not-affected" });
  });

  it("lists propagation steps by depth, with the edges that reached each component", () => {
    const plan = planChange(MODEL, ["lib/format.ts"]);
    expect(plan.steps).toEqual([
      { depth: 0, nodes: ["lib"], edges: [] },
      { depth: 1, nodes: ["ui", "app"], edges: ["lib->ui", "lib->app"] },
      { depth: 2, nodes: ["ops"], edges: ["app->ops"] },
    ]);
  });

  it("keeps edges that reach a component at the same depth from two directions", () => {
    const plan = planChange(MODEL, ["lib/a.ts", "ui/b.ts"]);
    expect(plan.steps[1]).toEqual({ depth: 1, nodes: ["app"], edges: ["lib->app", "ui->app"] });
  });

  it("terminates on a dependency cycle and visits each component once", () => {
    const cyclic: PlannerModel = {
      components: [
        { id: "a", label: "A", paths: ["a/"], dependsOn: ["c"] },
        { id: "b", label: "B", paths: ["b/"], dependsOn: ["a"] },
        { id: "c", label: "C", paths: ["c/"], dependsOn: ["b"] },
      ],
      jobs: [{ id: "c-test", label: "C", components: ["c"] }],
    };
    const plan = planChange(cyclic, ["a/x.ts"]);
    expect(plan.steps.map((step) => step.nodes)).toEqual([["a"], ["b"], ["c"]]);
    expect(plan.components.map((c) => c.depth)).toEqual([0, 1, 2]);
    expect(required(plan)).toEqual(["c-test"]);
  });

  it("runs every job when a file is outside every component", () => {
    const plan = planChange(MODEL, ["ui/button.tsx", "scripts/release.sh"]);
    expect(plan.mode).toBe("full");
    expect(plan.causes).toEqual([{ kind: "unmapped", path: "scripts/release.sh" }]);
    expect(required(plan)).toEqual(MODEL.jobs.map((job) => job.id));
    expect(state(plan, "ui")).toBe("changed");
    expect(state(plan, "other")).toBe("fallback");
    expect(plan.jobs.find((job) => job.id === "other-test")!.reason).toEqual({
      kind: "fallback",
      causes: plan.causes,
    });
    expect(plan.steps).toEqual([
      { depth: 0, nodes: ["ui"], edges: [] },
      { depth: 1, nodes: ["lib", "lib-core", "app", "ops", "other", "ci"], edges: [] },
    ]);
  });

  it("runs every job when the CI configuration changes", () => {
    const plan = planChange(MODEL, [".github/workflows/ci.yml"]);
    expect(plan.mode).toBe("full");
    expect(plan.causes).toEqual([{ kind: "policy", path: ".github/workflows/ci.yml" }]);
    expect(required(plan)).toHaveLength(MODEL.jobs.length);
  });

  it("runs only the always-run jobs when nothing changed", () => {
    const plan = planChange(MODEL, []);
    expect(plan.mode).toBe("impact");
    expect(plan.steps).toEqual([]);
    expect(required(plan)).toEqual(["lint"]);
  });

  it("gives the same plan whatever the order or duplication of the input", () => {
    const a = planChange(MODEL, ["ops/main.tf", "lib/a.ts", "ui/b.tsx"]);
    const b = planChange(MODEL, [" ui/b.tsx", "lib/a.ts", "ops/main.tf", "lib/a.ts", ""]);
    expect(b).toEqual(a);
    expect(JSON.stringify(planChange(MODEL, ["lib/a.ts"]))).toBe(
      JSON.stringify(planChange(MODEL, ["lib/a.ts"]))
    );
  });
});

describe("judgeRun", () => {
  it("passes a run in which every required job succeeded and the rest skipped", () => {
    const plan = planChange(MODEL, ["ui/button.tsx"]);
    const verdict = judgeRun(plan, simulateRun(plan));
    expect(verdict.passed).toBe(true);
    expect(verdict.lines.every((line) => line.ok)).toBe(true);
  });

  it("fails when a required job skipped, and names it", () => {
    const plan = planChange(MODEL, ["ui/button.tsx"]);
    const outcomes = simulateRun(plan, "app-test");
    const verdict = judgeRun(plan, outcomes);
    expect(verdict.passed).toBe(false);
    expect(verdict.lines.filter((line) => !line.ok)).toEqual([
      { job: "app-test", required: true, outcome: "skipped", ok: false },
    ]);
    expect(passesWithoutJudge(outcomes)).toBe(true);
  });

  it("treats a missing result as skipped and fails any failure", () => {
    const plan = planChange(MODEL, ["ui/button.tsx"]);
    expect(judgeRun(plan, {}).passed).toBe(false);
    const outcomes = { ...simulateRun(plan), "lib-test": "failure" as const };
    expect(judgeRun(plan, outcomes).passed).toBe(false);
    expect(passesWithoutJudge(outcomes)).toBe(false);
  });
});

describe("cost estimates", () => {
  it("adds job-minutes and rounds to a tenth", () => {
    expect(minutesOf(["lint", "ui-test"], COSTS)).toBe(4);
    expect(minutesOf(["missing"], COSTS)).toBe(0);
    expect(
      minutesOf(["a", "b", "c"], { jobs: { a: 0.1, b: 0.2, c: 0.4 }, plan: 0, result: 0 })
    ).toBe(0.7);
  });

  it("compares full execution, dependency-aware, fallback and verification", () => {
    const rows = compareStrategies(MODEL, ["ui/button.tsx"], COSTS);
    expect(rows.map((row) => [row.id, row.minutes, row.jobs.length])).toEqual([
      ["full", 21, 6],
      ["dependency", 13.5, 4],
      ["fallback", 13.5, 4],
      ["verification", 14, 4],
    ]);
    expect(rows.map((row) => row.catchesMissingJob)).toEqual([false, false, false, true]);
  });

  it("shows dependency-aware planning without a fallback skipping what an unplaceable file needs", () => {
    const rows = compareStrategies(MODEL, ["ui/button.tsx", "scripts/release.sh"], COSTS);
    const byId = Object.fromEntries(rows.map((row) => [row.id, row]));
    expect(byId.dependency.jobs).toEqual(["lint", "ui-test", "app-test", "ops-plan"]);
    expect(byId.dependency.missed).toEqual(["lib-test", "other-test"]);
    expect(byId.dependency.runsAllWhenUnsure).toBe(false);
    expect(byId.fallback.jobs).toHaveLength(6);
    expect(byId.fallback.minutes).toBe(21.5);
    expect(byId.verification.minutes).toBe(22);
  });
});

describe("the simulation's synthetic repository", () => {
  it("is a valid model with a valid graph", () => {
    expect(validatePlannerModel(CI_PLANNER_MODEL)).toEqual([]);
    expect(validateArchitectureDiagram(CI_PLANNER_GRAPH)).toEqual([]);
  });

  it("places every listed file except the deliberately unmapped one", () => {
    const unmapped = CI_PLANNER_ALL_FILES.filter((path) => !ownerOf(CI_PLANNER_MODEL, path));
    expect(unmapped).toEqual(["scripts/seed-demo.sh"]);
    expect(CI_PLANNER_GRAPH.nodes.map((node) => node.id)).toContain(CI_PLANNER_UNMAPPED_NODE);
  });

  it("starts from a change that reaches two dependencies away and skips some jobs", () => {
    const plan = planChange(CI_PLANNER_MODEL, CI_PLANNER_DEFAULT_SELECTION);
    expect(plan.mode).toBe("impact");
    expect(plan.steps).toHaveLength(3);
    expect(required(plan)).toEqual(["lint", "utils-test", "ui-test", "web-test"]);
    expect(
      minutesOf(
        CI_PLANNER_JOBS.map((job) => job.id),
        CI_PLANNER_DEFAULT_COSTS
      )
    ).toBe(38);
  });
});

describe("validatePlannerModel", () => {
  it("reports unknown dependencies, duplicates, bad paths and jobs that never run", () => {
    const errors = validatePlannerModel({
      components: [
        { id: "a", label: "A", paths: ["a"], dependsOn: ["missing", "a"] },
        { id: "a", label: "A again", paths: ["/b/"], dependsOn: [] },
      ],
      jobs: [
        { id: "j", label: "J", components: ["nope"] },
        { id: "j", label: "J", components: [] },
      ],
    });
    expect(errors).toEqual([
      'component "a" path "a" must be a relative directory',
      'duplicate component "a"',
      'component "a" path "/b/" must be a relative directory',
      'component "a" depends on unknown "missing"',
      'component "a" depends on itself',
      'job "j" selects unknown "nope"',
      'duplicate job "j"',
      'job "j" selects nothing and never runs',
    ]);
  });
});

describe("revealPlan", () => {
  it("shows the plan one propagation step at a time", () => {
    const plan = planChange(MODEL, ["lib/format.ts"]);
    const first = revealPlan(plan, 0);
    expect(first.states.get("lib")).toBe("changed");
    expect(first.states.get("ui")).toBe("unaffected");
    expect([...first.edges]).toEqual([]);
    const second = revealPlan(plan, 1);
    expect(second.states.get("app")).toBe("affected");
    expect(second.states.get("ops")).toBe("unaffected");
    expect([...second.edges]).toEqual(["lib->ui", "lib->app"]);
    const all = revealPlan(plan, 99);
    expect(all.states.get("ops")).toBe("affected");
    expect(all.edges.size).toBe(3);
  });

  it("shows a fallback after the step that names its cause", () => {
    const plan = planChange(MODEL, ["scripts/release.sh"]);
    expect(revealPlan(plan, 0).states.get("ui")).toBe("unaffected");
    expect(revealPlan(plan, 1).states.get("ui")).toBe("fallback");
  });

  it("shows nothing reached when nothing changed", () => {
    const reveal = revealPlan(planChange(MODEL, []), 0);
    expect([...reveal.states.values()].every((value) => value === "unaffected")).toBe(true);
  });
});
