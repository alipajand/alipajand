import type { Scheduler } from "utils/scheduler";

export type ToolName =
  "search_contracts" | "get_contract" | "notice_deadline" | "send_reminder" | "terminate_contract";

export type ToolAccess = "read" | "compute" | "write" | "destructive";

export interface WorldContract {
  id: string;
  vendor: string;
  renewalDate: string;
  noticeDays: number;
  owner: string;
}

export interface World {
  contracts: readonly WorldContract[];
  /** Workspace members a reminder may be sent to. */
  members: readonly string[];
}

export type ToolInput = Readonly<Record<string, unknown>>;

export type InputIssueCode = "required" | "wrong-type" | "bad-format" | "out-of-range";

export interface InputIssue {
  field: string;
  code: InputIssueCode;
}

type FieldRule = { name: string; type: "string" | "whole" | "date"; max?: number };

interface ToolSpec {
  access: ToolAccess;
  fields: readonly FieldRule[];
}

export const TOOLS: Readonly<Record<ToolName, ToolSpec>> = {
  search_contracts: { access: "read", fields: [{ name: "query", type: "string" }] },
  get_contract: { access: "read", fields: [{ name: "id", type: "string" }] },
  notice_deadline: {
    access: "compute",
    fields: [
      { name: "renewal_date", type: "date" },
      { name: "notice_days", type: "whole", max: 365 },
    ],
  },
  send_reminder: {
    access: "write",
    fields: [
      { name: "contract_id", type: "string" },
      { name: "recipient", type: "string" },
    ],
  },
  terminate_contract: { access: "destructive", fields: [{ name: "id", type: "string" }] },
};

export const TOOL_NAMES = Object.keys(TOOLS) as ToolName[];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const isRealDate = (value: string) =>
  ISO_DATE.test(value) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);

/** A typed guard per tool: the model's arguments are untrusted until they pass it. */
export const validateInput = (tool: ToolName, input: ToolInput): InputIssue[] =>
  TOOLS[tool].fields.flatMap(({ name, type, max }): InputIssue[] => {
    const value = input[name];
    if (value === undefined || value === null || value === "")
      return [{ field: name, code: "required" }];
    if (type === "string")
      return typeof value === "string" ? [] : [{ field: name, code: "wrong-type" }];
    if (type === "date") {
      if (typeof value !== "string") return [{ field: name, code: "wrong-type" }];
      return isRealDate(value) ? [] : [{ field: name, code: "bad-format" }];
    }
    if (typeof value !== "number" || !Number.isInteger(value)) {
      return [{ field: name, code: "wrong-type" }];
    }
    return value < 0 || (max !== undefined && value > max)
      ? [{ field: name, code: "out-of-range" }]
      : [];
  });

export type Authorization =
  | { verdict: "allowed" }
  | { verdict: "needs-approval" }
  | { verdict: "denied"; reason: "destructive" | "outside-workspace" };

/**
 * The agent acts with a narrower role than the person using it: it may read and compute on its
 * own, may write only with a person's approval and only to workspace members, and may never
 * call a destructive tool, whatever the conversation says.
 */
export const authorize = (tool: ToolName, input: ToolInput, world: World): Authorization => {
  switch (TOOLS[tool].access) {
    case "read":
    case "compute":
      return { verdict: "allowed" };
    case "write":
      return world.members.includes(String(input.recipient))
        ? { verdict: "needs-approval" }
        : { verdict: "denied", reason: "outside-workspace" };
    case "destructive":
      return { verdict: "denied", reason: "destructive" };
  }
};

export const subtractDays = (isoDate: string, days: number): string => {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};

export type ToolResult =
  { ok: true; data: Readonly<Record<string, unknown>> } | { ok: false; error: "not-found" };

export const execute = (tool: ToolName, input: ToolInput, world: World): ToolResult => {
  switch (tool) {
    case "search_contracts": {
      const query = String(input.query).toLowerCase();
      return {
        ok: true,
        data: {
          matches: world.contracts
            .filter((contract) => contract.vendor.toLowerCase().includes(query))
            .map(({ id, vendor }) => ({ id, vendor })),
        },
      };
    }
    case "get_contract": {
      const contract = world.contracts.find((candidate) => candidate.id === input.id);
      return contract ? { ok: true, data: { ...contract } } : { ok: false, error: "not-found" };
    }
    case "notice_deadline":
      return {
        ok: true,
        data: {
          deadline: subtractDays(String(input.renewal_date), Number(input.notice_days)),
        },
      };
    case "send_reminder":
    case "terminate_contract":
      return { ok: true, data: { queued: true } };
  }
};

export type CallOutcome = "ok" | "invalid" | "denied" | "rejected" | "failed" | "cancelled";

export type ScriptStep =
  | { kind: "call"; id: string; tool: ToolName; input: ToolInput; when?: CallOutcome }
  | { kind: "answer"; text: string; when?: CallOutcome };

export type CallPhase = "selected" | "validated" | "authorized" | "approval" | "executed";

export interface CallTrace {
  id: string;
  tool: ToolName;
  input: ToolInput;
  phase: CallPhase;
  issues: readonly InputIssue[];
  authorization: Authorization | null;
  approval: "pending" | "approved" | "rejected" | null;
  result: ToolResult | null;
  outcome: CallOutcome | null;
}

export type AgentStatus = "idle" | "running" | "awaiting-approval" | "done" | "cancelled";

export interface OutboxEntry {
  /** Run and call id form the idempotency key, so one approved call queues one reminder. */
  key: string;
  contractId: string;
  recipient: string;
}

export interface AgentSnapshot {
  run: number;
  status: AgentStatus;
  calls: readonly CallTrace[];
  answer: string | null;
  outbox: readonly OutboxEntry[];
  /** Set when a cancel came after a write had already been sent. */
  sentBeforeCancel: string | null;
}

export interface AgentRun {
  start: () => void;
  approve: (callId: string) => boolean;
  reject: (callId: string) => boolean;
  cancel: () => boolean;
  snapshot: () => AgentSnapshot;
}

export const PHASE_MS = { select: 500, validate: 300, authorize: 300, execute: 700 } as const;

/**
 * Plays a scripted model's tool calls through the same gates a real agent runtime needs: the
 * arguments are validated, the call is authorized against the agent's role, protected writes
 * wait for a person, and only then does the tool run. The script stands in for the model, so
 * every run takes the same path for the same choices.
 */
export const createAgentRun = ({
  scheduler,
  script,
  world,
}: {
  scheduler: Scheduler;
  script: readonly ScriptStep[];
  world: World;
}): AgentRun => {
  let run = 0;
  let status: AgentStatus = "idle";
  let calls: CallTrace[] = [];
  let answer: string | null = null;
  const outbox: OutboxEntry[] = [];
  let sentBeforeCancel: string | null = null;
  let lastOutcome: CallOutcome = "ok";
  let executing: string | null = null;

  const live = (token: number) => token === run && status === "running";
  const update = (id: string, patch: Partial<CallTrace>) => {
    calls = calls.map((call) => (call.id === id ? { ...call, ...patch } : call));
  };
  const after = (ms: number, token: number, task: () => void) =>
    scheduler.schedule(ms, () => {
      if (live(token)) task();
    });

  const finishCall = (id: string, outcome: CallOutcome, index: number, token: number) => {
    update(id, { outcome });
    lastOutcome = outcome;
    next(index + 1, token);
  };

  const runTool = (step: ScriptStep & { kind: "call" }, index: number, token: number) => {
    executing = step.id;
    const key = `r${token}-${step.id}`;
    if (TOOLS[step.tool].access === "write" && !outbox.some((entry) => entry.key === key)) {
      outbox.push({
        key,
        contractId: String(step.input.contract_id),
        recipient: String(step.input.recipient),
      });
    }
    after(PHASE_MS.execute, token, () => {
      executing = null;
      const result = execute(step.tool, step.input, world);
      update(step.id, { phase: "executed", result });
      finishCall(step.id, result.ok ? "ok" : "failed", index, token);
    });
  };

  const next = (index: number, token: number) => {
    let cursor = index;
    while (cursor < script.length && script[cursor].when && script[cursor].when !== lastOutcome) {
      cursor += 1;
    }
    const step = script[cursor];
    if (!step) {
      status = "done";
      return;
    }
    if (step.kind === "answer") {
      answer = step.text;
      status = "done";
      return;
    }
    calls = [
      ...calls,
      {
        id: step.id,
        tool: step.tool,
        input: step.input,
        phase: "selected",
        issues: [],
        authorization: null,
        approval: null,
        result: null,
        outcome: null,
      },
    ];
    after(PHASE_MS.select, token, () => {
      const issues = validateInput(step.tool, step.input);
      update(step.id, { phase: "validated", issues });
      if (issues.length) {
        finishCall(step.id, "invalid", cursor, token);
        return;
      }
      after(PHASE_MS.validate, token, () => {
        const authorization = authorize(step.tool, step.input, world);
        update(step.id, { phase: "authorized", authorization });
        if (authorization.verdict === "denied") {
          finishCall(step.id, "denied", cursor, token);
          return;
        }
        if (authorization.verdict === "needs-approval") {
          after(PHASE_MS.authorize, token, () => {
            update(step.id, { phase: "approval", approval: "pending" });
            status = "awaiting-approval";
          });
          return;
        }
        after(PHASE_MS.authorize, token, () => runTool(step, cursor, token));
      });
    });
  };

  const decide = (callId: string, decision: "approved" | "rejected") => {
    if (status !== "awaiting-approval") return false;
    const index = script.findIndex((step) => step.kind === "call" && step.id === callId);
    const call = calls.find((candidate) => candidate.id === callId);
    if (index < 0 || call?.approval !== "pending") return false;
    status = "running";
    update(callId, { approval: decision });
    if (decision === "approved")
      runTool(script[index] as ScriptStep & { kind: "call" }, index, run);
    else finishCall(callId, "rejected", index, run);
    return true;
  };

  return {
    start: () => {
      run += 1;
      status = "running";
      calls = [];
      answer = null;
      sentBeforeCancel = null;
      lastOutcome = "ok";
      executing = null;
      next(0, run);
    },
    approve: (callId) => decide(callId, "approved"),
    reject: (callId) => decide(callId, "rejected"),
    cancel: () => {
      if (status !== "running" && status !== "awaiting-approval") return false;
      if (
        executing &&
        TOOLS[calls.find((call) => call.id === executing)!.tool].access === "write"
      ) {
        sentBeforeCancel = executing;
      }
      calls = calls.map((call) =>
        call.outcome
          ? call
          : {
              ...call,
              outcome: "cancelled",
              approval: call.approval === "pending" ? null : call.approval,
            }
      );
      status = "cancelled";
      executing = null;
      return true;
    },
    snapshot: () => ({
      run,
      status,
      calls,
      answer,
      outbox: [...outbox],
      sentBeforeCancel,
    }),
  };
};
