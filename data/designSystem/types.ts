export type ControlValue = string | number | boolean;

export type ControlValues = Readonly<Record<string, ControlValue | undefined>>;

export interface BooleanControl {
  kind: "boolean";
}

export interface SelectControl<V extends string = string> {
  kind: "select";
  options: readonly V[];
}

export interface TextControl {
  kind: "text";
  maxLength?: number;
}

export interface NumberControl {
  kind: "number";
  min: number;
  max: number;
  step: number;
  unit?: string;
}

export type Control = BooleanControl | SelectControl | TextControl | NumberControl;

/**
 * The control a prop's type allows: a union of string literals gets a select, a free string
 * (or anything that accepts one, such as ReactNode) a text input, and so on. A doc can only
 * offer options the component's own type accepts.
 */
export type ControlFor<V> = [V] extends [boolean]
  ? BooleanControl
  : [V] extends [number]
    ? NumberControl
    : [V] extends [string]
      ? string extends V
        ? TextControl
        : SelectControl<V> | TextControl
      : string extends V
        ? TextControl
        : never;

type Primitive<V> = Extract<V, ControlValue>;

export interface PropDoc<P, K extends keyof P> {
  name: K & string;
  /** The type as a reader sees it in the API table. */
  type: string;
  description: string;
  required?: boolean;
  /** The component's own default; generated code leaves a prop out when it matches. */
  defaultValue?: Primitive<NonNullable<P[K]>>;
  control?: ControlFor<NonNullable<P[K]>>;
  /** Starting value in the playground when it differs from the component default. */
  initial?: Primitive<NonNullable<P[K]>>;
}

export type PropDocFor<P> = { [K in keyof P]-?: PropDoc<P, K> }[keyof P];

/** A control that feeds the example rather than a prop, such as a toast's message. */
export interface ExampleInput {
  name: string;
  label: string;
  control: Control;
  initial: ControlValue;
}

export interface ExampleImport {
  from: string;
  names: readonly string[];
}

/** The parts of a usage example that are code rather than controlled props. */
export interface ExampleParts {
  imports?: readonly ExampleImport[];
  /** Statements at the top of the example component. */
  setup?: readonly string[];
  /** Elements rendered before the documented one, such as the button that opens a dialog. */
  before?: readonly string[];
  /** Props whose values are expressions, written before the controlled props. */
  fixed?: Readonly<Record<string, string>>;
  /** JSX children, one line each, when no controlled prop supplies them. */
  children?: readonly string[];
}

export type ComponentGroup = "Actions" | "Forms" | "Overlays" | "Feedback" | "Data" | "Labels";

export interface ComponentDoc<P> {
  id: string;
  name: string;
  /** Where to import it from, as this repository's path aliases resolve it. */
  importPath: string;
  group: ComponentGroup;
  summary: string;
  props: readonly PropDocFor<P>[];
  /** Native attributes passed through to the underlying element, if any. */
  passesThrough?: string;
  /** Rendered as the element's children rather than as an attribute. */
  childrenProp?: keyof P & string;
  inputs?: readonly ExampleInput[];
  example?: (values: ControlValues) => ExampleParts;
  accessibility: readonly string[];
  /** Whether the component reads `size` as density. */
  density?: boolean;
}

/** Erases the prop type once a doc has been checked against its component. */
export type AnyComponentDoc = ComponentDoc<Record<string, unknown>>;
