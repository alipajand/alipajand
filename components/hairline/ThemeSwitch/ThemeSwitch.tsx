"use client";

import { SegmentedControl } from "components/hairline/SegmentedControl/SegmentedControl";
import styles from "components/hairline/ThemeSwitch/ThemeSwitch.module.css";
import { THEME_OPTION_LABELS, THEME_SWITCH_LEGEND } from "data/pageChrome";
import {
  setThemePreference,
  THEME_PREFERENCES,
  type ThemePreference,
  useThemePreference,
} from "utils/theme/theme";

const OPTIONS = THEME_PREFERENCES.map((value) => ({ value, label: THEME_OPTION_LABELS[value] }));

interface ThemeSwitchProps {
  className?: string;
}

/** Light, dark or system theme. The choice persists in localStorage; system removes it. */
export const ThemeSwitch = ({ className }: ThemeSwitchProps) => {
  const preference = useThemePreference();

  return (
    <SegmentedControl<ThemePreference>
      legend={THEME_SWITCH_LEGEND}
      hideLegend
      name="theme"
      options={OPTIONS}
      value={preference}
      onChange={setThemePreference}
      className={className ? `${styles.switch} ${className}` : styles.switch}
    />
  );
};
