import { Button } from "components/hairline/Button/Button";
import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import {
  AGENT_STATUS_LABELS,
  DENIAL_LABELS,
  OUTCOME_LABELS,
  PHASE_LABELS,
  TOOL_ACCESS_LABELS,
  TOOL_DESCRIPTIONS,
  TOOL_ISSUE_LABELS,
  TOOL_SCENARIOS,
  TOOL_WORLD,
  TOOLS_COPY,
  type ToolScenario,
} from "data/aiLab/tools";
import styles from "features/playground/ai/Ai.module.css";
import {
  type AgentSnapshot,
  type CallTrace,
  createAgentRun,
  TOOL_NAMES,
  TOOLS,
} from "features/playground/ai/model/agent";
import { createScheduler } from "utils/scheduler";

export const finishedAgent = (scenario: ToolScenario = TOOL_SCENARIOS[0]): AgentSnapshot => {
  const scheduler = createScheduler();
  const agent = createAgentRun({ scheduler, script: scenario.script, world: TOOL_WORLD });
  agent.start();
  scheduler.runAll();
  return agent.snapshot();
};

const json = (value: unknown) => JSON.stringify(value, null, 2);

const policyText = (call: CallTrace) => {
  if (!call.authorization) return null;
  switch (call.authorization.verdict) {
    case "allowed":
      return TOOLS_COPY.allowed;
    case "needs-approval":
      return TOOLS_COPY.needsApproval;
    case "denied":
      return DENIAL_LABELS[call.authorization.reason];
  }
};

export interface ToolActions {
  approve: (callId: string) => void;
  reject: (callId: string) => void;
}

interface ToolsViewProps {
  scenario: ToolScenario;
  snapshot: AgentSnapshot;
  actions?: ToolActions;
}

export const ToolsView = ({ scenario, snapshot, actions }: ToolsViewProps) => {
  const pending = snapshot.calls.find((call) => call.approval === "pending");
  return (
    <div className={styles.stack}>
      <dl className={styles.facts}>
        <dt>{TOOLS_COPY.request}</dt>
        <dd>{scenario.request}</dd>
        <dt>{TOOLS_COPY.status}</dt>
        <dd>
          <b>{AGENT_STATUS_LABELS[snapshot.status]}</b>
        </dd>
      </dl>
      <Disclosure summary={TOOLS_COPY.toolsTable}>
        <div
          className={styles.tableScroll}
          role="region"
          aria-label={TOOLS_COPY.toolsTable}
          tabIndex={0}
        >
          <table className={styles.table}>
            <caption className={styles.caption}>{TOOLS_COPY.toolsTable}</caption>
            <thead>
              <tr>
                <th scope="col">{TOOLS_COPY.toolsHeaders.tool}</th>
                <th scope="col">{TOOLS_COPY.toolsHeaders.access}</th>
                <th scope="col">{TOOLS_COPY.toolsHeaders.does}</th>
              </tr>
            </thead>
            <tbody>
              {TOOL_NAMES.map((name) => (
                <tr key={name}>
                  <th scope="row" className={styles.mono}>
                    {name}
                  </th>
                  <td>{TOOL_ACCESS_LABELS[TOOLS[name].access]}</td>
                  <td>{TOOL_DESCRIPTIONS[name]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Disclosure>
      {pending && actions ? (
        <section className={styles.approval} aria-labelledby="tool-approval">
          <h4 className={styles.fieldTitle} id="tool-approval">
            {TOOLS_COPY.approvalTitle}
          </h4>
          <p className={styles.text}>{TOOLS_COPY.approvalBody}</p>
          <pre className={styles.code}>{`${pending.tool}(${json(pending.input)})`}</pre>
          <p className={styles.mute}>{TOOL_DESCRIPTIONS[pending.tool]}</p>
          <div className={styles.buttonRow}>
            <Button size="sm" variant="solid" onClick={() => actions.approve(pending.id)}>
              {TOOLS_COPY.approve}
            </Button>
            <Button size="sm" variant="outline" onClick={() => actions.reject(pending.id)}>
              {TOOLS_COPY.reject}
            </Button>
          </div>
        </section>
      ) : null}
      <section className={styles.tight} aria-labelledby="tool-calls">
        <h4 className={styles.panelTitle} id="tool-calls" tabIndex={-1}>
          {TOOLS_COPY.calls}
        </h4>
        {snapshot.calls.length === 0 ? (
          <p className={styles.mute}>{TOOLS_COPY.noCalls}</p>
        ) : (
          <ol className={styles.list}>
            {snapshot.calls.map((call, index) => (
              <li key={call.id} className={styles.call} data-outcome={call.outcome ?? undefined}>
                <p className={styles.callHead}>
                  <span className={styles.mono}>
                    {index + 1}. {call.tool}
                  </span>
                  <span className={styles.marker}>
                    {call.outcome ? OUTCOME_LABELS[call.outcome] : PHASE_LABELS[call.phase]}
                  </span>
                </p>
                <pre className={styles.code}>{json(call.input)}</pre>
                <dl className={styles.facts}>
                  <dt>{PHASE_LABELS.validated}</dt>
                  <dd>
                    {call.phase === "selected"
                      ? "—"
                      : call.issues.length
                        ? call.issues
                            .map((issue) => `${issue.field} ${TOOL_ISSUE_LABELS[issue.code]}`)
                            .join("; ")
                        : "✓"}
                  </dd>
                  <dt>{TOOLS_COPY.policy}</dt>
                  <dd>{policyText(call) ?? "—"}</dd>
                  {call.approval ? (
                    <>
                      <dt>{PHASE_LABELS.approval}</dt>
                      <dd>
                        {call.approval === "pending"
                          ? PHASE_LABELS.approval
                          : call.approval === "approved"
                            ? TOOLS_COPY.approve
                            : TOOLS_COPY.reject}
                      </dd>
                    </>
                  ) : null}
                </dl>
                {call.result ? (
                  <pre className={styles.code}>
                    {json(call.result.ok ? call.result.data : { error: call.result.error })}
                  </pre>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>
      {snapshot.sentBeforeCancel ? (
        <p className={styles.verdict} data-tone="warning">
          {TOOLS_COPY.sentBeforeCancel}
        </p>
      ) : null}
      <div className={styles.split}>
        <section className={styles.panel} aria-labelledby="tool-answer">
          <h4 className={styles.panelTitle} id="tool-answer">
            {TOOLS_COPY.answer}
          </h4>
          <p className={styles.text}>{snapshot.answer ?? TOOLS_COPY.noAnswer}</p>
        </section>
        <section className={styles.panel} aria-labelledby="tool-outbox">
          <h4 className={styles.panelTitle} id="tool-outbox">
            {TOOLS_COPY.outbox}
          </h4>
          {snapshot.outbox.length === 0 ? (
            <p className={styles.text}>{TOOLS_COPY.outboxEmpty}</p>
          ) : (
            <ul className={styles.list}>
              {snapshot.outbox.map((entry) => (
                <li key={entry.key} className={styles.mono}>
                  {TOOLS_COPY.outboxEntry(entry.recipient, entry.contractId, entry.key)}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
