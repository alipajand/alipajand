import type { ReactNode } from "react";

import { Button } from "components/hairline/Button/Button";
import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { EvidenceBadge } from "components/hairline/Badge/Badge";
import styles from "features/ci-kit/CiPlanner.module.css";
import { StateMark } from "features/ci-kit/PlannerGraphParts";
import {
  CI_COMPARISON_COPY,
  CI_COMPONENT_STATE_LABELS,
  CI_JOB_STATE_LABELS,
  CI_PLANNER_COPY,
  CI_PLANNER_DEFAULT_COSTS,
  CI_PLANNER_FILES,
  CI_PLANNER_JOBS,
  CI_PLANNER_MAX_MINUTES,
  CI_PLANNER_MODEL,
  CI_STRATEGY_COPY,
  type CiJobState,
  ciComponentLabel,
  ciFallbackCauseText,
  ciJobLabel,
  ciJobReasonText,
  ciPlanSummary,
  formatMinutes,
} from "data/ciKitSimulation";
import {
  type JobCosts,
  judgeRun,
  minutesOf,
  ownerOf,
  passesWithoutJudge,
  type Plan,
  simulateRun,
  type StrategyEstimate,
} from "utils/ciPlanner";

export interface CiPlannerControls {
  onToggleFile: (path: string, checked: boolean) => void;
  onResetSelection: () => void;
  onClearSelection: () => void;
  onMissingJob: (job: string | null) => void;
  onCost: (key: string, raw: string) => void;
  onResetCosts: () => void;
}

export interface CiPlannerViewProps {
  selection: ReadonlySet<string>;
  plan: Plan;
  comparison: readonly StrategyEstimate[];
  costs: JobCosts;
  /** The text in each minutes field, which may be mid-edit or invalid. */
  costInputs: Readonly<Record<string, string>>;
  missingJob: string | null;
  graph: ReactNode;
  /** Without controls the view is a static rendering: its inputs show the state and are disabled. */
  controls?: CiPlannerControls;
}

export const PLAN_COST_KEY = "plan";
export const RESULT_COST_KEY = "result";

export const parseMinutes = (raw: string): number | null => {
  if (raw.trim() === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 && value <= CI_PLANNER_MAX_MINUTES ? value : null;
};

export const defaultCostInputs = (): Record<string, string> => ({
  ...Object.fromEntries(
    Object.entries(CI_PLANNER_DEFAULT_COSTS.jobs).map(([id, minutes]) => [id, String(minutes)])
  ),
  [PLAN_COST_KEY]: String(CI_PLANNER_DEFAULT_COSTS.plan),
  [RESULT_COST_KEY]: String(CI_PLANNER_DEFAULT_COSTS.result),
});

/** A field that doesn't hold a valid number keeps its default until it does. */
export const costsFromInputs = (inputs: Readonly<Record<string, string>>): JobCosts => {
  const read = (key: string, fallback: number) => parseMinutes(inputs[key] ?? "") ?? fallback;
  return {
    jobs: Object.fromEntries(
      Object.entries(CI_PLANNER_DEFAULT_COSTS.jobs).map(([id, minutes]) => [id, read(id, minutes)])
    ),
    plan: read(PLAN_COST_KEY, CI_PLANNER_DEFAULT_COSTS.plan),
    result: read(RESULT_COST_KEY, CI_PLANNER_DEFAULT_COSTS.result),
  };
};

const jobState = (plan: Plan, required: boolean): CiJobState =>
  !required ? "skipped" : plan.mode === "full" ? "fallback" : "required";

const Files = ({ selection, controls }: Pick<CiPlannerViewProps, "selection" | "controls">) => (
  <fieldset className={styles.files} disabled={!controls}>
    <legend className={styles.blockLabel}>{CI_PLANNER_COPY.filesLegend}</legend>
    <p className={styles.filesHint}>{CI_PLANNER_COPY.filesHint}</p>
    <div className={styles.fileGroups}>
      {CI_PLANNER_FILES.map((group) => (
        <fieldset key={group.directory} className={styles.fileGroup}>
          <legend>{group.directory}</legend>
          <div>
            {group.files.map((path) => {
              const owner = ownerOf(CI_PLANNER_MODEL, path);
              return (
                <label key={path} className={styles.file}>
                  <input
                    type="checkbox"
                    name="changed-file"
                    value={path}
                    checked={selection.has(path)}
                    onChange={
                      controls
                        ? (event) => controls.onToggleFile(path, event.target.checked)
                        : undefined
                    }
                    readOnly={!controls}
                  />
                  <span className={styles.filePath}>{path}</span>
                  <span className={styles.fileOwner}>
                    {owner ? ciComponentLabel(owner) : CI_PLANNER_COPY.ownerNone}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
    {controls ? (
      <div className={styles.fileActions}>
        <Button size="sm" variant="outline" onClick={controls.onResetSelection}>
          {CI_PLANNER_COPY.resetSelection}
        </Button>
        <Button size="sm" variant="quiet" onClick={controls.onClearSelection}>
          {CI_PLANNER_COPY.clearSelection}
        </Button>
      </div>
    ) : null}
  </fieldset>
);

const PlanResults = ({ plan }: { plan: Plan }) => {
  const requiredJobs = plan.jobs.filter((job) => job.required);
  const skippedJobs = plan.jobs.filter((job) => !job.required);
  const jobOf = (id: string) => CI_PLANNER_JOBS.find((job) => job.id === id)!;
  return (
    <div className={styles.results}>
      <section className={styles.resultBlock} aria-labelledby="ci-plan-heading">
        <h3 id="ci-plan-heading" className={styles.resultHeading}>
          {CI_PLANNER_COPY.planHeading}
        </h3>
        <dl className={styles.facts}>
          <div>
            <dt>{CI_PLANNER_COPY.modeLabel}</dt>
            <dd>
              <span className={styles.mode}>{plan.mode}</span>.{" "}
              {ciPlanSummary(plan.mode, requiredJobs.length, plan.jobs.length)}
            </dd>
          </div>
          <div>
            <dt>{CI_PLANNER_COPY.reasonLabel}</dt>
            <dd>
              {plan.mode === "full"
                ? plan.causes.map(ciFallbackCauseText).join(" ")
                : plan.files.length
                  ? CI_PLANNER_COPY.impactReason
                  : CI_PLANNER_COPY.noChange}
            </dd>
          </div>
        </dl>
        <p className={styles.blockLabel}>{CI_PLANNER_COPY.componentsHeading}</p>
        <ul className={styles.list} aria-label={CI_PLANNER_COPY.componentsHeading}>
          {plan.components.map((component) => (
            <li key={component.id}>
              <StateMark state={component.state} />
              <span>
                <span className={styles.itemName}>{ciComponentLabel(component.id)}</span>{" "}
                <span className={styles.itemState}>
                  {CI_COMPONENT_STATE_LABELS[component.state]}
                  {component.state === "affected" && component.depth !== null
                    ? `, ${CI_PLANNER_COPY.depth(component.depth)}`
                    : ""}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.resultBlock} aria-labelledby="ci-required-heading">
        <h3 id="ci-required-heading" className={styles.resultHeading}>
          {CI_PLANNER_COPY.requiredHeading} ({requiredJobs.length})
        </h3>
        <ul className={styles.list} aria-labelledby="ci-required-heading">
          {requiredJobs.map((job) => {
            const state = jobState(plan, true);
            return (
              <li key={job.id}>
                <StateMark state={state} />
                <span>
                  <span className={styles.itemName}>{ciJobLabel(job.id)}</span>{" "}
                  <span className={styles.itemState}>{CI_JOB_STATE_LABELS[state]}</span>
                </span>
                <span className={styles.itemReason}>
                  {ciJobReasonText(job.reason, jobOf(job.id))}
                </span>
              </li>
            );
          })}
        </ul>
        <h3 id="ci-skipped-heading" className={styles.resultHeading}>
          {CI_PLANNER_COPY.skippedHeading} ({skippedJobs.length})
        </h3>
        {skippedJobs.length ? (
          <ul className={styles.list} aria-labelledby="ci-skipped-heading">
            {skippedJobs.map((job) => (
              <li key={job.id}>
                <StateMark state="skipped" />
                <span>
                  <span className={styles.itemName}>{ciJobLabel(job.id)}</span>{" "}
                  <span className={styles.itemState}>{CI_JOB_STATE_LABELS.skipped}</span>
                </span>
                <span className={styles.itemReason}>
                  {ciJobReasonText(job.reason, jobOf(job.id))}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.gateText}>{CI_PLANNER_COPY.noneSkipped}</p>
        )}
      </section>
    </div>
  );
};

const Verification = ({
  plan,
  costs,
  missingJob,
  controls,
}: Pick<CiPlannerViewProps, "plan" | "costs" | "missingJob" | "controls">) => {
  const required = plan.jobs.filter((job) => job.required).map((job) => job.id);
  const missing = missingJob && required.includes(missingJob) ? missingJob : null;
  const outcomes = simulateRun(plan, missing);
  const verdict = judgeRun(plan, outcomes);
  const withoutJudge = passesWithoutJudge(outcomes);
  const ran = plan.jobs.filter((job) => outcomes[job.id] === "success").map((job) => job.id);
  const minutes = Math.round((minutesOf(ran, costs) + costs.plan + costs.result) * 10) / 10;
  const full = minutesOf(
    plan.jobs.map((job) => job.id),
    costs
  );
  return (
    <section className={styles.verify} aria-labelledby="ci-verify-heading">
      <h3 id="ci-verify-heading" className={styles.resultHeading}>
        {CI_PLANNER_COPY.verifyHeading}
      </h3>
      <p className={styles.verifyLead}>{CI_PLANNER_COPY.verifyLead}</p>
      <label className={styles.field}>
        {CI_PLANNER_COPY.missingLabel}
        <select
          className={styles.select}
          value={missing ?? ""}
          disabled={!controls}
          onChange={
            controls ? (event) => controls.onMissingJob(event.target.value || null) : undefined
          }
        >
          <option value="">{CI_PLANNER_COPY.missingNone}</option>
          {required.map((id) => (
            <option key={id} value={id}>
              {ciJobLabel(id)}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.gates}>
        <div className={styles.gate}>
          <p className={styles.gateLabel}>{CI_PLANNER_COPY.judgeLabel}</p>
          <p className={styles.gateVerdict} data-passed={verdict.passed}>
            <StateMark state={verdict.passed ? "pass" : "fail"} />
            {verdict.passed ? CI_PLANNER_COPY.passed : CI_PLANNER_COPY.failed}
          </p>
          <p className={styles.gateText}>
            {missing ? CI_PLANNER_COPY.judgeFail(ciJobLabel(missing)) : CI_PLANNER_COPY.judgePass}
          </p>
          <ol className={styles.log} aria-label={CI_PLANNER_COPY.judgeLabel}>
            {verdict.lines.map((line) => (
              <li key={line.job}>
                {line.ok ? CI_PLANNER_COPY.verdictOk : CI_PLANNER_COPY.verdictFail} {line.job} (
                {line.outcome})
              </li>
            ))}
          </ol>
        </div>
        <div className={styles.gate}>
          <p className={styles.gateLabel}>{CI_PLANNER_COPY.noJudgeLabel}</p>
          <p className={styles.gateVerdict} data-passed={withoutJudge}>
            <StateMark state={withoutJudge ? "pass" : "fail"} />
            {withoutJudge ? CI_PLANNER_COPY.passed : CI_PLANNER_COPY.failed}
          </p>
          <p className={styles.gateText}>
            {missing
              ? CI_PLANNER_COPY.noJudgeMissing(ciJobLabel(missing))
              : CI_PLANNER_COPY.noJudgePass}
          </p>
        </div>
      </div>
      <p className={styles.cost}>
        <span className={styles.blockLabel}>{CI_PLANNER_COPY.costLabel}</span>
        <span className={styles.costValue}>{formatMinutes(minutes)}</span>
        <span>{CI_PLANNER_COPY.costNote(formatMinutes(full))}</span>
        <EvidenceBadge kind="simulated" />
      </p>
    </section>
  );
};

const COST_FIELDS: readonly { key: string; label: string }[] = [
  ...CI_PLANNER_JOBS.map((job) => ({ key: job.id, label: job.label })),
  { key: PLAN_COST_KEY, label: CI_COMPARISON_COPY.planJob },
  { key: RESULT_COST_KEY, label: CI_COMPARISON_COPY.resultJob },
];

const Comparison = ({
  comparison,
  costInputs,
  controls,
}: Pick<CiPlannerViewProps, "comparison" | "costInputs" | "controls">) => {
  const total = CI_PLANNER_JOBS.length;
  return (
    <section className={styles.comparison} aria-labelledby="ci-comparison-heading">
      <h3 id="ci-comparison-heading" className={styles.comparisonHeading}>
        {CI_COMPARISON_COPY.heading}
      </h3>
      <p className={styles.verifyLead}>{CI_COMPARISON_COPY.lead}</p>
      {/* Narrow screens scroll the table sideways, so keyboard users can focus it. */}
      <div
        className={styles.tableScroll}
        role="region"
        tabIndex={0}
        aria-labelledby="ci-comparison-heading"
      >
        <table className={styles.table}>
          <caption>
            <EvidenceBadge kind="simulated" /> {CI_COMPARISON_COPY.caption}
          </caption>
          <thead>
            <tr>
              <th scope="col">{CI_COMPARISON_COPY.columns.strategy}</th>
              <th scope="col">{CI_COMPARISON_COPY.columns.jobs}</th>
              <th scope="col">{CI_COMPARISON_COPY.columns.minutes}</th>
              <th scope="col">{CI_COMPARISON_COPY.columns.unsure}</th>
              <th scope="col">{CI_COMPARISON_COPY.columns.missing}</th>
            </tr>
          </thead>
          <tbody>
            {comparison.map((row) => (
              <tr key={row.id} data-strategy={row.id}>
                <th scope="row">
                  {CI_STRATEGY_COPY[row.id].label}
                  <span className={styles.strategyDetail}>{CI_STRATEGY_COPY[row.id].detail}</span>
                </th>
                <td className={styles.numeric}>
                  {CI_COMPARISON_COPY.jobsOf(row.jobs.length, total)}
                </td>
                <td className={styles.numeric}>{formatMinutes(row.minutes)}</td>
                <td>
                  {row.runsAllWhenUnsure ? CI_COMPARISON_COPY.runsAll : CI_COMPARISON_COPY.runsNone}
                  {row.missed.length ? (
                    <span className={styles.strategyDetail}>
                      {CI_COMPARISON_COPY.missed(row.missed.map(ciJobLabel).join(", "))}
                    </span>
                  ) : null}
                </td>
                <td>
                  <StateMark state={row.catchesMissingJob ? "pass" : "fail"} />{" "}
                  {row.catchesMissingJob ? CI_COMPARISON_COPY.caught : CI_COMPARISON_COPY.notCaught}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Disclosure summary={CI_COMPARISON_COPY.parametersSummary}>
        <div className={styles.parameters}>
          <p className={styles.parameterLead}>{CI_COMPARISON_COPY.parametersLead}</p>
          <fieldset
            className={styles.parameterGrid}
            disabled={!controls}
            aria-label={CI_COMPARISON_COPY.parametersSummary}
          >
            {COST_FIELDS.map(({ key, label }) => {
              const raw = costInputs[key] ?? "";
              const invalid = parseMinutes(raw) === null;
              const errorId = `ci-cost-${key}-error`;
              return (
                <label key={key} className={styles.parameter}>
                  {label}
                  <span className={styles.parameterInput}>
                    <input
                      className={styles.number}
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={CI_PLANNER_MAX_MINUTES}
                      step={0.5}
                      value={raw}
                      aria-invalid={invalid || undefined}
                      aria-describedby={invalid ? errorId : undefined}
                      onChange={
                        controls ? (event) => controls.onCost(key, event.target.value) : undefined
                      }
                      readOnly={!controls}
                    />
                    {CI_COMPARISON_COPY.minutesUnit}
                  </span>
                  {invalid ? (
                    <span id={errorId} className={styles.invalid}>
                      {CI_COMPARISON_COPY.invalid}
                    </span>
                  ) : null}
                </label>
              );
            })}
          </fieldset>
          {controls ? (
            <div>
              <Button size="sm" variant="outline" onClick={controls.onResetCosts}>
                {CI_COMPARISON_COPY.resetMinutes}
              </Button>
            </div>
          ) : null}
        </div>
      </Disclosure>
    </section>
  );
};

/**
 * The whole simulator for one state. Rendered on the server for the default change, and by the
 * island with controls once it loads, so both share one layout.
 */
export const CiPlannerView = (props: CiPlannerViewProps) => (
  <div className={styles.planner}>
    <Files selection={props.selection} controls={props.controls} />
    {props.graph}
    <PlanResults plan={props.plan} />
    <Verification
      plan={props.plan}
      costs={props.costs}
      missingJob={props.missingJob}
      controls={props.controls}
    />
    <Comparison
      comparison={props.comparison}
      costInputs={props.costInputs}
      controls={props.controls}
    />
  </div>
);
