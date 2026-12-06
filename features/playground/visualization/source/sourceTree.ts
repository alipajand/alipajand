import { TREEMAP_COPY } from "data/visualizationLab/composition";
import { type TreeDatum, treeFromPaths } from "features/playground/visualization/model/hierarchy";
import { lineCounts } from "features/playground/visualization/source/repository";

export const SOURCE_FOLDERS = ["app", "components", "features", "utils", "data", "scripts", "e2e"];
const DEPTH = 3;
const LOOSE_FILES = "(files)";

/**
 * Line counts summed into folders at most three levels deep. Files that sit beside subfolders
 * get a leaf of their own, since a treemap sizes a folder only by its children.
 */
export const sourceTree = (): TreeDatum => {
  const groups = new Map<string, { lines: number; files: number }>();
  for (const { path, lines } of lineCounts(SOURCE_FOLDERS)) {
    const folder = path.split("/").slice(0, -1).slice(0, DEPTH).join("/");
    const group = groups.get(folder) ?? { lines: 0, files: 0 };
    group.lines += lines;
    group.files += 1;
    groups.set(folder, group);
  }
  const keys = [...groups.keys()];
  return treeFromPaths(
    [...groups.entries()].map(([path, { lines, files }]) => ({
      path: keys.some((other) => other.startsWith(`${path}/`)) ? `${path}/${LOOSE_FILES}` : path,
      value: lines,
      count: files,
    })),
    TREEMAP_COPY.root
  );
};
