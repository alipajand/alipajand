/** @jest-environment node */

import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gzipSync } from "node:zlib";

import { budgetFor, checkJsBudgets, JS_BUDGETS, LAZY_CHUNK_BUDGET_BYTES } from "../jsBudget";
import { lazyChunks, scriptSources } from "../routeAssets";

const script = (src: string) => `<script src="${src}" async=""></script>`;
const preload = (href: string) => `<link rel="preload" as="script" href="${href}"/>`;

describe("JavaScript budget", () => {
  let nextDir: string;

  const write = (path: string, content: string | Buffer) => {
    const file = join(nextDir, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  };

  beforeEach(() => {
    nextDir = mkdtempSync(join(tmpdir(), "js-budget-"));
    write("static/chunks/framework.js", "function a(){}".repeat(40));
    write("static/chunks/home.js", "var b=1;".repeat(30));
    write("static/chunks/lab-experiment.js", "var c=2;".repeat(20));
    write(
      "server/app/index.html",
      script("/_next/static/chunks/framework.js") +
        preload("/_next/static/chunks/framework.js") +
        script("/_next/static/chunks/home.js")
    );
    write("server/app/playground/ai.html", script("/_next/static/chunks/framework.js"));
  });

  afterEach(() => rmSync(nextDir, { recursive: true, force: true }));

  it("collects scripts and script preloads once each", () => {
    expect(
      scriptSources(
        script("/_next/static/chunks/a.js") +
          preload("/_next/static/chunks/a.js") +
          preload("/_next/static/chunks/b.js")
      )
    ).toEqual(["/_next/static/chunks/a.js", "/_next/static/chunks/b.js"]);
  });

  it("sums the gzipped scripts each page references and matches it to its route class", () => {
    const gz = (text: string) => gzipSync(text, { level: 9 }).length;
    const framework = gz("function a(){}".repeat(40));
    const home = gz("var b=1;".repeat(30));

    const { routes, overBudget, unbudgeted } = checkJsBudgets(nextDir);

    expect(
      routes.map(({ route, files, gzipBytes, budget }) => [route, files, gzipBytes, budget?.id])
    ).toEqual([
      ["/", 2, framework + home, "home"],
      ["/playground/ai", 1, framework, "playground"],
    ]);
    expect(overBudget).toEqual([]);
    expect(unbudgeted).toEqual([]);
  });

  it("treats every script no page references as loaded on demand", () => {
    expect(lazyChunks(nextDir).map((chunk) => chunk.href)).toEqual([
      "/_next/static/chunks/lab-experiment.js",
    ]);
  });

  it("fails a page with no route class and a lazy chunk over the ceiling", () => {
    write("server/app/unplanned.html", script("/_next/static/chunks/framework.js"));
    write("static/chunks/huge.js", randomBytes(LAZY_CHUNK_BUDGET_BYTES * 2));

    const report = checkJsBudgets(nextDir);

    expect(report.unbudgeted.map((entry) => entry.route)).toEqual(["/unplanned"]);
    expect(report.lazyOverBudget.map((chunk) => chunk.href)).toEqual([
      "/_next/static/chunks/huge.js",
    ]);
  });

  it("gives specific routes their own budget before the patterns that also match them", () => {
    expect(budgetFor("/portfolio/ci-kit")?.id).toBe("ci-kit");
    expect(budgetFor("/portfolio/ledgerguard")?.id).toBe("case-study");
    expect(budgetFor("/portfolio/ledgerguard/presentation")?.id).toBe("presentation");
    expect(budgetFor("/writing/some-post")?.id).toBe("article");
    expect(budgetFor("/playground")?.id).toBe("playground");
    expect(budgetFor("/playground/a/b")).toBeUndefined();
    expect(new Set(JS_BUDGETS.map((budget) => budget.id)).size).toBe(JS_BUDGETS.length);
  });
});
