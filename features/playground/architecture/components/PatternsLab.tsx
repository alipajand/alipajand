"use client";

import type { ComponentType } from "react";

import { Tabs } from "components/hairline/Tabs/Tabs";
import {
  PATTERN_COPY,
  PATTERN_IDS,
  PATTERN_LABELS,
  PATTERN_SUMMARIES,
  type PatternId,
} from "data/architectureLab/components";
import styles from "features/playground/architecture/Architecture.module.css";
import { CompositionDemo } from "features/playground/architecture/components/patterns/Composition";
import { CompoundDemo } from "features/playground/architecture/components/patterns/Compound";
import { ControlledDemo } from "features/playground/architecture/components/patterns/Controlled";
import { HeadlessDemo } from "features/playground/architecture/components/patterns/Headless";
import { HookDemo } from "features/playground/architecture/components/patterns/Hook";
import { MonolithicDemo } from "features/playground/architecture/components/patterns/Monolithic";
import { UncontrolledDemo } from "features/playground/architecture/components/patterns/Uncontrolled";

const DEMOS: Record<PatternId, ComponentType> = {
  monolithic: MonolithicDemo,
  composition: CompositionDemo,
  compound: CompoundDemo,
  controlled: ControlledDemo,
  uncontrolled: UncontrolledDemo,
  headless: HeadlessDemo,
  hook: HookDemo,
};

const PatternsLab = () => (
  <Tabs
    label={PATTERN_COPY.tabs}
    size="sm"
    items={PATTERN_IDS.map((id) => {
      const Demo = DEMOS[id];
      return {
        value: id,
        label: PATTERN_LABELS[id],
        content: (
          <div className={styles.stack}>
            <p className={styles.description}>{PATTERN_SUMMARIES[id]}</p>
            <Demo />
          </div>
        ),
      };
    })}
  />
);

export default PatternsLab;
