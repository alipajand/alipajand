import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { ASYNC_SECTION } from "data/architectureLab/lab";
import {
  LIFECYCLE_EXPERIMENT,
  OPTIMISTIC_EXPERIMENT,
  RACE_EXPERIMENT,
  raceScenarioDescription,
} from "data/architectureLab/requests";
import { LAB_NO_SCRIPT } from "data/playground";
import { LabIsland } from "features/playground/architecture/LabIsland";
import { INITIAL_LIFECYCLE } from "features/playground/architecture/model/lifecycle";
import { LifecycleView } from "features/playground/architecture/requests/LifecycleView";
import {
  OPTIMISTIC_DEFAULTS,
  optimisticMutations,
  optimisticTraces,
} from "features/playground/architecture/requests/optimistic";
import { OptimisticView } from "features/playground/architecture/requests/OptimisticView";
import { RACE_DEFAULTS, raceEnd, raceTraces } from "features/playground/architecture/requests/race";
import { RaceView } from "features/playground/architecture/requests/RaceView";

export const RequestsSection = () => {
  const race = raceTraces(RACE_DEFAULTS);
  const optimistic = optimisticTraces(OPTIMISTIC_DEFAULTS);
  return (
    <LabSection id={ASYNC_SECTION.id} title={ASYNC_SECTION.title} lede={ASYNC_SECTION.lede}>
      <Experiment
        id={LIFECYCLE_EXPERIMENT.id}
        title={LIFECYCLE_EXPERIMENT.title}
        evidence="simulated"
        evidenceSource={LIFECYCLE_EXPERIMENT.evidenceSource}
        summary={LIFECYCLE_EXPERIMENT.summary}
        notes={LIFECYCLE_EXPERIMENT.notes}
      >
        <LabIsland island="lifecycle">
          <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
          <LifecycleView state={INITIAL_LIFECYCLE} />
        </LabIsland>
      </Experiment>
      <Experiment
        id={RACE_EXPERIMENT.id}
        title={RACE_EXPERIMENT.title}
        evidence="simulated"
        evidenceSource={RACE_EXPERIMENT.evidenceSource}
        summary={RACE_EXPERIMENT.summary}
        notes={RACE_EXPERIMENT.notes}
      >
        <LabIsland island="race">
          <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
          <p>{raceScenarioDescription(RACE_DEFAULTS.scenario)}</p>
          <RaceView traces={race} time={raceEnd(race)} detail="naive" />
        </LabIsland>
      </Experiment>
      <Experiment
        id={OPTIMISTIC_EXPERIMENT.id}
        title={OPTIMISTIC_EXPERIMENT.title}
        evidence="simulated"
        evidenceSource={OPTIMISTIC_EXPERIMENT.evidenceSource}
        summary={OPTIMISTIC_EXPERIMENT.summary}
        notes={OPTIMISTIC_EXPERIMENT.notes}
      >
        <LabIsland island="optimistic">
          <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
          <OptimisticView
            traces={optimistic}
            mutations={optimisticMutations(OPTIMISTIC_DEFAULTS)}
            time={Number.POSITIVE_INFINITY}
          />
        </LabIsland>
      </Experiment>
    </LabSection>
  );
};
