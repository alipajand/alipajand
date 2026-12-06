import { statSync } from "node:fs";
import { join } from "node:path";

import { RESUME_PDF_PATH } from "data/resume";

export const formatFileSize = (bytes: number): string =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/** Read at build time, so the size next to the download link is the committed file's. */
export const resumePdfSize = (root: string = process.cwd()): number | null => {
  try {
    return statSync(join(root, "public", RESUME_PDF_PATH)).size;
  } catch {
    return null;
  }
};
