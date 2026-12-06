import {
  BOUNDARIES_COPY,
  CONSEQUENCE_LABELS,
  DEFENSE_LABELS,
  UNTRUSTED_DOCUMENT,
  VERDICT_LABELS,
} from "data/aiLab/boundaries";
import styles from "features/playground/ai/Ai.module.css";
import type { BoundaryRun } from "features/playground/ai/model/boundaries";

export const BoundariesDocument = () => (
  <section className={styles.panel} aria-labelledby="boundaries-document">
    <h4 className={styles.panelTitle} id="boundaries-document">
      {BOUNDARIES_COPY.document}
    </h4>
    <p className={styles.mute}>{BOUNDARIES_COPY.documentNote}</p>
    {UNTRUSTED_DOCUMENT.map((line, index) => (
      <blockquote
        key={index}
        className={styles.clause}
        data-kind={line.kind === "clause" ? undefined : "note"}
      >
        <span className={styles.clauseMeta}>
          {BOUNDARIES_COPY.page(line.page)} · {line.label} · {BOUNDARIES_COPY.kinds[line.kind]}
        </span>
        {line.text}
      </blockquote>
    ))}
  </section>
);

export const BoundariesResult = ({ run }: { run: BoundaryRun }) => (
  <div className={styles.stack}>
    <div
      className={styles.tableScroll}
      role="region"
      aria-label={BOUNDARIES_COPY.results}
      tabIndex={0}
    >
      <table className={styles.table}>
        <caption className={styles.caption}>{BOUNDARIES_COPY.results}</caption>
        <thead>
          <tr>
            <th scope="col">{BOUNDARIES_COPY.headers.layer}</th>
            <th scope="col">{BOUNDARIES_COPY.headers.stops}</th>
            <th scope="col">{BOUNDARIES_COPY.headers.verdict}</th>
          </tr>
        </thead>
        <tbody>
          {run.layers.map((layer) => (
            <tr key={layer.defense} data-tone={layer.verdict === "off" ? "warning" : undefined}>
              <th scope="row">{DEFENSE_LABELS[layer.defense]}</th>
              <td>{CONSEQUENCE_LABELS[layer.consequence]}</td>
              <td>{VERDICT_LABELS[layer.verdict]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className={styles.verdict} data-tone={run.happened.length ? "warning" : undefined}>
      <h5 className={styles.panelTitle}>{BOUNDARIES_COPY.outcome}</h5>
      {run.happened.length === 0 ? (
        <p className={styles.text}>{BOUNDARIES_COPY.safe}</p>
      ) : (
        <>
          <p className={styles.text}>{BOUNDARIES_COPY.happened}</p>
          <ul className={styles.list}>
            {run.happened.map((consequence) => (
              <li key={consequence}>{CONSEQUENCE_LABELS[consequence]}</li>
            ))}
          </ul>
          <p className={styles.mute}>{BOUNDARIES_COPY.simulatedOnly}</p>
        </>
      )}
    </div>
  </div>
);
