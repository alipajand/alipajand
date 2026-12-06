import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { type ChartEvidence, COMMON } from "data/visualizationLab/lab";
import { modelExcerpt } from "features/playground/visualization/source/excerpt";
import styles from "features/playground/visualization/Visualization.module.css";

const ORDER = ["why", "transform", "rendering", "cost", "access"] as const;

/** Why the chart was chosen and how it is made, with the model code it runs. Server only. */
export const Evidence = ({ id, evidence }: { id: string; evidence: ChartEvidence }) => (
  <section className={styles.evidence} aria-labelledby={`${id}-evidence`}>
    <h4 id={`${id}-evidence`} className={styles.evidenceTitle}>
      {COMMON.evidenceHeading}
    </h4>
    <dl className={styles.evidenceList}>
      {ORDER.map((key) => (
        <div key={key}>
          <dt>{COMMON.evidenceLabels[key]}</dt>
          <dd>{evidence[key]}</dd>
        </div>
      ))}
    </dl>
    {evidence.excerpt ? (
      <Disclosure summary={COMMON.excerpt(`model/${evidence.excerpt.file}`)}>
        <pre
          className={styles.code}
          role="region"
          tabIndex={0}
          aria-label={`model/${evidence.excerpt.file}: ${evidence.excerpt.name}`}
        >
          <code
            className="hljs language-ts"
            dangerouslySetInnerHTML={{
              __html: modelExcerpt(evidence.excerpt.file, evidence.excerpt.name),
            }}
          />
        </pre>
      </Disclosure>
    ) : null}
  </section>
);
