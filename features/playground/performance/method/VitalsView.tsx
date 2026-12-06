import { formatBytes } from "data/performanceLab/lab";
import { RESOURCE_KIND_LABELS, VITALS_COPY } from "data/performanceLab/method";
import { RESOURCE_KINDS, type ResourceTotals } from "features/playground/performance/model/vitals";
import styles from "features/playground/performance/Performance.module.css";
import { TableScroll } from "features/playground/performance/viz/Tables";

export interface VitalRow {
  id: keyof typeof VITALS_COPY.metrics;
  value: string;
  rating: string | null;
  detail: string;
}

export const DEFAULT_VITALS: readonly VitalRow[] = (
  Object.keys(VITALS_COPY.metrics) as VitalRow["id"][]
).map((id) => ({ id, value: VITALS_COPY.notChecked, rating: null, detail: "" }));

export const VitalsView = ({
  vitals,
  resources,
  withheld = 0,
}: {
  vitals: readonly VitalRow[];
  resources: readonly ResourceTotals[] | null;
  withheld?: number;
}) => (
  <div className={styles.stack}>
    <TableScroll caption={VITALS_COPY.caption} captionId="vitals-caption">
      <thead>
        <tr>
          <th scope="col">{VITALS_COPY.headers.metric}</th>
          <th scope="col">{VITALS_COPY.headers.value}</th>
          <th scope="col">{VITALS_COPY.headers.rating}</th>
          <th scope="col">{VITALS_COPY.headers.detail}</th>
        </tr>
      </thead>
      <tbody>
        {vitals.map((row) => (
          <tr key={row.id}>
            <th scope="row">{VITALS_COPY.metrics[row.id]}</th>
            <td className={styles.number}>{row.value}</td>
            <td>{row.rating ?? ""}</td>
            <td>{row.detail}</td>
          </tr>
        ))}
      </tbody>
    </TableScroll>
    <TableScroll caption={VITALS_COPY.resourcesCaption} captionId="resources-caption">
      <thead>
        <tr>
          <th scope="col">{VITALS_COPY.resourceHeaders.kind}</th>
          <th scope="col">{VITALS_COPY.resourceHeaders.files}</th>
          <th scope="col">{VITALS_COPY.resourceHeaders.encoded}</th>
          <th scope="col">{VITALS_COPY.resourceHeaders.decoded}</th>
          <th scope="col">{VITALS_COPY.resourceHeaders.cache}</th>
        </tr>
      </thead>
      <tbody>
        {resources === null
          ? RESOURCE_KINDS.map((kind) => (
              <tr key={kind}>
                <th scope="row">{RESOURCE_KIND_LABELS[kind]}</th>
                <td colSpan={4}>{VITALS_COPY.notChecked}</td>
              </tr>
            ))
          : resources.map((row) => (
              <tr key={row.kind}>
                <th scope="row">{RESOURCE_KIND_LABELS[row.kind]}</th>
                <td className={styles.number}>{row.files}</td>
                <td className={styles.number}>{formatBytes(row.encoded)}</td>
                <td className={styles.number}>{formatBytes(row.decoded)}</td>
                <td className={styles.number}>{row.cached}</td>
              </tr>
            ))}
      </tbody>
    </TableScroll>
    {withheld > 0 ? <p className={styles.note}>{VITALS_COPY.withheld(withheld)}</p> : null}
  </div>
);
