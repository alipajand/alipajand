import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import {
  PATTERN_COPY,
  PATTERN_FILES,
  PATTERN_IDS,
  PATTERN_LABELS,
  PATTERN_SUMMARIES,
  PATTERNS_EXPERIMENT,
  PATTERNS_TABLE,
} from "data/architectureLab/components";
import { COMPONENTS_SECTION } from "data/architectureLab/lab";
import { LAB_NO_SCRIPT } from "data/playground";
import styles from "features/playground/architecture/Architecture.module.css";
import { patternSource } from "features/playground/architecture/components/patternSource";
import { LabIsland } from "features/playground/architecture/LabIsland";
import { ReferenceTable } from "features/playground/architecture/ReferenceTable";

export const PatternsSection = () => (
  <LabSection
    id={COMPONENTS_SECTION.id}
    title={COMPONENTS_SECTION.title}
    lede={COMPONENTS_SECTION.lede}
  >
    <Experiment
      id={PATTERNS_EXPERIMENT.id}
      title={PATTERNS_EXPERIMENT.title}
      evidence="illustrative"
      evidenceSource={PATTERNS_EXPERIMENT.evidenceSource}
      summary={PATTERNS_EXPERIMENT.summary}
      notes={PATTERNS_EXPERIMENT.notes}
    >
      <LabIsland island="patterns">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <dl className={styles.patternList}>
          {PATTERN_IDS.map((id) => (
            <div key={id}>
              <dt>{PATTERN_LABELS[id]}</dt>
              <dd>{PATTERN_SUMMARIES[id]}</dd>
            </div>
          ))}
        </dl>
      </LabIsland>
    </Experiment>
    <ReferenceTable
      id={PATTERNS_TABLE.id}
      title={PATTERNS_TABLE.title}
      caption={PATTERNS_TABLE.caption}
      headers={PATTERNS_TABLE.headers}
      rows={PATTERNS_TABLE.rows}
      rowHeader="pattern"
    />
    <section className={styles.reference} aria-labelledby="pattern-source-title">
      <h3 id="pattern-source-title" className={styles.referenceTitle}>
        {PATTERN_COPY.sourceTitle}
      </h3>
      {PATTERN_IDS.map((id) => (
        <Disclosure key={id} summary={PATTERN_COPY.sourceSummary(PATTERN_FILES[id])}>
          <pre className={styles.code} role="region" tabIndex={0} aria-label={PATTERN_FILES[id]}>
            <code
              className="hljs language-tsx"
              dangerouslySetInnerHTML={{ __html: patternSource(id) }}
            />
          </pre>
        </Disclosure>
      ))}
    </section>
  </LabSection>
);
