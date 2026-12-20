/** @jest-environment node */

import { readFileSync } from "fs";
import { join } from "path";

import { E2E_SERVER_NOW } from "../../e2e/clock";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("e2e clock", () => {
  it("should build with the same instant the server runs at", () => {
    const scripts = JSON.parse(read("package.json")).scripts as Record<string, string>;
    expect(read("playwright.config.ts")).toContain("process.env.E2E_NOW ?? E2E_SERVER_NOW");
    expect(scripts["build:e2e"]).toContain(`E2E_NOW=${E2E_SERVER_NOW} `);
    expect(scripts["build:e2e"]).toContain("--require=./e2e/fixed-clock.cjs");
  });

  it("should use that build in the e2e job", () => {
    const e2eJob = read(".github/workflows/ci.yml").match(
      /\n {2}e2e:\n[\s\S]*?(?=\n {2}[\w-]+:\n|$)/
    );
    expect(e2eJob).not.toBeNull();
    const builds = [...e2eJob![0].matchAll(/run: pnpm (build\S*)/g)];
    expect(builds.length).toBeGreaterThan(0);
    for (const [, script] of builds) expect(script).toBe("build:e2e");
  });
});
