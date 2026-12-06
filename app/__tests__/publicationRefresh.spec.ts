/** @jest-environment node */

import { readdirSync, readFileSync } from "fs";
import path from "path";

const APP_DIR = path.join(process.cwd(), "app");
const READS_PUBLICATION = /from "utils\/(posts|clock)"/;
const REVALIDATE = /^export const revalidate = (\d+);$/m;
const FORCE_DYNAMIC = /^export const dynamic = "force-dynamic";$/m;

function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : routeFiles(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

const surfaces = routeFiles(APP_DIR)
  .filter((file) => READS_PUBLICATION.test(readFileSync(file, "utf8")))
  .map((file) => path.relative(APP_DIR, file))
  .sort();

describe("publication refresh", () => {
  it("should find every route that reads publication state", () => {
    expect(surfaces).toEqual([
      "feed.xml/route.ts",
      "llms-full.txt/route.ts",
      "llms.txt/route.ts",
      "open-source/page.tsx",
      "page.tsx",
      "playground/ai/page.tsx",
      "portfolio/[slug]/page.tsx",
      "search-index.json/route.ts",
      "sitemap.ts",
      "writing/[slug]/opengraph-image.tsx",
      "writing/[slug]/page.tsx",
      "writing/page.tsx",
    ]);
  });

  it.each(surfaces)("%s should re-render at least hourly", (file) => {
    const source = readFileSync(path.join(APP_DIR, file), "utf8");

    if (FORCE_DYNAMIC.test(source)) return;
    expect(source.match(REVALIDATE)?.[1]).toBe("3600");
  });
});
