import { type ComponentPropsWithRef, useId } from "react";

import {
  describedBy,
  Field,
  fieldControlClassName,
  fieldIds,
  type FieldOwnProps,
} from "components/hairline/Field/Field";

export interface TextFieldProps
  extends FieldOwnProps, Omit<ComponentPropsWithRef<"input">, "size" | "children"> {
  type?: "text" | "email" | "search" | "url" | "tel" | "password" | "number";
  /** Class for the wrapper; the input keeps the kit's styling. */
  className?: string;
}

/** Link the hint and error to the input so both are announced on focus. */
export const TextField = ({
  label,
  hideLabel,
  hint,
  error,
  showOptional,
  size,
  className,
  id,
  type = "text",
  required,
  "aria-describedby": ariaDescribedBy,
  ...props
}: TextFieldProps) => {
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
      <input
        {...props}
        id={ids.controlId}
        type={type}
        required={required}
        className={fieldControlClassName}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(ids, ariaDescribedBy)}
      />
    </Field>
  );
};

export interface TextAreaProps
  extends FieldOwnProps, Omit<ComponentPropsWithRef<"textarea">, "children"> {
  className?: string;
}

export const TextArea = ({
  label,
  hideLabel,
  hint,
  error,
  showOptional,
  size,
  className,
  id,
  required,
  "aria-describedby": ariaDescribedBy,
  ...props
}: TextAreaProps) => {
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
      <textarea
        {...props}
        id={ids.controlId}
        required={required}
        className={fieldControlClassName}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(ids, ariaDescribedBy)}
      />
    </Field>
  );
};
