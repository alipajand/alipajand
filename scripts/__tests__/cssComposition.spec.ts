/** @jest-environment node */

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const ROOT = join(__dirname, "..", "..");

const moduleFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return moduleFiles(path);
    return entry.name.endsWith(".module.css") ? [path] : [];
  });

/** Declarations of each top-level single-class rule, outside media queries. */
const topLevelRules = (file: string): Map<string, Map<string, string>> => {
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = new Map<string, Map<string, string>>();
  for (const [, name, body] of css.matchAll(/(?:^|\n)\.([A-Za-z][\w-]*)\s*\{([^{}]*)\}/g)) {
    const declarations = rules.get(name) ?? new Map<string, string>();
    for (const [, property, value] of body.matchAll(/([\w-]+)\s*:\s*([^;]+);/g)) {
      declarations.set(property, value.trim());
    }
    rules.set(name, declarations);
  }
  return rules;
};

// Turbopack splits CSS by route, so two modules can reach a page in either order. A class that
// composes one from another file and sets the same property again wins only by that order.
describe("CSS module composition", () => {
  it("never overrides a property of a class composed from another file", () => {
    const files = ["app", "components", "features"].flatMap((dir) => moduleFiles(join(ROOT, dir)));
    const rules = new Map(files.map((file) => [file, topLevelRules(file)]));

    const conflicts = files.flatMap((file) =>
      [...(rules.get(file) ?? [])].flatMap(([name, declarations]) => {
        const composes = declarations.get("composes")?.match(/^([\w\s-]+?)\s+from\s+"([^"]+)"$/);
        if (!composes) return [];
        const source = join(dirname(file), composes[2]);
        return composes[1].split(/\s+/).flatMap((composed) => {
          const base = rules.get(source)?.get(composed);
          return [...declarations]
            .filter(([property]) => property !== "composes" && base?.has(property))
            .filter(([property, value]) => base?.get(property) !== value)
            .map(([property]) => `${relative(ROOT, file)} .${name}: ${property} over .${composed}`);
        });
      })
    );

    expect(conflicts).toEqual([]);
  });
});
