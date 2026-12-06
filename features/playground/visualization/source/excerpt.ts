import { readFileSync } from "node:fs";
import { join } from "node:path";

import { exportedSource } from "features/playground/visualization/model/source";
import { highlightCode } from "utils/highlightCode";

const MODEL_DIR = join(process.cwd(), "features/playground/visualization/model");

/**
 * The highlighted source of one exported function in a model file, read at build time so the
 * excerpt is the code the chart runs. A missing name fails the build rather than showing
 * a stale excerpt.
 */
export const modelExcerpt = (file: string, name: string): string => {
  const source = exportedSource(readFileSync(join(MODEL_DIR, file), "utf8"), name);
  if (!source) throw new Error(`No export named ${name} in model/${file}`);
  return highlightCode(source, "ts");
};
