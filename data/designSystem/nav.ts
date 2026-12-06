import {
  ACCESSIBILITY_EXPERIMENTS,
  ACCESSIBILITY_SECTION,
} from "data/designSystem/accessibilityLab";
import { COMPONENT_DOCS } from "data/designSystem/components";
import { COMPOSITION_EXPERIMENTS, COMPOSITIONS_SECTION } from "data/designSystem/compositions";
import { FOUNDATION_BLOCKS, FOUNDATIONS_SECTION } from "data/designSystem/foundations";
import { REFERENCE_GROUP_ORDER, REFERENCE_SECTION, WORKBENCH_SECTION } from "data/designSystem/lab";
import type { ComponentGroup } from "data/designSystem/types";
import type { LabNavItem } from "data/playground";

export const referenceGroupId = (group: ComponentGroup) => `components-${group.toLowerCase()}`;

export const componentReferenceId = (componentId: string) => `component-${componentId}`;

export const REFERENCE_GROUPS = REFERENCE_GROUP_ORDER.map((group) => ({
  group,
  docs: COMPONENT_DOCS.filter((doc) => doc.group === group),
})).filter(({ docs }) => docs.length > 0);

export const DESIGN_SYSTEM_LAB_NAV: readonly LabNavItem[] = [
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
