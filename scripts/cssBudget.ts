import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { gzipSync } from "node:zlib";

export const CSS_BUDGET_BYTES = 30 * 1024;

/** The playground labs carry their own styles and are measured but not held to the content budget. */
export const isLabRoute = (route: string): boolean =>
  route === "/playground" || route.startsWith("/playground/");

export interface RouteCss {
  route: string;
  files: number;
  gzipBytes: number;
}

export const stylesheetHrefs = (html: string): string[] => [
  ...new Set([...html.matchAll(/href="(\/_next\/static\/[^"]+?\.css)"/g)].map((match) => match[1])),
];

const htmlFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith(".html") ? [path] : [];
  });

const routeFromFile = (appDir: string, file: string): string => {
  const path = relative(appDir, file)
    .split(sep)
    .join("/")
    .replace(/\.html$/, "");
  return path === "index" ? "/" : `/${path}`;
};

/**
 * Gzipped size (level 9, as in the bundle baseline) of the stylesheets each prerendered page
 * links, read from a finished `next build`. Pages that link no CSS are skipped.
 */
export const measureRouteCss = (nextDir: string): RouteCss[] => {
  const appDir = join(nextDir, "server", "app");
  const sizes = new Map<string, number>();
  const gzipSize = (href: string): number => {
    const known = sizes.get(href);
    if (known !== undefined) return known;
    const file = join(nextDir, href.replace(/^\/_next\//, "").split("?")[0]);
    const size = gzipSync(readFileSync(file), { level: 9 }).length;
    sizes.set(href, size);
    return size;
  };

  return htmlFiles(appDir)
    .map((file) => {
      const hrefs = stylesheetHrefs(readFileSync(file, "utf8"));
      return {
        route: routeFromFile(appDir, file),
        files: hrefs.length,
        gzipBytes: hrefs.reduce((total, href) => total + gzipSize(href), 0),
      };
    })
    .filter((entry) => entry.files > 0)
    .sort((a, b) => a.route.localeCompare(b.route));
};

export const overBudget = (routes: RouteCss[], budget = CSS_BUDGET_BYTES): RouteCss[] =>
  routes.filter((entry) => !isLabRoute(entry.route) && entry.gzipBytes > budget);
