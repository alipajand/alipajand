import { buttonClassName } from "components/hairline/Button/Button";
import { Experiment, LabNoScript } from "components/lab/Experiment";
import { componentDoc } from "data/designSystem/components";
import {
  WORKBENCH_CODE_HEADING,
  WORKBENCH_CODE_LABEL,
  WORKBENCH_DEFAULT_COMPONENT,
  WORKBENCH_EVIDENCE_SOURCE,
  WORKBENCH_NOTES,
  WORKBENCH_PREVIEW_LABEL,
  WORKBENCH_SUMMARY,
  WORKBENCH_TITLE,
} from "data/designSystem/lab";
import { LAB_NO_SCRIPT } from "data/playground";
import styles from "features/playground/design-system/DesignSystem.module.css";
import { generateUsage } from "utils/designSystem/codegen";
import { initialValues } from "utils/designSystem/controls";

const doc = componentDoc(WORKBENCH_DEFAULT_COMPONENT)!;
const values = initialValues(doc);

/**
 * The workbench's starting state as plain HTML: the first component, its preview and its code.
 * Button attaches a click handler, which only a client component can do, so the preview here is
 * the same element with the same classes and no handler.
 */
export const WorkbenchStatic = () => (
  <Experiment
    id="component-workbench"
    title={WORKBENCH_TITLE}
    evidence="illustrative"
    evidenceSource={WORKBENCH_EVIDENCE_SOURCE}
    summary={WORKBENCH_SUMMARY}
    notice={<LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>}
    notes={WORKBENCH_NOTES}
  >
    <div className={`${styles.bench} ${styles.benchSingle}`}>
      <div className={styles.stage}>
        <div
          className={styles.frame}
          role="group"
          aria-label={`${WORKBENCH_PREVIEW_LABEL}: ${doc.name}`}
          data-preview-theme="page"
          data-motion="page"
          dir="ltr"
        >
          <button type="button" className={buttonClassName({})}>
            {String(values.children)}
          </button>
        </div>
      </div>
    </div>
    <div className={styles.code}>
      <div className={styles.codeHead}>
        <h4 className={styles.panelTitle}>{WORKBENCH_CODE_HEADING}</h4>
      </div>
      <pre className={styles.pre} tabIndex={0} role="region" aria-label={WORKBENCH_CODE_LABEL}>
        <code>{generateUsage(doc, values)}</code>
      </pre>
    </div>
  </Experiment>
);
