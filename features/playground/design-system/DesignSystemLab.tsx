import { LabHeader } from "components/lab/LabHeader";
import { LabLayout, LabSection } from "components/lab/LabLayout";
import type { LabNavItem } from "components/lab/LabSectionNav";
import { labNoticeClassName } from "components/lab/Experiment";
import { playgroundLabBreadcrumbs } from "data/breadcrumbs";
import {
  DESIGN_SYSTEM_LEDE,
  DESIGN_SYSTEM_OVERLINE,
  DESIGN_SYSTEM_TITLE,
  REFERENCE_SECTION,
  WORKBENCH_SECTION,
} from "data/designSystem/lab";
import {
  ACCESSIBILITY_DISCLAIMER,
  ACCESSIBILITY_DISCLAIMER_TITLE,
  ACCESSIBILITY_EXPERIMENTS,
  ACCESSIBILITY_SECTION,
} from "data/designSystem/accessibilityLab";
import { COMPOSITION_EXPERIMENTS, COMPOSITIONS_SECTION } from "data/designSystem/compositions";
import { FOUNDATION_BLOCKS, FOUNDATIONS_SECTION } from "data/designSystem/foundations";
import { LAB_LOAD_FAILED } from "data/playground";
import styles from "features/playground/design-system/DesignSystem.module.css";
import { Foundations } from "features/playground/design-system/Foundations";
import { LabExperiments } from "features/playground/design-system/LabExperiments";
import {
  ComponentReference,
  REFERENCE_GROUPS,
  referenceGroupId,
} from "features/playground/design-system/ComponentReference";
import { WorkbenchIsland } from "features/playground/design-system/WorkbenchIsland";
import { WorkbenchStatic } from "features/playground/design-system/WorkbenchStatic";

const NAV: readonly LabNavItem[] = [
  { id: WORKBENCH_SECTION.id, label: WORKBENCH_SECTION.title },
  {
    id: REFERENCE_SECTION.id,
    label: REFERENCE_SECTION.title,
    children: REFERENCE_GROUPS.map(({ group }) => ({ id: referenceGroupId(group), label: group })),
  },
  {
    id: FOUNDATIONS_SECTION.id,
    label: FOUNDATIONS_SECTION.title,
    children: Object.values(FOUNDATION_BLOCKS).map(({ id, title }) => ({ id, label: title })),
  },
  {
    id: ACCESSIBILITY_SECTION.id,
    label: ACCESSIBILITY_SECTION.title,
    children: ACCESSIBILITY_EXPERIMENTS.map(({ id, title }) => ({ id, label: title })),
  },
  {
    id: COMPOSITIONS_SECTION.id,
    label: COMPOSITIONS_SECTION.title,
    children: COMPOSITION_EXPERIMENTS.map(({ id, title }) => ({ id, label: title })),
  },
];

export const DesignSystemLab = () => (
  <main id="main-content" tabIndex={-1}>
    <LabHeader
      breadcrumbs={playgroundLabBreadcrumbs(DESIGN_SYSTEM_TITLE)}
      overline={DESIGN_SYSTEM_OVERLINE}
      title={DESIGN_SYSTEM_TITLE}
      lede={DESIGN_SYSTEM_LEDE}
    />
    <LabLayout nav={NAV}>
      <LabSection
        id={WORKBENCH_SECTION.id}
        title={WORKBENCH_SECTION.title}
        lede={WORKBENCH_SECTION.lede}
      >
        <WorkbenchIsland loadFailed={LAB_LOAD_FAILED} noteClassName={labNoticeClassName}>
          <WorkbenchStatic />
        </WorkbenchIsland>
      </LabSection>
      <LabSection
        id={REFERENCE_SECTION.id}
        title={REFERENCE_SECTION.title}
        lede={REFERENCE_SECTION.lede}
      >
        <ComponentReference />
      </LabSection>
      <LabSection
        id={FOUNDATIONS_SECTION.id}
        title={FOUNDATIONS_SECTION.title}
        lede={FOUNDATIONS_SECTION.lede}
      >
        <Foundations />
      </LabSection>
      <LabSection
        id={ACCESSIBILITY_SECTION.id}
        title={ACCESSIBILITY_SECTION.title}
        lede={ACCESSIBILITY_SECTION.lede}
      >
        <aside className={styles.disclaimer} aria-labelledby="accessibility-disclaimer-title">
          <h3 id="accessibility-disclaimer-title" className={styles.panelTitle}>
            {ACCESSIBILITY_DISCLAIMER_TITLE}
          </h3>
          {ACCESSIBILITY_DISCLAIMER.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </aside>
        <LabExperiments experiments={ACCESSIBILITY_EXPERIMENTS} />
      </LabSection>
      <LabSection
        id={COMPOSITIONS_SECTION.id}
        title={COMPOSITIONS_SECTION.title}
        lede={COMPOSITIONS_SECTION.lede}
      >
        <LabExperiments experiments={COMPOSITION_EXPERIMENTS} />
      </LabSection>
    </LabLayout>
  </main>
);
