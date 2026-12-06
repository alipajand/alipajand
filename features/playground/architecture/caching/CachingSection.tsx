import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { CACHE_EXPERIMENT, FRAMEWORK_CACHING } from "data/architectureLab/caching";
import { CACHE_SECTION } from "data/architectureLab/lab";
import { LAB_NO_SCRIPT } from "data/playground";
import { cacheDefaultSnapshot } from "features/playground/architecture/caching/cache";
import { CacheView } from "features/playground/architecture/caching/CacheView";
import { LabIsland } from "features/playground/architecture/LabIsland";
import { ReferenceTable } from "features/playground/architecture/ReferenceTable";

export const CachingSection = () => (
  <LabSection id={CACHE_SECTION.id} title={CACHE_SECTION.title} lede={CACHE_SECTION.lede}>
    <Experiment
      id={CACHE_EXPERIMENT.id}
      title={CACHE_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={CACHE_EXPERIMENT.evidenceSource}
      summary={CACHE_EXPERIMENT.summary}
      notes={CACHE_EXPERIMENT.notes}
    >
      <LabIsland island="cache">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <CacheView snapshot={cacheDefaultSnapshot()} />
      </LabIsland>
    </Experiment>
    <ReferenceTable
      id={FRAMEWORK_CACHING.id}
      title={FRAMEWORK_CACHING.title}
      caption={FRAMEWORK_CACHING.caption}
      headers={FRAMEWORK_CACHING.headers}
      rows={FRAMEWORK_CACHING.rows}
      rowHeader="layer"
      sources={FRAMEWORK_CACHING.sources}
      sourcesLabel={FRAMEWORK_CACHING.sourcesLabel}
    />
  </LabSection>
);
