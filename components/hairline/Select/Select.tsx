import { type ComponentPropsWithRef, useId } from "react";

import {
  describedBy,
  Field,
  fieldControlClassName,
  fieldIds,
  type FieldOwnProps,
} from "components/hairline/Field/Field";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends FieldOwnProps, Omit<ComponentPropsWithRef<"select">, "size" | "children" | "multiple"> {
  options: readonly SelectOption[];
  /** A first option with an empty value, such as "All repositories". */
  emptyOption?: string;
  className?: string;
}

/**
 * A native <select>: the platform supplies keyboard type-ahead, the option list on touch
 * devices and the screen reader semantics, and it works before hydration.
 */
export const Select = ({
  label,
  hideLabel,
  hint,
  error,
  showOptional,
  size,
  className,
  id,
  required,
  options,
  emptyOption,
  "aria-describedby": ariaDescribedBy,
  ...props
}: SelectProps) => {
  const autoId = useId();
  const ids = fieldIds(id ?? autoId, hint, error);
  return (
    <Field
      ids={ids}
      label={label}
      hideLabel={hideLabel}
      hint={hint}
      error={error}
      required={required}
      showOptional={showOptional}
      size={size}
      className={className}
    >
      <select
        {...props}
        id={ids.controlId}
        required={required}
        className={fieldControlClassName}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(ids, ariaDescribedBy)}
      >
        {emptyOption !== undefined ? <option value="">{emptyOption}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
  );
};
