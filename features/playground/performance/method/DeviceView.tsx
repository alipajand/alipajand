import { DEVICE_COPY, ENTRY_TYPE_USES, EXTRA_APIS } from "data/performanceLab/method";
import { ENTRY_TYPES } from "features/playground/performance/model/vitals";
import styles from "features/playground/performance/Performance.module.css";
import { TableScroll } from "features/playground/performance/viz/Tables";

export type DeviceFacts = Record<keyof typeof DEVICE_COPY.facts, string>;

export interface SupportRow {
  label: string;
  /** null until the browser has been checked. */
  supported: boolean | null;
  use: string;
}

export const DEFAULT_FACTS: DeviceFacts = {
  browser: DEVICE_COPY.notRead,
  platform: DEVICE_COPY.notRead,
  cores: DEVICE_COPY.notRead,
  memory: DEVICE_COPY.notRead,
  motion: DEVICE_COPY.notRead,
  refresh: DEVICE_COPY.notRead,
};

export const supportRows = (
  isSupported: (type: string) => boolean | null,
  worker: boolean | null,
  memory: boolean | null
): SupportRow[] => [
  ...ENTRY_TYPES.map((type) => ({
    label: `PerformanceObserver "${type}"`,
    supported: isSupported(type),
    use: ENTRY_TYPE_USES[type],
  })),
  { label: EXTRA_APIS.worker.label, supported: worker, use: EXTRA_APIS.worker.use },
  { label: EXTRA_APIS.memory.label, supported: memory, use: EXTRA_APIS.memory.use },
];

export const DEFAULT_SUPPORT = supportRows(() => null, null, null);

const status = (supported: boolean | null) =>
  supported === null
    ? DEVICE_COPY.notChecked
    : supported
      ? DEVICE_COPY.supported
      : DEVICE_COPY.unsupported;

export const DeviceView = ({
  facts,
  support,
}: {
  facts: DeviceFacts;
  support: readonly SupportRow[];
}) => (
  <div className={styles.stack}>
    <dl className={styles.facts} aria-label={DEVICE_COPY.factsCaption}>
      {(Object.keys(DEVICE_COPY.facts) as (keyof DeviceFacts)[]).map((key) => (
        <div key={key}>
          <dt>{DEVICE_COPY.facts[key]}</dt>
          <dd>{facts[key]}</dd>
        </div>
      ))}
    </dl>
    <TableScroll caption={DEVICE_COPY.supportCaption} captionId="device-support-caption">
      <thead>
        <tr>
          <th scope="col">{DEVICE_COPY.supportHeaders.api}</th>
          <th scope="col">{DEVICE_COPY.supportHeaders.status}</th>
          <th scope="col">{DEVICE_COPY.supportHeaders.use}</th>
        </tr>
      </thead>
      <tbody>
        {support.map((row) => (
          <tr key={row.label} data-supported={row.supported === false ? "false" : undefined}>
            <th scope="row" className={styles.mono}>
              {row.label}
            </th>
            <td>
              {row.supported === false ? <span aria-hidden="true">× </span> : null}
              {row.supported === true ? <span aria-hidden="true">✓ </span> : null}
              {status(row.supported)}
            </td>
            <td>{row.use}</td>
          </tr>
        ))}
      </tbody>
    </TableScroll>
  </div>
);
