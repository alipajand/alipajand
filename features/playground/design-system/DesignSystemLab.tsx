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
import { LAB_LOAD_FAILED } from "data/playground";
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
    </LabLayout>
  </main>
);
