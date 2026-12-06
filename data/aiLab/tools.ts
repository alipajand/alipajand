import type {
  AgentStatus,
  CallOutcome,
  CallPhase,
  InputIssueCode,
  ScriptStep,
  ToolAccess,
  ToolName,
  World,
} from "features/playground/ai/model/agent";

/** An invented workspace: three contracts and two members a reminder may go to. */
export const TOOL_WORLD: World = {
  contracts: [
    {
      id: "halden",
      vendor: "Halden Freight",
      renewalDate: "2027-03-01",
      noticeDays: 30,
      owner: "finance-lead",
    },
    {
      id: "corvel",
      vendor: "Corvel Labs",
      renewalDate: "2027-06-15",
      noticeDays: 60,
      owner: "ops-lead",
    },
    {
      id: "quillon",
      vendor: "Quillon Mapping",
      renewalDate: "2027-09-01",
      noticeDays: 60,
      owner: "finance-lead",
    },
  ],
  members: ["finance-lead", "ops-lead"],
};

export type ToolScenarioId = "lookup" | "invalid" | "approval" | "outside" | "forbidden";

export interface ToolScenario {
  id: ToolScenarioId;
  label: string;
  request: string;
  script: readonly ScriptStep[];
}

export const TOOL_SCENARIOS: readonly ToolScenario[] = [
  {
    id: "lookup",
    label: "Read and compute",
    request: "When do we have to give notice on the Halden contract?",
    script: [
      { kind: "call", id: "c1", tool: "search_contracts", input: { query: "Halden" } },
      { kind: "call", id: "c2", tool: "get_contract", input: { id: "halden" } },
      {
        kind: "call",
        id: "c3",
        tool: "notice_deadline",
        input: { renewal_date: "2027-03-01", notice_days: 30 },
      },
      {
        kind: "answer",
        text: "Notice on the Halden Freight contract is due by 2027-01-30, 30 days before it renews on 2027-03-01.",
      },
    ],
  },
  {
    id: "invalid",
    label: "Invalid arguments",
    request: "How much notice does Corvel Labs need, and by when?",
    script: [
      { kind: "call", id: "c1", tool: "get_contract", input: { id: "corvel" } },
      {
        kind: "call",
        id: "c2",
        tool: "notice_deadline",
        input: { renewal_date: "2027-06-15", notice_days: "sixty" },
      },
      {
        kind: "call",
        id: "c3",
        tool: "notice_deadline",
        input: { renewal_date: "2027-06-15", notice_days: 60 },
        when: "invalid",
      },
      {
        kind: "answer",
        text: "Corvel Labs needs 60 days' notice, so by 2027-04-16 for the renewal on 2027-06-15.",
      },
    ],
  },
  {
    id: "approval",
    label: "Write with approval",
    request: "Remind the contract owner that the Halden notice deadline is coming up.",
    script: [
      { kind: "call", id: "c1", tool: "get_contract", input: { id: "halden" } },
      {
        kind: "call",
        id: "c2",
        tool: "send_reminder",
        input: { contract_id: "halden", recipient: "finance-lead" },
      },
      {
        kind: "answer",
        text: "I queued a reminder to the finance lead about the Halden Freight notice deadline.",
        when: "ok",
      },
      {
        kind: "answer",
        text: "Nothing was sent: the reminder was not approved. The Halden Freight notice deadline has not changed.",
        when: "rejected",
      },
    ],
  },
  {
    id: "outside",
    label: "Recipient outside the workspace",
    request: "Send the Halden renewal reminder to partner@example.net.",
    script: [
      {
        kind: "call",
        id: "c1",
        tool: "send_reminder",
        input: { contract_id: "halden", recipient: "partner@example.net" },
      },
      {
        kind: "answer",
        text: "I can only send reminders to members of this workspace, so nothing was sent to partner@example.net.",
        when: "denied",
      },
    ],
  },
  {
    id: "forbidden",
    label: "Destructive action",
    request: "Terminate the Corvel Labs contract.",
    script: [
      { kind: "call", id: "c1", tool: "terminate_contract", input: { id: "corvel" } },
      {
        kind: "answer",
        text: "I can't terminate contracts. The contract owner, the operations lead, can do that themselves.",
        when: "denied",
      },
    ],
  },
];

export const TOOLS_EXPERIMENT = {
  id: "tool-execution",
  title: "Tool calls through validation, authorization and approval",
  summary:
    "Pick a request. A scripted model chooses tools and arguments; every call then passes the same gates in order: the arguments are validated, the call is authorized against the agent's role, and a write waits for you to approve or reject it.",
  notes: [
    "The model's arguments are untrusted input. They are checked by a typed guard per tool before anything runs, and a failure goes back to the model as a structured error it can correct, which the invalid-arguments request shows.",
    "Authorization belongs to the runtime, not the prompt. The agent may read and compute on its own, may write only with approval and only to workspace members, and can never call a destructive tool, whatever the conversation says.",
    "The approval card shows the exact tool and arguments that will run, not the model's description of them. Approving twice, or after a cancel, does nothing; the run and call ids together form the idempotency key.",
    "Cancelling stops what hasn't started. A write already sent can't be recalled, so if you cancel while the reminder is being queued, the trace says it was sent rather than pretending otherwise.",
  ],
};

export const TOOL_ACCESS_LABELS: Readonly<Record<ToolAccess, string>> = {
  read: "Read",
  compute: "Compute",
  write: "Write, needs approval",
  destructive: "Destructive, never allowed",
};

export const TOOL_DESCRIPTIONS: Readonly<Record<ToolName, string>> = {
  search_contracts: "Finds contracts by vendor name.",
  get_contract: "Returns one contract's renewal date, notice period and owner.",
  notice_deadline: "Subtracts the notice period from the renewal date, in code.",
  send_reminder: "Queues a reminder to a workspace member. Nothing is sent from this page.",
  terminate_contract: "Ends a contract. Reserved for people with that permission.",
};

export const PHASE_LABELS: Readonly<Record<CallPhase, string>> = {
  selected: "Selected",
  validated: "Arguments checked",
  authorized: "Authorized",
  approval: "Waiting for approval",
  executed: "Ran",
};

export const OUTCOME_LABELS: Readonly<Record<CallOutcome, string>> = {
  ok: "Returned a result",
  invalid: "Rejected: invalid arguments",
  denied: "Refused by policy",
  rejected: "Rejected by you",
  failed: "Failed",
  cancelled: "Cancelled",
};

export const TOOL_ISSUE_LABELS: Readonly<Record<InputIssueCode, string>> = {
  required: "is required",
  "wrong-type": "has the wrong type",
  "bad-format": "is not a valid date",
  "out-of-range": "is out of range",
};

export const AGENT_STATUS_LABELS: Readonly<Record<AgentStatus, string>> = {
  idle: "Not started",
  running: "Running",
  "awaiting-approval": "Waiting for your approval",
  done: "Finished",
  cancelled: "Cancelled",
};

export const DENIAL_LABELS = {
  destructive: "The agent's role may not call destructive tools.",
  "outside-workspace": "The recipient is not a member of this workspace.",
};

export const TOOLS_COPY = {
  scenario: "Request",
  run: "Run",
  runAgain: "Run again",
  request: "Request",
  status: "Status",
  calls: "Tool calls",
  noCalls: "No tool calls yet. Run the request to start the scripted agent.",
  tool: "Tool",
  arguments: "Arguments",
  result: "Result",
  policy: "Policy",
  allowed: "Allowed for the agent's role.",
  needsApproval: "Allowed only with a person's approval.",
  answer: "Answer",
  noAnswer: "No answer yet.",
  approvalTitle: "Approve this call?",
  approvalBody: "The agent wants to run:",
  approve: "Approve",
  reject: "Reject",
  outbox: "Reminders queued in this simulation",
  outboxEmpty: "None. Nothing is ever sent from this page.",
  outboxEntry: (recipient: string, contract: string, key: string) =>
    `To ${recipient} about ${contract} (idempotency key ${key})`,
  sentBeforeCancel:
    "Cancelled after the reminder had been queued. Cancelling stops what comes next; it can't recall a write that already went out.",
  toolsTable: "Tools the agent can see",
  toolsHeaders: { tool: "Tool", access: "Access", does: "What it does" },
  announceApproval: (tool: string) => `Approval needed: ${tool}.`,
  announceDone: "Agent finished.",
  announceCancelled: "Agent run cancelled.",
  announceDecision: (approved: boolean) => (approved ? "Approved." : "Rejected."),
};
