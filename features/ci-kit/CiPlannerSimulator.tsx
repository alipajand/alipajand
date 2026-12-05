"use client";

import { useMemo, useState } from "react";

import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import { CiPlannerView, costsFromInputs, defaultCostInputs } from "features/ci-kit/CiPlannerView";
import { PlannerGraph } from "features/ci-kit/PlannerGraph";
import {
  CI_PLANNER_DEFAULT_SELECTION,
  CI_PLANNER_MODEL,
  ciPlannerAnnouncement,
} from "data/ciKitSimulation";
import { compareStrategies, planChange } from "utils/ciPlanner";

/**
 * The interactive simulator, loaded once the section comes near the viewport. It owns the
 * selection, the job that skips by mistake and the minutes, and announces each new plan in one
 * polite live region.
 */
const CiPlannerSimulator = () => {
  const [selection, setSelection] = useState<ReadonlySet<string>>(
    () => new Set(CI_PLANNER_DEFAULT_SELECTION)
  );
  const [missingJob, setMissingJob] = useState<string | null>(null);
  const [costInputs, setCostInputs] = useState(defaultCostInputs);
  const [announcement, setAnnouncement] = useState("");
  const [changed, setChanged] = useState(false);

  const plan = useMemo(() => planChange(CI_PLANNER_MODEL, selection), [selection]);
  const costs = useMemo(() => costsFromInputs(costInputs), [costInputs]);
  const comparison = useMemo(
    () => compareStrategies(CI_PLANNER_MODEL, selection, costs),
    [selection, costs]
  );

  const select = (next: ReadonlySet<string>) => {
    setChanged(true);
    setSelection(next);
    setMissingJob(null);
    const nextPlan = planChange(CI_PLANNER_MODEL, next);
    const required = nextPlan.jobs.filter((job) => job.required).length;
    const estimate = compareStrategies(CI_PLANNER_MODEL, next, costs).find(
      (strategy) => strategy.id === "verification"
    )!;
    setAnnouncement(
      ciPlannerAnnouncement(nextPlan.mode, required, nextPlan.jobs.length, estimate.minutes)
    );
  };

  return (
    <>
      <CiPlannerView
        selection={selection}
        plan={plan}
        comparison={comparison}
        costs={costs}
        costInputs={costInputs}
        missingJob={missingJob}
        graph={
          <PlannerGraph
            key={[...selection].sort().join("|")}
            plan={plan}
            autoplay={changed}
            announce={setAnnouncement}
          />
        }
        controls={{
          onToggleFile: (path, checked) => {
            const next = new Set(selection);
            if (checked) next.add(path);
            else next.delete(path);
            select(next);
          },
          onResetSelection: () => select(new Set(CI_PLANNER_DEFAULT_SELECTION)),
          onClearSelection: () => select(new Set()),
          onMissingJob: setMissingJob,
          onCost: (key, raw) => setCostInputs((inputs) => ({ ...inputs, [key]: raw })),
          onResetCosts: () => setCostInputs(defaultCostInputs()),
        }}
      />
      <VisuallyHidden as="div" role="status" aria-live="polite">
        {announcement}
      </VisuallyHidden>
    </>
  );
};

export default CiPlannerSimulator;
