import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { MODEL_SOURCE, SEARCH_SECTION } from "data/performanceLab/lab";
import { SEARCH_EXPERIMENT, SEARCH_MODEL_DEFAULTS, SEARCH_SIZES } from "data/performanceLab/search";
import { LAB_NO_SCRIPT } from "data/playground";
import { createRecords } from "features/playground/performance/model/dataset";
import { searchRecords } from "features/playground/performance/model/search";
import styles from "features/playground/performance/Performance.module.css";
import { PerformanceIsland } from "features/playground/performance/PerformanceIsland";
import { SearchModel, SearchResults } from "features/playground/performance/search/SearchView";

const PREVIEW_ROWS = 8;

export const SearchSection = () => (
  <LabSection id={SEARCH_SECTION.id} title={SEARCH_SECTION.title} lede={SEARCH_SECTION.lede}>
    <Experiment
      id={SEARCH_EXPERIMENT.id}
      title={SEARCH_EXPERIMENT.title}
      evidence="measured"
      evidenceSource={SEARCH_EXPERIMENT.evidenceSource}
      summary={SEARCH_EXPERIMENT.summary}
      notes={SEARCH_EXPERIMENT.notes}
    >
      <PerformanceIsland island="search">
        <div className={styles.stack}>
          <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
          <div className={styles.stage}>
            <SearchResults
              result={searchRecords(createRecords(SEARCH_SIZES[1]), "", "words", PREVIEW_ROWS)}
            />
          </div>
          <div className={styles.modelBlock}>
            <EvidenceBadge kind="simulated" source={MODEL_SOURCE} />
            <SearchModel searchMs={SEARCH_MODEL_DEFAULTS.searchMs} measured={false} />
          </div>
        </div>
      </PerformanceIsland>
    </Experiment>
  </LabSection>
);
