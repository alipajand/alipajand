"use client";

import { useMemo, useState } from "react";

import { Slider } from "components/hairline/Slider/Slider";
import { RENDERING_COPY, RENDERING_INPUTS } from "data/architectureLab/routing";
import styles from "features/playground/architecture/Architecture.module.css";
import {
  RENDERING_DEFAULTS,
  type RenderingSettings,
  renderingTimelines,
} from "features/playground/architecture/routing/rendering";
import { RenderingView } from "features/playground/architecture/routing/RenderingView";

const KEYS = Object.keys(RENDERING_INPUTS) as (keyof RenderingSettings)[];

const RenderingLab = () => {
  const [settings, setSettings] = useState<RenderingSettings>(RENDERING_DEFAULTS);
  const timelines = useMemo(() => renderingTimelines(settings), [settings]);
  return (
    <div className={styles.stack}>
      <fieldset className={styles.fieldset}>
        <legend className={styles.screenTitle}>{RENDERING_COPY.inputs}</legend>
        <div className={styles.controlRow}>
          {KEYS.map((key) => {
            const input = RENDERING_INPUTS[key];
            return (
              <Slider
                key={key}
                label={input.label}
                min={input.min}
                max={input.max}
                step={input.step}
                unit={input.unit}
                value={settings[key]}
                onChange={(value) => setSettings((current) => ({ ...current, [key]: value }))}
              />
            );
          })}
        </div>
        <p className={styles.panelNote}>{RENDERING_COPY.fixed}</p>
      </fieldset>
      <RenderingView timelines={timelines} />
    </div>
  );
};

export default RenderingLab;
