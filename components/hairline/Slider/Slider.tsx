"use client";

import { type ComponentPropsWithRef, useId, useState } from "react";

import styles from "components/hairline/Slider/Slider.module.css";

export interface SliderProps extends Omit<
  ComponentPropsWithRef<"input">,
  "type" | "value" | "defaultValue" | "onChange" | "min" | "max" | "step" | "children"
> {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  /** Controlled value. Pass `onChange` with it. */
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** Appended to the visible value and to aria-valuetext, such as "px" or "%". */
  unit?: string;
  hint?: string;
}

/**
 * A native range input with its value always shown beside the label. Arrow keys step, Page Up
 * and Page Down jump, Home and End go to the ends; aria-valuetext reads the unit.
 */
export const Slider = ({
  label,
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  onChange,
  unit = "",
  hint,
  id,
  className,
  ...props
}: SliderProps) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [own, setOwn] = useState(defaultValue ?? min);
  const current = value ?? own;
  const text = `${current}${unit}`;

  return (
    <div className={[styles.slider, className ?? ""].join(" ").trim()}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <output htmlFor={inputId} className={styles.value} aria-hidden="true">
        {text}
      </output>
      <input
        {...props}
        id={inputId}
        type="range"
        className={styles.input}
        min={min}
        max={max}
        step={step}
        value={current}
        aria-valuetext={unit ? text : undefined}
        aria-describedby={hint ? `${inputId}-hint` : undefined}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (value === undefined) setOwn(next);
          onChange?.(next);
        }}
      />
      {hint ? (
        <p id={`${inputId}-hint`} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
};
