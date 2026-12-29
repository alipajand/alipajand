import { type ChangeEvent, useId } from "react";

import styles from "components/hairline/Checkbox/Choice.module.css";

export interface RadioOption<V extends string> {
  value: V;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps<V extends string> {
  legend: string;
  hideLegend?: boolean;
  /** Shared radio name; unique within the form. */
  name: string;
  options: readonly RadioOption<V>[];
  value?: V;
  defaultValue?: V;
  onChange?: (value: V) => void;
  /** vertical: one option per row, for options with descriptions. horizontal: short labels. */
  orientation?: "vertical" | "horizontal";
  disabled?: boolean;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
}

/** Native radios give the group one Tab stop and arrow-key selection. */
export const RadioGroup = <V extends string>({
  legend,
  hideLegend = false,
  name,
  options,
  value,
  defaultValue,
  onChange,
  orientation = "vertical",
  disabled = false,
  required = false,
  hint,
  error,
  className,
}: RadioGroupProps<V>) => {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const handleChange = onChange
    ? (event: ChangeEvent<HTMLInputElement>) => {
        const next = options.find((option) => option.value === event.target.value);
        if (next) onChange(next.value);
      }
    : undefined;

  return (
    <fieldset
      className={[styles.group, className ?? ""].join(" ").trim()}
      disabled={disabled}
      aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
    >
      <legend className={hideLegend ? styles.hiddenLegend : styles.legend}>{legend}</legend>
      <div className={orientation === "horizontal" ? styles.horizontal : styles.options}>
        {options.map((option, index) => {
          const optionId = `${id}-${index}`;
          return (
            <div key={option.value} className={styles.choice}>
              <input
                id={optionId}
                className={styles.input}
                type="radio"
                name={name}
                value={option.value}
                disabled={option.disabled}
                required={required}
                {...(value !== undefined
                  ? { checked: value === option.value, onChange: handleChange }
                  : { defaultChecked: defaultValue === option.value, onChange: handleChange })}
                aria-describedby={option.description ? `${optionId}-description` : undefined}
              />
              <span className={styles.text}>
                <label htmlFor={optionId} className={styles.label}>
                  {option.label}
                </label>
                {option.description ? (
                  <span id={`${optionId}-description`} className={styles.description}>
                    {option.description}
                  </span>
                ) : null}
              </span>
            </div>
          );
        })}
      </div>
      {hint ? (
        <p id={hintId} className={styles.note}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
};
