import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import styles from "features/ci-kit/CiPlanner.module.css";
import { CiPlannerIsland } from "features/ci-kit/CiPlannerIsland";
import { CiPlannerView, costsFromInputs, defaultCostInputs } from "features/ci-kit/CiPlannerView";
import { StaticPlannerGraph } from "features/ci-kit/PlannerGraphParts";
import {
  CI_PLANNER_COPY,
  CI_PLANNER_DEFAULT_SELECTION,
  CI_PLANNER_MODEL,
} from "data/ciKitSimulation";
import { compareStrategies, planChange } from "utils/ciPlanner";

/**
 * The planner simulation section. The server renders the default change in full, so the page
 * reads the same without JavaScript; the island swaps in the interactive version near the
 * viewport.
 */
export const CiPlannerSection = () => {
  const selection = new Set(CI_PLANNER_DEFAULT_SELECTION);
  const plan = planChange(CI_PLANNER_MODEL, selection);
  const costInputs = defaultCostInputs();
  const costs = costsFromInputs(costInputs);
  return (
    <div className={styles.section}>
      <p className={styles.lead}>{CI_PLANNER_COPY.lead}</p>
      <Disclosure summary={CI_PLANNER_COPY.differencesSummary}>
        <ul className={styles.differences}>
          {CI_PLANNER_COPY.differences.map((difference, index) => (
            <li key={index}>{difference}</li>
          ))}
        </ul>
      </Disclosure>
      <p className={`${styles.notice} ${styles.noScript}`}>{CI_PLANNER_COPY.noScript}</p>
      <CiPlannerIsland loadFailed={CI_PLANNER_COPY.loadFailed} noteClassName={styles.notice}>
        <CiPlannerView
          selection={selection}
          plan={plan}
          comparison={compareStrategies(CI_PLANNER_MODEL, selection, costs)}
          costs={costs}
          costInputs={costInputs}
          missingJob={null}
          graph={<StaticPlannerGraph plan={plan} />}
        />
      </CiPlannerIsland>
    </div>
  );
};
