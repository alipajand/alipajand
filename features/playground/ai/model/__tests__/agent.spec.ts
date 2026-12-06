/**
 * @jest-environment node
 */
import { TOOL_SCENARIOS, TOOL_WORLD, type ToolScenarioId } from "data/aiLab/tools";
import {
  authorize,
  createAgentRun,
  execute,
  PHASE_MS,
  subtractDays,
  validateInput,
} from "features/playground/ai/model/agent";
import { createScheduler } from "utils/scheduler";

const setup = (id: ToolScenarioId) => {
  const scheduler = createScheduler();
  const { script } = TOOL_SCENARIOS.find((scenario) => scenario.id === id)!;
  return { scheduler, agent: createAgentRun({ scheduler, script, world: TOOL_WORLD }) };
};

const outcomes = (agent: ReturnType<typeof setup>["agent"]) =>
  agent.snapshot().calls.map((call) => [call.tool, call.outcome]);

describe("tool gates", () => {
  it("validates arguments with a typed guard per tool", () => {
    expect(
      validateInput("notice_deadline", { renewal_date: "2027-06-15", notice_days: 60 })
    ).toEqual([]);
    expect(
      validateInput("notice_deadline", { renewal_date: "2027-02-30", notice_days: "sixty" })
    ).toEqual([
      { field: "renewal_date", code: "bad-format" },
      { field: "notice_days", code: "wrong-type" },
    ]);
    expect(validateInput("notice_deadline", { renewal_date: 20270615, notice_days: 400 })).toEqual([
      { field: "renewal_date", code: "wrong-type" },
      { field: "notice_days", code: "out-of-range" },
    ]);
    expect(validateInput("get_contract", { id: 7 })).toEqual([{ field: "id", code: "wrong-type" }]);
    expect(validateInput("search_contracts", {})).toEqual([{ field: "query", code: "required" }]);
  });

  it("authorizes by the agent's role, not by what was asked", () => {
    expect(authorize("get_contract", { id: "halden" }, TOOL_WORLD)).toEqual({ verdict: "allowed" });
    expect(authorize("send_reminder", { recipient: "ops-lead" }, TOOL_WORLD)).toEqual({
      verdict: "needs-approval",
    });
    expect(authorize("send_reminder", { recipient: "partner@example.net" }, TOOL_WORLD)).toEqual({
      verdict: "denied",
      reason: "outside-workspace",
    });
    expect(authorize("terminate_contract", { id: "corvel" }, TOOL_WORLD)).toEqual({
      verdict: "denied",
      reason: "destructive",
    });
  });

  it("computes notice deadlines in code across month and leap-year boundaries", () => {
    expect(subtractDays("2027-03-01", 30)).toBe("2027-01-30");
    expect(subtractDays("2028-03-01", 1)).toBe("2028-02-29");
    expect(execute("get_contract", { id: "missing" }, TOOL_WORLD)).toEqual({
      ok: false,
      error: "not-found",
    });
    expect(execute("search_contracts", { query: "QUILL" }, TOOL_WORLD)).toEqual({
      ok: true,
      data: { matches: [{ id: "quillon", vendor: "Quillon Mapping" }] },
    });
  });

  it("states deadlines in the scripted answers that match what the tools compute", () => {
    for (const scenario of TOOL_SCENARIOS) {
      for (const step of scenario.script) {
        if (step.kind !== "call" || step.tool !== "notice_deadline") continue;
        if (validateInput(step.tool, step.input).length) continue;
        const result = execute(step.tool, step.input, TOOL_WORLD);
        const answers = scenario.script.filter((s) => s.kind === "answer");
        expect(
          answers.some((answer) => answer.text.includes(String(result.ok && result.data.deadline)))
        ).toBe(true);
      }
    }
  });
});

describe("scripted agent run", () => {
  it("runs read and compute calls without asking and answers", () => {
    const { scheduler, agent } = setup("lookup");
    agent.start();
    scheduler.runAll();
    expect(agent.snapshot().status).toBe("done");
    expect(outcomes(agent)).toEqual([
      ["search_contracts", "ok"],
      ["get_contract", "ok"],
      ["notice_deadline", "ok"],
    ]);
    expect(agent.snapshot().answer).toContain("2027-01-30");
  });

  it("sends invalid arguments back as an error and runs the corrected call", () => {
    const { scheduler, agent } = setup("invalid");
    agent.start();
    scheduler.runAll();
    const { calls } = agent.snapshot();
    expect(calls.map((call) => call.outcome)).toEqual(["ok", "invalid", "ok"]);
    expect(calls[1].issues).toEqual([{ field: "notice_days", code: "wrong-type" }]);
    expect(calls[1].result).toBeNull();
  });

  it("waits for approval before a write and runs it once when approved", () => {
    const { scheduler, agent } = setup("approval");
    agent.start();
    scheduler.runAll();
    expect(agent.snapshot().status).toBe("awaiting-approval");
    expect(agent.snapshot().outbox).toEqual([]);
    expect(agent.approve("c2")).toBe(true);
    expect(agent.approve("c2")).toBe(false);
    scheduler.runAll();
    const snapshot = agent.snapshot();
    expect(snapshot.status).toBe("done");
    expect(snapshot.outbox).toEqual([
      { key: "r1-c2", contractId: "halden", recipient: "finance-lead" },
    ]);
    expect(snapshot.answer).toMatch(/^I queued a reminder/);
  });

  it("follows the rejected branch and sends nothing when the write is rejected", () => {
    const { scheduler, agent } = setup("approval");
    agent.start();
    scheduler.runAll();
    expect(agent.reject("c2")).toBe(true);
    scheduler.runAll();
    expect(agent.snapshot().outbox).toEqual([]);
    expect(agent.snapshot().calls[1].outcome).toBe("rejected");
    expect(agent.snapshot().answer).toMatch(/^Nothing was sent/);
  });

  it("ignores an approval that arrives after the run was cancelled", () => {
    const { scheduler, agent } = setup("approval");
    agent.start();
    scheduler.runAll();
    expect(agent.cancel()).toBe(true);
    expect(agent.approve("c2")).toBe(false);
    scheduler.runAll();
    const snapshot = agent.snapshot();
    expect(snapshot.status).toBe("cancelled");
    expect(snapshot.outbox).toEqual([]);
    expect(snapshot.calls[1]).toMatchObject({ outcome: "cancelled", approval: null });
  });

  it("ignores an approval for a call that is not waiting", () => {
    const { scheduler, agent } = setup("approval");
    agent.start();
    scheduler.runAll();
    expect(agent.approve("c1")).toBe(false);
    expect(agent.approve("nope")).toBe(false);
  });

  it("reports a write that was already sent when the cancel arrived", () => {
    const { scheduler, agent } = setup("approval");
    agent.start();
    scheduler.runAll();
    agent.approve("c2");
    scheduler.advanceBy(PHASE_MS.execute / 2);
    agent.cancel();
    scheduler.runAll();
    const snapshot = agent.snapshot();
    expect(snapshot.sentBeforeCancel).toBe("c2");
    expect(snapshot.outbox).toHaveLength(1);
    expect(snapshot.answer).toBeNull();
  });

  it("keeps a cancelled run's timers out of the next run", () => {
    const { scheduler, agent } = setup("lookup");
    agent.start();
    scheduler.advanceBy(PHASE_MS.select + 10);
    agent.cancel();
    agent.start();
    scheduler.runAll();
    const snapshot = agent.snapshot();
    expect(snapshot.run).toBe(2);
    expect(snapshot.calls.map((call) => call.id)).toEqual(["c1", "c2", "c3"]);
    expect(snapshot.calls.every((call) => call.outcome === "ok")).toBe(true);
  });

  it("refuses an outside recipient and a destructive tool without asking anyone", () => {
    for (const [id, reason] of [
      ["outside", "outside-workspace"],
      ["forbidden", "destructive"],
    ] as const) {
      const { scheduler, agent } = setup(id);
      agent.start();
      scheduler.runAll();
      const snapshot = agent.snapshot();
      expect(snapshot.status).toBe("done");
      expect(snapshot.calls[0]).toMatchObject({
        outcome: "denied",
        authorization: { verdict: "denied", reason },
        approval: null,
      });
      expect(snapshot.outbox).toEqual([]);
      expect(snapshot.answer).not.toBeNull();
    }
  });

  it("refuses to cancel when nothing is running", () => {
    const { scheduler, agent } = setup("lookup");
    expect(agent.cancel()).toBe(false);
    agent.start();
    scheduler.runAll();
    expect(agent.cancel()).toBe(false);
  });
});
