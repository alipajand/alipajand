import type {
  AnyComponentDoc,
  Control,
  ControlValue,
  ControlValues,
} from "data/designSystem/types";

export interface ControlField {
  name: string;
  label: string;
  control: Control;
  description?: string;
  /** A required text prop can be emptied but never left out. */
  required: boolean;
  /** Example inputs feed the example rather than a prop. */
  source: "prop" | "input";
}

/** Every control a doc offers, props first, in the order the doc lists them. */
export const controlFields = (doc: AnyComponentDoc): ControlField[] => [
  ...doc.props.flatMap((prop) =>
    prop.control
      ? [
          {
            name: prop.name,
            label: prop.name,
            control: prop.control as Control,
            description: prop.description,
            required: prop.required ?? false,
            source: "prop" as const,
          },
        ]
      : []
  ),
  ...(doc.inputs ?? []).map((input) => ({
    name: input.name,
    label: input.label,
    control: input.control,
    required: true,
    source: "input" as const,
  })),
];

/** The playground's starting state: each prop's `initial`, else the component's own default. */
export const initialValues = (doc: AnyComponentDoc): Record<string, ControlValue | undefined> => {
  const values: Record<string, ControlValue | undefined> = {};
  for (const prop of doc.props) {
    if (!prop.control) continue;
    values[prop.name] = (prop.initial ?? prop.defaultValue) as ControlValue | undefined;
  }
  for (const input of doc.inputs ?? []) values[input.name] = input.initial;
  return values;
};

/**
 * The props a preview passes for a set of control values: every controlled prop that has a
 * value, with the children prop as children. Generated code writes the same props, minus
 * those equal to the component's default.
 */
export const controlledProps = (
  doc: AnyComponentDoc,
  values: ControlValues
): Record<string, ControlValue> => {
  const props: Record<string, ControlValue> = {};
  for (const prop of doc.props) {
    const value = values[prop.name];
    if (!prop.control || value === undefined) continue;
    props[prop.name === doc.childrenProp ? "children" : prop.name] = value;
  }
  return props;
};

/** Values for each prop as the component would see it with nothing passed. */
export const componentDefaults = (doc: AnyComponentDoc): Record<string, ControlValue> =>
  Object.fromEntries(
    doc.props.flatMap((prop) =>
      prop.defaultValue === undefined ? [] : [[prop.name, prop.defaultValue as ControlValue]]
    )
  );

/** Text that exercises escaping in generated code: quotes, braces and angle brackets. */
export const AWKWARD_TEXT = 'Say "hi" {now} <b>& wave</b>';

const sampleValues = (
  { control, required }: ControlField,
  current: ControlValue | undefined
): (ControlValue | undefined)[] => {
  switch (control.kind) {
    case "boolean":
      return [true, false];
    case "select":
      return [...control.options];
    case "number":
      return [control.min, control.max];
    case "text":
      return [current, AWKWARD_TEXT, required ? "" : undefined];
  }
};

/**
 * States to check the generated code against: the starting state, then each control moved
 * through its sample values one at a time, then every select and boolean set together to its
 * last sample. Covers every option of every prop without a full cross product.
 */
export const variations = (doc: AnyComponentDoc): ControlValues[] => {
  const base = initialValues(doc);
  const fields = controlFields(doc);
  const single = fields.flatMap((field) =>
    sampleValues(field, base[field.name]).map((value) => ({ ...base, [field.name]: value }))
  );
  const combined = { ...base };
  for (const field of fields) {
    const samples = sampleValues(field, base[field.name]).filter((value) => value !== undefined);
    if (field.control.kind !== "text" && samples.length > 0) combined[field.name] = samples[0];
  }
  return [base, ...single, combined];
};

/** Keeps a value only if the control accepts it; otherwise the starting value stands. */
export const acceptValue = (
  field: ControlField,
  value: unknown,
  fallback: ControlValue | undefined
): ControlValue | undefined => {
  const control = field.control;
  if (value === undefined) return control.kind === "text" && !field.required ? undefined : fallback;
  if (control.kind === "boolean") return typeof value === "boolean" ? value : fallback;
  if (control.kind === "select") {
    return typeof value === "string" && control.options.includes(value) ? value : fallback;
  }
  if (control.kind === "number") {
    return typeof value === "number" && Number.isFinite(value)
      ? Math.min(Math.max(value, control.min), control.max)
      : fallback;
  }
  if (typeof value !== "string") return fallback;
  if (value === "" && !field.required) return undefined;
  return value.slice(0, control.maxLength ?? 200);
};
