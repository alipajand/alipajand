import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { gzipSync } from "node:zlib";

export interface AssetTotal {
  files: number;
  gzipBytes: number;
}

export interface RouteAssets {
  route: string;
  htmlBytes: number;
  js: AssetTotal;
  css: AssetTotal;
}

const unique = (html: string, pattern: RegExp): string[] => [
  ...new Set([...html.matchAll(pattern)].map((match) => match[1])),
];

export const stylesheetHrefs = (html: string): string[] =>
  unique(html, /href="(\/_next\/static\/[^"]+?\.css)"/g);

/** Scripts and script preloads: what the page fetches before it is interactive. */
export const scriptSources = (html: string): string[] =>
  unique(html, /(?:src|href)="(\/_next\/static\/[^"]+?\.js)"/g);

const filesUnder = (dir: string, extension: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return filesUnder(path, extension);
    return entry.name.endsWith(extension) ? [path] : [];
  });

const routeFromFile = (appDir: string, file: string): string => {
  const path = relative(appDir, file)
    .split(sep)
    .join("/")
    .replace(/\.html$/, "");
  return path === "index" ? "/" : `/${path}`;
};

/** Gzip level 9, as in the bundle baseline. One instance per build so shared chunks are read once. */
export const createGzipSizer = (nextDir: string) => {
  const sizes = new Map<string, number>();
  return (href: string): number => {
    const known = sizes.get(href);
    if (known !== undefined) return known;
    const file = join(nextDir, href.replace(/^\/_next\//, "").split("?")[0]);
    const size = gzipSync(readFileSync(file), { level: 9 }).length;
    sizes.set(href, size);
    return size;
  };
};

const total = (hrefs: string[], gzipSize: (href: string) => number): AssetTotal => ({
  files: hrefs.length,
  gzipBytes: hrefs.reduce((sum, href) => sum + gzipSize(href), 0),
});

/**
 * The JavaScript and CSS each prerendered page references, read from a finished `next build`.
 * This is first-load transfer: chunks a page imports later, on interaction or visibility, are
 * not counted here (see `lazyChunks`).
 */
export const measureRouteAssets = (nextDir: string): RouteAssets[] => {
  const appDir = join(nextDir, "server", "app");
  const gzipSize = createGzipSizer(nextDir);

  return filesUnder(appDir, ".html")
    .map((file) => {
      const html = readFileSync(file, "utf8");
      return {
        route: routeFromFile(appDir, file),
        htmlBytes: statSync(file).size,
        js: total(scriptSources(html), gzipSize),
        css: total(stylesheetHrefs(html), gzipSize),
      };
    })
    .sort((a, b) => a.route.localeCompare(b.route));
};

export interface ChunkSize {
  href: string;
  gzipBytes: number;
}

/** Every built script no prerendered page references: dynamic imports, workers, navigation-only code. */
export const lazyChunks = (nextDir: string): ChunkSize[] => {
  const appDir = join(nextDir, "server", "app");
  const referenced = new Set(
    filesUnder(appDir, ".html").flatMap((file) => scriptSources(readFileSync(file, "utf8")))
  );
  const gzipSize = createGzipSizer(nextDir);

  return filesUnder(join(nextDir, "static"), ".js")
    .map((file) => `/_next/${relative(nextDir, file).split(sep).join("/")}`)
    .filter((href) => !referenced.has(href))
    .map((href) => ({ href, gzipBytes: gzipSize(href) }))
    .sort((a, b) => b.gzipBytes - a.gzipBytes || a.href.localeCompare(b.href));
};
