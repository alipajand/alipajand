import { Disclosure } from "components/hairline/Disclosure/Disclosure";
import {
  REFERENCE_IMPORT_LABEL,
  REFERENCE_PASSES_THROUGH,
  referenceOpenInWorkbench,
  referencePropsCaption,
  REFERENCE_USAGE_SUMMARY,
  referenceUsageLabel,
  WORKBENCH_A11Y_HEADING,
  WORKBENCH_PARAM,
  WORKBENCH_SECTION,
} from "data/designSystem/lab";
import { componentReferenceId, REFERENCE_GROUPS, referenceGroupId } from "data/designSystem/nav";
import styles from "features/playground/design-system/DesignSystem.module.css";
import { PropsTable } from "features/playground/design-system/PropsTable";
import { generateUsage } from "utils/designSystem/codegen";
import { initialValues } from "utils/designSystem/controls";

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
            id={componentReferenceId(doc.id)}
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
  </>
);
