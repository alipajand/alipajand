import type { GraphGroup } from "data/visualizationLab/structure";
import {
  type CompactGraph,
  type Graph,
  importers,
  type LayerCheck,
} from "features/playground/visualization/model/graph";
import { moduleGraph } from "features/playground/visualization/model/source";
import { readSourceFiles } from "features/playground/visualization/source/repository";

export const LAB_ROOT = "features/playground/visualization";

/** Groups that are only used for the layering checks, not drawn. */
type CheckGroup = "react" | "node";

const groupOf = (relative: string): GraphGroup => {
  const folder = relative.split("/")[0];
  if (folder === "model") return "model";
  if (folder === "viz") return "viz";
  if (folder === "source") return "source";
  return "views";
};

const externalGroup = (specifier: string): GraphGroup | CheckGroup | null => {
  if (specifier.startsWith("d3-")) return "d3";
  if (specifier === "react" || specifier === "react-dom") return "react";
  if (specifier.startsWith("node:")) return "node";
  if (specifier.startsWith("data/")) return "copy";
  if (specifier.startsWith("components/") || specifier.startsWith("utils/")) return "shared";
  return null;
};

export const labGraph = (): { graph: CompactGraph<GraphGroup>; checks: LayerCheck[] } => {
  const files = readSourceFiles([LAB_ROOT]).filter((file) => !file.path.includes("/__tests__/"));
  const full: Graph = moduleGraph(files, { root: LAB_ROOT, groupOf, externalGroup });
  const checks: LayerCheck[] = [
    {
      rule: "d3",
      offenders: importers(
        full,
        (node) => node.group !== "model",
        (node) => node.group === "d3"
      ),
    },
    {
      rule: "react",
      offenders: importers(
        full,
        (node) => node.group === "model",
        (node) => node.group === "react"
      ),
    },
    {
      rule: "source",
      offenders: importers(
        full,
        (node) => node.group !== "source",
        (node) => node.group === "node"
      ),
    },
  ];
  const drawn = full.nodes.filter((node) => node.group !== "react" && node.group !== "node");
  const index = new Map(drawn.map((node, position) => [node.id, position]));
  return {
    graph: {
      ids: drawn.map((node) => node.id),
      groups: drawn.map((node) => node.group as GraphGroup),
      edges: full.edges.flatMap((edge) => {
        const source = index.get(edge.source);
        const target = index.get(edge.target);
        return source === undefined || target === undefined
          ? []
          : [[source, target] as [number, number]];
      }),
    },
    checks,
  };
};
