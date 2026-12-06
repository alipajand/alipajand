import { readFileSync } from "node:fs";
import { join } from "node:path";

import { PATTERN_FILES, type PatternId } from "data/architectureLab/components";
import { highlightCode } from "utils/highlightCode";

const PATTERN_DIR = join(process.cwd(), "features/playground/architecture/components/patterns");

/** Read at build time, so the excerpt on the page is the file the demo runs. */
export const patternSource = (id: PatternId): string =>
  highlightCode(readFileSync(join(PATTERN_DIR, PATTERN_FILES[id]), "utf8").trimEnd(), "tsx");
