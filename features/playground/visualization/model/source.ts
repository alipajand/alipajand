import type { Graph, GraphNode } from "features/playground/visualization/model/graph";

export interface SourceFile {
  /** Path from the repository root, with forward slashes. */
  path: string;
  text: string;
}

const IMPORT_PATTERN =
  /(?:^|\n)\s*(?:import|export)\s[^;]*?from\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;

/** Module specifiers a file imports, statically or with import(), in order of first use. */
export const importSpecifiers = (text: string): string[] => {
  const found = new Set<string>();
  for (const match of text.matchAll(IMPORT_PATTERN)) found.add(match[1] ?? match[2]);
  return [...found];
};

export interface GraphRules {
  /** The folder whose files become nodes, such as features/playground/visualization. */
  root: string;
  /** The group of a file inside the root, from its path below the root. */
  groupOf: (relative: string) => string;
  /** The group of anything imported from outside the root; null leaves it out. */
  externalGroup: (specifier: string) => string | null;
}

const stripExtension = (path: string) => path.replace(/\.(tsx?|css)$/, "");

/**
 * The import graph of the files under `rules.root`. Imports use the repository's absolute
 * aliases (features/…, data/…), so a specifier resolves to a file in the root by matching its
 * path without the extension. Type-only imports count: they are still a dependency.
 */
export const moduleGraph = (files: readonly SourceFile[], rules: GraphRules): Graph => {
  const inside = files.filter((file) => file.path.startsWith(`${rules.root}/`));
  const byModule = new Map(inside.map((file) => [stripExtension(file.path), file]));
  const nodes = new Map<string, GraphNode>();
  const edges: Graph["edges"] = [];
  const relative = (path: string) => path.slice(rules.root.length + 1);

  for (const file of inside) {
    const id = relative(file.path);
    nodes.set(id, { id, label: id, group: rules.groupOf(id) });
  }
  for (const file of inside) {
    const source = relative(file.path);
    for (const specifier of importSpecifiers(file.text)) {
      if (specifier.endsWith(".css")) continue;
      const local = byModule.get(specifier);
      if (local) {
        edges.push({ source, target: relative(local.path) });
        continue;
      }
      const group = rules.externalGroup(specifier);
      if (!group) continue;
      if (!nodes.has(specifier)) nodes.set(specifier, { id: specifier, label: specifier, group });
      edges.push({ source, target: specifier });
    }
  }
  return { nodes: [...nodes.values()], edges };
};

/**
 * The source of one exported declaration, with the comment above it: from `export const name`
 * or `export function name` up to the next top-level export or the end of the file.
 */
export const exportedSource = (text: string, name: string): string | null => {
  const lines = text.split("\n");
  const start = lines.findIndex((line) =>
    new RegExp(`^export (?:const|function|interface|type) ${name}\\b`).test(line)
  );
  if (start < 0) return null;
  let first = start;
  if (lines[start - 1]?.trim().endsWith("*/")) {
    while (first > 0 && !lines[first].trim().startsWith("/**")) first -= 1;
  }
  let end = start + 1;
  while (end < lines.length && !/^(export |\/\*\*)/.test(lines[end])) end += 1;
  return lines.slice(first, end).join("\n").trimEnd();
};

export interface LineCount {
  path: string;
  lines: number;
}

/** Non-blank lines, so formatting choices do not change the count much. */
export const countLines = (text: string): number =>
  text.split("\n").filter((line) => line.trim() !== "").length;
