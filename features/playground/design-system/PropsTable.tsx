import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import styles from "features/playground/design-system/DesignSystem.module.css";
import { PROPS_TABLE_HEADERS, PROPS_TABLE_NONE, PROPS_TABLE_REQUIRED } from "data/designSystem/lab";
import type { AnyComponentDoc } from "data/designSystem/types";

interface PropsTableProps {
  doc: AnyComponentDoc;
  caption: string;
}

/** A component's props as documented. No state, so the server and the workbench share it. */
export const PropsTable = ({ doc, caption }: PropsTableProps) => (
  <div className={styles.tableScroll} role="region" aria-label={caption} tabIndex={0}>
    <table className={styles.propsTable}>
      <caption>
        <VisuallyHidden>{caption}</VisuallyHidden>
      </caption>
      <thead>
        <tr>
          <th scope="col">{PROPS_TABLE_HEADERS.name}</th>
          <th scope="col">{PROPS_TABLE_HEADERS.type}</th>
          <th scope="col">{PROPS_TABLE_HEADERS.defaultValue}</th>
          <th scope="col">{PROPS_TABLE_HEADERS.description}</th>
        </tr>
      </thead>
      <tbody>
        {doc.props.map((prop) => (
          <tr key={prop.name}>
            <th scope="row">
              <code>{prop.name}</code>
              {prop.required ? (
                <span className={styles.required}> {PROPS_TABLE_REQUIRED}</span>
              ) : null}
            </th>
            <td>
              <code>{prop.type}</code>
            </td>
            <td>
              {prop.defaultValue === undefined ? (
                <span className={styles.none}>{PROPS_TABLE_NONE}</span>
              ) : (
                <code>{JSON.stringify(prop.defaultValue)}</code>
              )}
            </td>
            <td>{prop.description}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
