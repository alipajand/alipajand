/**
 * @jest-environment node
 */
import { join } from "node:path";

import ts from "typescript";

import { COMPONENT_DOCS } from "data/designSystem/components";
import { generateUsage } from "utils/designSystem/codegen";
import { variations } from "utils/designSystem/controls";

const ROOT = process.cwd();
const VIRTUAL_DIR = join(ROOT, "features/playground/design-system/__usage__");

const compilerOptions = (): ts.CompilerOptions => {
  const configPath = join(ROOT, "tsconfig.json");
  const { config } = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config, ts.sys, ROOT);
  return { ...parsed.options, noEmit: true, incremental: false, skipLibCheck: true };
};

/**
 * Type-checks the usage code the playground generates, for every option of every control,
 * against the real components. If a prop is renamed or an option removed, this fails, so the
 * playground can't drift into documenting an API that no longer exists.
 */
describe("generated usage code", () => {
  const files = new Map<string, string>();
  for (const doc of COMPONENT_DOCS) {
    variations(doc).forEach((values, index) => {
      files.set(join(VIRTUAL_DIR, `${doc.id}-${index}.tsx`), generateUsage(doc, values));
    });
  }

  it("covers every documented component", () => {
    const ids = new Set(
      [...files.keys()].map((file) =>
        file
          .split("/")
          .pop()!
          .replace(/-\d+\.tsx$/, "")
      )
    );
    expect([...ids]).toEqual(COMPONENT_DOCS.map((doc) => doc.id));
  });

  it("compiles against the components' exported prop types", () => {
    const options = compilerOptions();
    const host = ts.createCompilerHost(options);
    const readSource = host.getSourceFile.bind(host);
    const fileExists = host.fileExists.bind(host);
    const readFile = host.readFile.bind(host);
    host.getSourceFile = (fileName, languageVersion, ...rest) => {
      const text = files.get(fileName);
      return text === undefined
        ? readSource(fileName, languageVersion, ...rest)
        : ts.createSourceFile(fileName, text, languageVersion, true, ts.ScriptKind.TSX);
    };
    host.fileExists = (fileName) => files.has(fileName) || fileExists(fileName);
    host.readFile = (fileName) => files.get(fileName) ?? readFile(fileName);

    const program = ts.createProgram([join(ROOT, "next-env.d.ts"), ...files.keys()], options, host);
    const problems = ts
      .getPreEmitDiagnostics(program)
      .filter((diagnostic) => diagnostic.file && files.has(diagnostic.file.fileName))
      .map((diagnostic) => {
        const file = diagnostic.file!;
        const { line } = file.getLineAndCharacterOfPosition(diagnostic.start ?? 0);
        const source = files.get(file.fileName)!.split("\n")[line];
        return `${file.fileName.slice(VIRTUAL_DIR.length + 1)}:${line + 1} ${ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")}\n  ${source}`;
      });
    expect(problems).toEqual([]);
  }, 120_000);
});
