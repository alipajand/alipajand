import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { METHOD_SECTION } from "data/performanceLab/lab";
import {
  BUDGETS_REFERENCE,
  cssBudgetRow,
  DEVICE_EXPERIMENT,
  JS_BUDGETS,
  METHOD_REFERENCE,
  VITALS_EXPERIMENT,
} from "data/performanceLab/method";
import { LAB_NO_SCRIPT } from "data/playground";
import {
  DEFAULT_FACTS,
  DEFAULT_SUPPORT,
  DeviceView,
} from "features/playground/performance/method/DeviceView";
import { DEFAULT_VITALS, VitalsView } from "features/playground/performance/method/VitalsView";
import styles from "features/playground/performance/Performance.module.css";
import { PerformanceIsland } from "features/playground/performance/PerformanceIsland";
import { TableScroll } from "features/playground/performance/viz/Tables";
import { CSS_BUDGET_BYTES } from "../../../../scripts/cssBudget";

const BUDGETS = [...JS_BUDGETS, cssBudgetRow(CSS_BUDGET_BYTES / 1024)];

export const MethodSection = () => (
  <LabSection id={METHOD_SECTION.id} title={METHOD_SECTION.title} lede={METHOD_SECTION.lede}>
    <Experiment
      id={DEVICE_EXPERIMENT.id}
      title={DEVICE_EXPERIMENT.title}
      evidence="measured"
      evidenceSource={DEVICE_EXPERIMENT.evidenceSource}
      summary={DEVICE_EXPERIMENT.summary}
      notes={DEVICE_EXPERIMENT.notes}
    >
      <PerformanceIsland island="device">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <DeviceView facts={DEFAULT_FACTS} support={DEFAULT_SUPPORT} />
      </PerformanceIsland>
    </Experiment>
    <Experiment
      id={VITALS_EXPERIMENT.id}
      title={VITALS_EXPERIMENT.title}
      evidence="measured"
      evidenceSource={VITALS_EXPERIMENT.evidenceSource}
      summary={VITALS_EXPERIMENT.summary}
      notes={VITALS_EXPERIMENT.notes}
    >
      <PerformanceIsland island="vitals">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <VitalsView vitals={DEFAULT_VITALS} resources={null} />
      </PerformanceIsland>
    </Experiment>
    <section
      id={BUDGETS_REFERENCE.id}
      className={styles.reference}
      aria-labelledby={`${BUDGETS_REFERENCE.id}-title`}
    >
      <h3 id={`${BUDGETS_REFERENCE.id}-title`} className={styles.referenceTitle}>
        {BUDGETS_REFERENCE.title}
      </h3>
      <p className={styles.description}>{BUDGETS_REFERENCE.intro}</p>
      <TableScroll caption={BUDGETS_REFERENCE.caption} captionId="site-budgets-caption">
        <thead>
          <tr>
            <th scope="col">{BUDGETS_REFERENCE.headers.route}</th>
            <th scope="col">{BUDGETS_REFERENCE.headers.budget}</th>
            <th scope="col">{BUDGETS_REFERENCE.headers.check}</th>
          </tr>
        </thead>
        <tbody>
          {BUDGETS.map((row) => (
            <tr key={row.route}>
              <th scope="row">{row.route}</th>
              <td>{row.budget}</td>
              <td>{row.check}</td>
            </tr>
          ))}
        </tbody>
      </TableScroll>
    </section>
    <section
      id={METHOD_REFERENCE.id}
      className={styles.reference}
      aria-labelledby={`${METHOD_REFERENCE.id}-title`}
    >
      <h3 id={`${METHOD_REFERENCE.id}-title`} className={styles.referenceTitle}>
        {METHOD_REFERENCE.title}
      </h3>
      <ul className={styles.list}>
        {METHOD_REFERENCE.items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </section>
  </LabSection>
);
