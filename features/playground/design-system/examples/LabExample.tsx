"use client";

import type { AccessibilityExampleId } from "data/designSystem/accessibilityLab";
import type { CompositionExampleId } from "data/designSystem/compositions";
import {
  ContrastExample,
  DialogExample,
  FocusRestoreExample,
  KeyboardExample,
  LiveExample,
  MotionExample,
  NamesExample,
  RtlExample,
  ValidationExample,
  WrappingExample,
} from "features/playground/design-system/examples/AccessibilityExamples";
import {
  ConfirmComposition,
  DashboardComposition,
  NotificationsComposition,
  SearchComposition,
  SettingsComposition,
  TableComposition,
} from "features/playground/design-system/examples/CompositionExamples";
import { MotionDemo } from "features/playground/design-system/examples/MotionDemo";

export type LabExampleId = AccessibilityExampleId | CompositionExampleId | "motion";

const EXAMPLES: Record<LabExampleId, () => React.JSX.Element> = {
  motion: MotionDemo,
  "a11y-keyboard": KeyboardExample,
  "a11y-focus-restore": FocusRestoreExample,
  "a11y-dialog": DialogExample,
  "a11y-names": NamesExample,
  "a11y-validation": ValidationExample,
  "a11y-live": LiveExample,
  "a11y-contrast": ContrastExample,
  "a11y-motion": MotionExample,
  "a11y-wrapping": WrappingExample,
  "a11y-rtl": RtlExample,
  "composition-settings": SettingsComposition,
  "composition-search": SearchComposition,
  "composition-table": TableComposition,
  "composition-confirm": ConfirmComposition,
  "composition-notifications": NotificationsComposition,
  "composition-dashboard": DashboardComposition,
};

/**
 * Every interactive example in the lab, in one chunk: the first island near the viewport loads
 * it and the rest reuse it.
 */
const LabExample = ({ example }: { example: LabExampleId }) => {
  const Example = EXAMPLES[example];
  return <Example />;
};

export default LabExample;
