import { LabSection } from "components/lab/LabLayout";
import { METHOD_SECTION } from "data/visualizationLab/lab";
import { METHOD_COPY } from "data/visualizationLab/method";
import styles from "features/playground/visualization/Visualization.module.css";
import { ChartTable } from "features/playground/visualization/viz/figure";

const columns = (headers: readonly string[]) => headers.map((header) => ({ header }));

export const MethodSection = () => (
  <LabSection id={METHOD_SECTION.id} title={METHOD_SECTION.title} lede={METHOD_SECTION.lede}>
    <div className={styles.stack}>
      <ChartTable
        id="method-layers"
        caption={METHOD_COPY.layersCaption}
        columns={columns(METHOD_COPY.layersHeaders)}
        rows={METHOD_COPY.layers}
      />
      <ChartTable
        id="method-charts"
        caption={METHOD_COPY.chartsCaption}
        columns={columns(METHOD_COPY.chartsHeaders)}
        rows={METHOD_COPY.charts}
      />
      <section aria-labelledby="method-access" className={styles.method}>
        <h3 id="method-access">{METHOD_COPY.accessTitle}</h3>
        <ul>
          {METHOD_COPY.access.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="method-loading" className={styles.method}>
        <h3 id="method-loading">{METHOD_COPY.loadingTitle}</h3>
        {METHOD_COPY.loading.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </section>
    </div>
  </LabSection>
);
