import type { ReactNode } from "react";

import styles from "components/hairline/SegmentedControl/SegmentedControl.module.css";

export interface SegmentedOption<V extends string> {
  value: V;
  label: ReactNode;
}

export interface SegmentedControlProps<V extends string> {
  /** Names the group for screen readers; shown above the options unless `hideLegend`. */
  legend: string;
  hideLegend?: boolean;
  /** Shared radio name; unique on the page. */
  name: string;
  options: readonly SegmentedOption<V>[];
  /** The selected option, or null when it is not known yet (for example before hydration). */
  value: V | null;
  onChange: (value: V) => void;
  /** sm: 28px segments for toolbars. md: 44px segments. */
  size?: "sm" | "md";
  className?: string;
}

/**
 * One choice out of a few, shown side by side. Built on native radio buttons in a fieldset, so
 * Tab enters the group once, arrow keys move between options, and screen readers announce
 * "radio button, 2 of 3" with the legend as the group name.
 */
export const SegmentedControl = <V extends string>({
  legend,
  hideLegend = false,
  name,
  options,
  value,
  onChange,
  size = "sm",
  className,
}: SegmentedControlProps<V>) => (
  <fieldset className={[styles.group, styles[size], className ?? ""].filter(Boolean).join(" ")}>
    <legend className={hideLegend ? styles.hiddenLegend : styles.legend}>{legend}</legend>
    <div className={styles.options}>
      {options.map((option) => (
        <label key={option.value} className={styles.option} data-value={option.value}>
          <input
            className={styles.input}
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  </fieldset>
);
