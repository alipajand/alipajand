import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import {
  countLines,
  type LineCount,
  type SourceFile,
} from "features/playground/visualization/model/source";

const ROOT = process.cwd();
const SOURCE_EXTENSIONS = /\.(tsx?|css|mjs|cjs|md)$/;

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (
      entry.name.startsWith(".") ||
      entry.name === "node_modules" ||
      entry.name === "__screenshots__"
    ) {
      return [];
    }
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path);
    return SOURCE_EXTENSIONS.test(entry.name) ? [path] : [];
  });

const toRepoPath = (path: string) => relative(ROOT, path).split(sep).join("/");

/**
 * Read at build time, so the page describes the source of the build it ships in. The pages that
 * use it are prerendered, so the files are not traced into the server output.
 */
export const readSourceFiles = (folders: readonly string[]): SourceFile[] =>
  folders.flatMap((folder) =>
    walk(join(/*turbopackIgnore: true*/ ROOT, folder)).map((path) => ({
      path: toRepoPath(path),
      text: readFileSync(path, "utf8"),
    }))
  );

export const lineCounts = (folders: readonly string[]): LineCount[] =>
  readSourceFiles(folders).map((file) => ({ path: file.path, lines: countLines(file.text) }));
