/** @jest-environment node */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";

import { isLabRoute, measureRouteCss, overBudget, stylesheetHrefs } from "../cssBudget";

const link = (href: string) => `<link rel="stylesheet" href="${href}" data-precedence="next"/>`;

describe("CSS budget", () => {
  let nextDir: string;

  const write = (path: string, content: string) => {
    const file = join(nextDir, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  };

  beforeEach(() => {
    nextDir = mkdtempSync(join(tmpdir(), "css-budget-"));
    write("static/chunks/shared.css", ".a{color:red}".repeat(50));
    write("static/chunks/lab.css", ".b{color:blue}".repeat(400));
    write(
      "server/app/index.html",
      link("/_next/static/chunks/shared.css") + link("/_next/static/chunks/shared.css")
    );
    write(
      "server/app/playground/design-system.html",
      link("/_next/static/chunks/shared.css") + link("/_next/static/chunks/lab.css")
    );
    write("server/app/_global-error.html", "<html></html>");
  });

  afterEach(() => rmSync(nextDir, { recursive: true, force: true }));

  it("collects each linked stylesheet once", () => {
    expect(
      stylesheetHrefs(link("/_next/static/chunks/a.css") + link("/_next/static/chunks/a.css"))
    ).toEqual(["/_next/static/chunks/a.css"]);
  });

  it("sums the gzipped stylesheets each prerendered page links", () => {
    const shared = gzipSync(".a{color:red}".repeat(50), { level: 9 }).length;
    const lab = gzipSync(".b{color:blue}".repeat(400), { level: 9 }).length;

    expect(measureRouteCss(nextDir)).toEqual([
      { route: "/", files: 1, gzipBytes: shared },
      { route: "/playground/design-system", files: 2, gzipBytes: shared + lab },
    ]);
  });

  it("flags content routes over the budget and leaves the labs out", () => {
    const routes = measureRouteCss(nextDir);

    expect(overBudget(routes, 10).map((entry) => entry.route)).toEqual(["/"]);
    expect(overBudget(routes)).toEqual([]);
    expect(isLabRoute("/playground")).toBe(true);
    expect(isLabRoute("/playgrounds")).toBe(false);
  });
});
