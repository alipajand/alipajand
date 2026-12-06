import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SOURCE_DIRS = ["app", "components", "features", "utils", "data"];
const MODEL_DIR = join("features", "playground", "visualization", "model");

const sourceFiles = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "__tests__" ? [] : sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.spec\.tsx?$/.test(entry.name) ? [path] : [];
  });

const importsOf = (file: string) =>
  [...readFileSync(join(ROOT, file), "utf8").matchAll(/from\s+"([^"]+)"/g)].map(
    (match) => match[1]
  );

const files = SOURCE_DIRS.flatMap(sourceFiles);

describe("visualization layering", () => {
  it("should import d3 only from the lab's models", () => {
    const offenders = files.filter(
      (file) =>
        !relative(MODEL_DIR, file).match(/^[^.]/) &&
        importsOf(file).some((specifier) => specifier.startsWith("d3-"))
    );
    expect(offenders).toEqual([]);
  });

  it("should keep React and the DOM out of the models", () => {
    const models = files.filter((file) => file.startsWith(MODEL_DIR));
    expect(models.length).toBeGreaterThan(10);
    const offenders = models.filter(
      (file) =>
        importsOf(file).some(
          (specifier) => specifier === "react" || specifier.startsWith("react-")
        ) || /\b(document|window)\./.test(readFileSync(join(ROOT, file), "utf8"))
    );
    expect(offenders).toEqual([]);
  });
});
