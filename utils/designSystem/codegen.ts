import type { AnyComponentDoc, ControlValue, ControlValues } from "data/designSystem/types";

const MAX_LINE = 80;
const INDENT = "  ";

const pascal = (name: string) => name.replace(/[^A-Za-z0-9]/g, "");

/** A JSX attribute, or null when the value is the component's default. */
export const formatAttribute = (
  name: string,
  value: ControlValue | undefined,
  defaultValue?: ControlValue
): string | null => {
  if (value === undefined || value === defaultValue) return null;
  if (value === true) return name;
  if (typeof value === "string") {
    return /^[^"{}\\<>&\n]*$/.test(value)
      ? `${name}="${value}"`
      : `${name}={${JSON.stringify(value)}}`;
  }
  return `${name}={${JSON.stringify(value)}}`;
};

/** Text as JSX children: plain when it is safe, otherwise a string expression. */
export const formatText = (text: string): string =>
  text === ""
    ? '{""}'
    : /^[^{}<>&\n]*$/.test(text) && text.trim() === text
      ? text
      : `{${JSON.stringify(text)}}`;

const indent = (lines: readonly string[], depth: number) =>
  lines
    .flatMap((line) => line.split("\n"))
    .map((line) => (line ? INDENT.repeat(depth) + line : line));

const formatKey = (key: string) => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key));

const inlineLiteral = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(inlineLiteral).join(", ")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).map(
      ([key, entry]) => `${formatKey(key)}: ${inlineLiteral(entry)}`
    );
    return `{ ${entries.join(", ")} }`;
  }
  return JSON.stringify(value);
};

/** A list of records as source, one record per line. */
export const formatLiteral = (records: readonly object[]): string =>
  ["[", ...records.map((record) => `${INDENT}${inlineLiteral(record)},`), "]"].join("\n");

const element = (
  tag: string,
  attributes: readonly string[],
  children: readonly string[]
): string[] => {
  const inline = [tag, ...attributes].join(" ");
  const openInline = `<${inline}`;
  const fitsOnOneLine = openInline.length + 2 <= MAX_LINE;
  const open = fitsOnOneLine ? [openInline] : [`<${tag}`, ...indent(attributes, 1)];
  if (children.length === 0) {
    return fitsOnOneLine ? [`${openInline} />`] : [...open, "/>"];
  }
  const single = children.length === 1 && !children[0].startsWith("<");
  if (
    fitsOnOneLine &&
    single &&
    openInline.length + children[0].length + tag.length + 4 <= MAX_LINE
  ) {
    return [`${openInline}>${children[0]}</${tag}>`];
  }
  return [
    ...(fitsOnOneLine ? [`${openInline}>`] : [...open, ">"]),
    ...indent(children, 1),
    `</${tag}>`,
  ];
};

const importLines = (
  doc: AnyComponentDoc,
  imports: NonNullable<ReturnType<NonNullable<AnyComponentDoc["example"]>>["imports"]>
) => {
  const byModule = new Map<string, Set<string>>();
  const add = (from: string, names: readonly string[]) => {
    const set = byModule.get(from) ?? new Set<string>();
    names.forEach((name) => set.add(name));
    byModule.set(from, set);
  };
  add(doc.importPath, [doc.name]);
  imports.forEach((entry) => add(entry.from, entry.names));
  const external = [...byModule.keys()].filter((from) => !from.includes("/")).sort();
  const local = [...byModule.keys()].filter((from) => from.includes("/")).sort();
  const line = (from: string) =>
    `import { ${[...byModule.get(from)!].sort().join(", ")} } from "${from}";`;
  return [
    ...external.map(line),
    ...(external.length && local.length ? [""] : []),
    ...local.map(line),
  ];
};

/**
 * Writes the usage example for a component in a given state, as a complete module: the imports,
 * then a component that renders it. Only props that differ from the component's defaults are
 * written, in the order the doc lists them.
 */
export const generateUsage = (doc: AnyComponentDoc, values: ControlValues): string => {
  const parts = doc.example?.(values) ?? {};
  const attributes = [
    ...Object.entries(parts.fixed ?? {}).map(([name, expression]) =>
      /^"[^"\\]*"$/.test(expression) ? `${name}=${expression}` : `${name}={${expression}}`
    ),
    ...doc.props
      .filter((prop) => prop.control && prop.name !== doc.childrenProp)
      .map((prop) =>
        formatAttribute(prop.name, values[prop.name], prop.defaultValue as ControlValue | undefined)
      )
      .filter((attribute): attribute is string => attribute !== null),
  ];
  const childValue = doc.childrenProp ? values[doc.childrenProp] : undefined;
  const children =
    childValue !== undefined ? [formatText(String(childValue))] : [...(parts.children ?? [])];
  const jsx = element(doc.name, attributes, children);
  const before = parts.before ?? [];
  const body = before.length > 0 ? ["<>", ...indent([...before, ...jsx], 1), "</>"] : jsx;
  const returned =
    body.length === 1 ? [`return ${body[0]};`] : ["return (", ...indent(body, 1), ");"];
  const setup = parts.setup ?? [];

  return [
    ...importLines(doc, parts.imports ?? []),
    "",
    `export function ${pascal(doc.name)}Example() {`,
    ...indent([...setup, ...(setup.length ? [""] : []), ...returned], 1),
    "}",
    "",
  ].join("\n");
};
