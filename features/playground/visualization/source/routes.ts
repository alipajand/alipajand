import { readdirSync } from "node:fs";
import { join } from "node:path";

import { PLAYGROUND_LABS } from "data/playground";
import { TREE_COPY } from "data/visualizationLab/structure";
import {
  type PathEntry,
  type TreeDatum,
  treeFromPaths,
} from "features/playground/visualization/model/hierarchy";
import { getDedicatedCaseStudyProjects } from "utils/projects";

const APP = join(process.cwd(), "app");

const pageRoutes = (dir: string, segments: string[] = []): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      if (entry.name.startsWith("_") || entry.name === "api" || entry.name === "__tests__")
        return [];
      const grouped = entry.name.startsWith("(") && entry.name.endsWith(")");
      return pageRoutes(join(dir, entry.name), grouped ? segments : [...segments, entry.name]);
    }
    return entry.name === "page.tsx" ? [segments.join("/")] : [];
  });

/**
 * The site's page routes as a tree, from the app directory. The case study route is expanded
 * into its pages; the writing route stays one node, since posts publish on a schedule.
 */
export const routeTree = (): TreeDatum => {
  const projects = getDedicatedCaseStudyProjects();
  const labs = new Map(PLAYGROUND_LABS.map((lab) => [lab.href.slice(1), lab.title]));
  const entries: PathEntry[] = pageRoutes(APP).flatMap((route): PathEntry[] => {
    if (route.startsWith("portfolio/[slug]")) {
      const rest = route.slice("portfolio/[slug]".length);
      return projects.map((project) => ({
        path: `portfolio/${project.slug}${rest}`,
        label: rest ? undefined : project.name,
      }));
    }
    if (route === "writing/[slug]") return [{ path: route, label: TREE_COPY.dynamic }];
    return [{ path: route, label: labs.get(route) }];
  });
  return treeFromPaths(entries, TREE_COPY.root);
};
