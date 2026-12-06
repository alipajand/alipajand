import { measureRouteAssets, stylesheetHrefs } from "./routeAssets.ts";

export { stylesheetHrefs };

export const CSS_BUDGET_BYTES = 30 * 1024;

/** The playground labs carry their own styles and are measured but not held to the content budget. */
export const isLabRoute = (route: string): boolean =>
  route === "/playground" || route.startsWith("/playground/");

export interface RouteCss {
  route: string;
  files: number;
  gzipBytes: number;
}

/**
 * Gzipped size (level 9, as in the bundle baseline) of the stylesheets each prerendered page
 * links, read from a finished `next build`. Pages that link no CSS are skipped.
 */
export const measureRouteCss = (nextDir: string): RouteCss[] =>
  measureRouteAssets(nextDir)
    .filter((entry) => entry.css.files > 0)
    .map(({ route, css }) => ({ route, files: css.files, gzipBytes: css.gzipBytes }));

export const overBudget = (routes: RouteCss[], budget = CSS_BUDGET_BYTES): RouteCss[] =>
  routes.filter((entry) => !isLabRoute(entry.route) && entry.gzipBytes > budget);
