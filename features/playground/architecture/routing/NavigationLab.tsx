"use client";

import { useState } from "react";

import { Select } from "components/hairline/Select/Select";
import { Switch } from "components/hairline/Switch/Switch";
import { NAVIGATION_COPY, NAVIGATION_DEFAULTS } from "data/architectureLab/routing";
import styles from "features/playground/architecture/Architecture.module.css";
import { announce } from "features/playground/architecture/viz/announcer";
import {
  NAVIGATION_PATHS,
  navigationPlan,
} from "features/playground/architecture/routing/navigation";
import { NavigationView } from "features/playground/architecture/routing/NavigationView";

const OPTIONS = NAVIGATION_PATHS.map((path) => ({ value: path, label: path }));

const NavigationLab = () => {
  const [settings, setSettings] = useState(NAVIGATION_DEFAULTS);
  const plan = navigationPlan(settings.from, settings.to, settings);

  const update = (next: Partial<typeof NAVIGATION_DEFAULTS>) => {
    const merged = { ...settings, ...next };
    setSettings(merged);
    if (merged.from !== merged.to) announce(NAVIGATION_COPY.announce(merged.from, merged.to));
  };

  return (
    <div className={styles.stack}>
      <div className={styles.controlRow}>
        <Select
          label={NAVIGATION_COPY.from}
          size="sm"
          options={OPTIONS}
          value={settings.from}
          onChange={(event) => update({ from: event.target.value })}
        />
        <Select
          label={NAVIGATION_COPY.to}
          size="sm"
          options={OPTIONS}
          value={settings.to}
          onChange={(event) => update({ to: event.target.value })}
        />
        <Switch
          label={NAVIGATION_COPY.slow}
          description={NAVIGATION_COPY.slowHint}
          checked={settings.slow}
          onChange={(event) => update({ slow: event.target.checked })}
        />
        <Switch
          label={NAVIGATION_COPY.fail}
          description={NAVIGATION_COPY.failHint}
          checked={settings.fail}
          onChange={(event) => update({ fail: event.target.checked })}
        />
      </div>
      <NavigationView plan={plan} />
    </div>
  );
};

export default NavigationLab;
