import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import { COMPONENT_DOCS } from "data/designSystem/components";
import {
  REFERENCE_GROUP_ORDER,
  REFERENCE_IMPORT_LABEL,
  REFERENCE_PASSES_THROUGH,
  REFERENCE_PLANNED,
  REFERENCE_PLANNED_HEADING,
  referenceOpenInWorkbench,
  referencePropsCaption,
  REFERENCE_USAGE_SUMMARY,
  referenceUsageLabel,
  WORKBENCH_A11Y_HEADING,
  WORKBENCH_PARAM,
  WORKBENCH_SECTION,
} from "data/designSystem/lab";
import type { ComponentGroup } from "data/designSystem/types";
import styles from "features/playground/design-system/DesignSystem.module.css";
import { PropsTable } from "features/playground/design-system/PropsTable";
import { generateUsage } from "utils/designSystem/codegen";
import { initialValues } from "utils/designSystem/controls";

export const referenceGroupId = (group: ComponentGroup) => `components-${group.toLowerCase()}`;

export const REFERENCE_GROUPS = REFERENCE_GROUP_ORDER.map((group) => ({
  group,
  docs: COMPONENT_DOCS.filter((doc) => doc.group === group),
})).filter(({ docs }) => docs.length > 0);

/** Every component's documentation, rendered on the server. */
export const ComponentReference = () => (
  <>
    {REFERENCE_GROUPS.map(({ group, docs }) => (
      <section
        key={group}
        id={referenceGroupId(group)}
        className={styles.group}
        aria-labelledby={`${referenceGroupId(group)}-title`}
      >
        <h3 id={`${referenceGroupId(group)}-title`} className={styles.groupTitle}>
          {group}
        </h3>
        {docs.map((doc) => (
          <article
            key={doc.id}
            id={`component-${doc.id}`}
            className={styles.entry}
            aria-labelledby={`component-${doc.id}-title`}
          >
            <div className={styles.entryHead}>
              <h4 id={`component-${doc.id}-title`} className={styles.entryTitle}>
                {doc.name}
              </h4>
              <a
                className={styles.link}
                href={`?${WORKBENCH_PARAM}=${doc.id}#${WORKBENCH_SECTION.id}`}
              >
                {referenceOpenInWorkbench(doc.name)}
              </a>
            </div>
            <p>{doc.summary}</p>
            <p className={styles.importLine}>
              {REFERENCE_IMPORT_LABEL}:{" "}
              <code>{`import { ${doc.name} } from "${doc.importPath}";`}</code>
            </p>
            <PropsTable doc={doc} caption={referencePropsCaption(doc.name)} />
            {doc.passesThrough ? (
              <p className={styles.mute}>
                {REFERENCE_PASSES_THROUGH}: {doc.passesThrough}.
              </p>
            ) : null}
            <div>
              <h5 className={styles.panelTitle}>{WORKBENCH_A11Y_HEADING}</h5>
              <ul className={styles.notesList}>
                {doc.accessibility.map((note, index) => (
                  <li key={index}>{note}</li>
                ))}
              </ul>
            </div>
            <Disclosure summary={REFERENCE_USAGE_SUMMARY}>
              <pre
                className={styles.pre}
                tabIndex={0}
                role="region"
                aria-label={referenceUsageLabel(doc.name)}
              >
                <code>{generateUsage(doc, initialValues(doc))}</code>
              </pre>
            </Disclosure>
          </article>
        ))}
      </section>
    ))}
    <section className={styles.group} aria-labelledby="components-planned-title">
      <h3 id="components-planned-title" className={styles.groupTitle}>
        {REFERENCE_PLANNED_HEADING}
      </h3>
      <ul className={styles.planned}>
        {REFERENCE_PLANNED.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ul>
    </section>
  </>
);
