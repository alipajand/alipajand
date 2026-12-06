import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { STATE_SECTION } from "data/architectureLab/lab";
import {
  INBOX_MESSAGES,
  PREDICTION_CAPTION,
  PREDICTION_HEADERS,
  predictionCell,
  RENDER_TREE_STATIC_LABEL,
  STATE_ACTIONS,
  STATE_EXPERIMENT,
  STATE_REFERENCE,
  STATE_STRATEGY_LABELS,
} from "data/architectureLab/state";
import { LAB_NO_SCRIPT } from "data/playground";
import styles from "features/playground/architecture/Architecture.module.css";
import { LabIsland } from "features/playground/architecture/LabIsland";
import {
  type InboxAction,
  predictRenders,
  renderTotal,
  STATE_STRATEGIES,
} from "features/playground/architecture/model/renders";
import { ReferenceTable } from "features/playground/architecture/ReferenceTable";
import { describeRenderChange, inboxRenderTree } from "features/playground/architecture/state/tree";
import { RenderTree } from "features/playground/architecture/viz/RenderTree";

const ACTIONS: readonly { label: string; action: InboxAction }[] = [
  { label: STATE_ACTIONS.filter, action: { type: "filter", value: "f" } },
  { label: STATE_ACTIONS.toggle, action: { type: "toggle", id: "2" } },
];

const INITIAL = { filter: "", messages: INBOX_MESSAGES };

const predictionNames = (report: ReturnType<typeof predictRenders>) =>
  [...report]
    .filter(([, outcome]) => outcome.renders > 0)
    .map(([name, outcome]) => (outcome.renders > 1 ? `${name} ×${outcome.renders}` : name));

const PredictionTable = () => (
  <div className={styles.tableScroll} role="region" aria-label={PREDICTION_CAPTION} tabIndex={0}>
    <table className={styles.table}>
      <caption className={styles.tableCaption}>{PREDICTION_CAPTION}</caption>
      <thead>
        <tr>
          <th scope="col">{PREDICTION_HEADERS.strategy}</th>
          {ACTIONS.map(({ label }) => (
            <th key={label} scope="col">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {STATE_STRATEGIES.map((strategy) => (
          <tr key={strategy}>
            <th scope="row">{STATE_STRATEGY_LABELS[strategy]}</th>
            {ACTIONS.map(({ label, action }) => {
              const report = predictRenders(strategy, INITIAL, action);
              return (
                <td key={label}>
                  <span className={styles.cellTotal}>
                    {`${renderTotal(report)} ${PREDICTION_HEADERS.total.toLowerCase()}`}
                  </span>
                  {predictionCell(predictionNames(report))}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const StateSection = () => (
  <LabSection id={STATE_SECTION.id} title={STATE_SECTION.title} lede={STATE_SECTION.lede}>
    <Experiment
      id={STATE_EXPERIMENT.id}
      title={STATE_EXPERIMENT.title}
      evidence="measured"
      evidenceSource={STATE_EXPERIMENT.evidenceSource}
      summary={STATE_EXPERIMENT.summary}
      notes={STATE_EXPERIMENT.notes}
    >
      <div className={styles.stack}>
        <LabIsland island="state">
          <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
          <RenderTree
            label={RENDER_TREE_STATIC_LABEL}
            nodes={inboxRenderTree("lifted")}
            describeChange={describeRenderChange}
          />
        </LabIsland>
        <PredictionTable />
      </div>
    </Experiment>
    <ReferenceTable
      id={STATE_REFERENCE.id}
      title={STATE_REFERENCE.title}
      caption={STATE_REFERENCE.caption}
      headers={STATE_REFERENCE.headers}
      rows={STATE_REFERENCE.rows}
      rowHeader="kind"
    />
  </LabSection>
);
