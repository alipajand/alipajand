/**
 * `pnpm data:quality`: measure the committed tree and write data/qualitySnapshot.json, the data
 * behind /engineering/quality.
 *
 * Runs Jest with coverage, a production build, the Playwright inventory and the lab vitals spec,
 * then reads the workflow files, the GitHub Actions runs for HEAD, the dependency audit and the
 * source tree. Refuses to run on a dirty tree, so every figure belongs to the recorded commit.
 * Takes a few minutes. Needs Node 22.18+ (type stripping); GITHUB_TOKEN or `gh auth token` is
 * optional and only raises GitHub's rate limit.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { rename, writeFile } from "node:fs/promises";
import { cpus, tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { loadAll } from "js-yaml";
import { format, resolveConfig } from "prettier";

import {
  AXE_DISABLED_RULES,
  AXE_KNOWN_FINDINGS,
  AXE_TAGS,
  VITALS_LIMITS,
} from "../e2e/qualityGates.ts";
import {
  parseQualitySnapshot,
  QUALITY_SCHEMA_VERSION,
  type HistoryEntry,
  type QualitySnapshot,
  type VitalsResult,
} from "../utils/qualitySnapshot.ts";
import { CSS_BUDGET_BYTES, isLabRoute } from "./cssBudget.ts";
import { budgetFor, JS_BUDGETS, LAZY_CHUNK_BUDGET_BYTES } from "./jsBudget.ts";
import {
  auditSeverities,
  countBaselines,
  hookCommands,
  inventoryPlaywright,
  isClientModule,
  measureRoutes,
  mergeHistory,
  parseWorkflowFile,
  summarizeCoverage,
  summarizeJest,
  summarizeRuns,
} from "./qualityCollect.ts";
import { lazyChunks, measureRouteAssets } from "./routeAssets.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SNAPSHOT = "data/qualitySnapshot.json";
const REPOSITORY = "alipajand/alipajand";
const VITALS_PORT = "3473";
const COVERAGE_SCOPE = [
  "{app,components,data,features,scripts,utils}/**/*.{ts,tsx}",
  "!**/__tests__/**",
  "!**/*.d.ts",
];

const at = (...parts: string[]) => join(ROOT, ...parts);
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const log = (message: string) => console.log(`  ${message}`);

const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();

const run = (label: string, command: string, args: string[], env: Record<string, string> = {}) => {
  log(label);
  const result = spawnSync(command, args, {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", ...env },
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  return result;
};

const installedVersion = (name: string): string =>
  (readJson(at("node_modules", name, "package.json")) as { version: string }).version;

const filesUnder = (dir: string, keep: (path: string) => boolean): string[] =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === "__tests__" ? [] : filesUnder(path, keep);
        return keep(path) ? [path] : [];
      })
    : [];

const assertCleanTree = () => {
  const changes = git("status", "--porcelain")
    .split("\n")
    .filter((line) => line && !line.endsWith(SNAPSHOT));
  if (changes.length > 0) {
    throw new Error(
      `the working tree has uncommitted changes, so the figures would not match a commit:\n${changes.join("\n")}`
    );
  }
};

const unitTests = (scratch: string) => {
  const report = join(scratch, "jest.json");
  const coverage = join(scratch, "coverage");
  run("Jest with coverage", "pnpm", [
    "exec",
    "jest",
    "--json",
    `--outputFile=${report}`,
    "--coverage",
    "--coverageReporters=json-summary",
    `--coverageDirectory=${coverage}`,
    ...COVERAGE_SCOPE.map((glob) => `--collectCoverageFrom=${glob}`),
    "--coverageThreshold={}",
    "--silent",
  ]);
  if (!existsSync(report)) throw new Error("Jest wrote no report");
  return {
    ...summarizeJest(readJson(report)),
    coverage: summarizeCoverage(readJson(join(coverage, "coverage-summary.json"))),
  };
};

const build = () => {
  const result = run("Production build", "pnpm", ["build"]);
  if (result.status !== 0) {
    const output = `${result.stdout}\n${result.stderr}`.trim().split("\n").slice(-40).join("\n");
    throw new Error(`pnpm build failed:\n${output}`);
  }
};

const endToEnd = () => {
  const result = run("Playwright inventory", "pnpm", [
    "exec",
    "playwright",
    "test",
    "--list",
    "--reporter=json",
  ]);
  if (result.status !== 0) throw new Error(`playwright --list failed:\n${result.stderr}`);
  const baselines = filesUnder(at("e2e", "__screenshots__"), (path) => path.endsWith(".png"));
  return {
    ...inventoryPlaywright(JSON.parse(result.stdout)),
    baselines: countBaselines(baselines),
    axe: {
      tags: [...AXE_TAGS],
      disabledRules: AXE_DISABLED_RULES.length,
      knownFindings: AXE_KNOWN_FINDINGS.length,
    },
  };
};

const labVitals = (scratch: string): QualitySnapshot["vitals"] => {
  const evidence = join(scratch, "evidence");
  const result = run(
    "Lab vitals (e2e/vitals.e2e.ts)",
    "pnpm",
    [
      "exec",
      "playwright",
      "test",
      "vitals.e2e.ts",
      "--grep",
      "web vitals for",
      // One page at a time, so parallel workers do not slow each other's paints.
      "--workers=1",
      "--reporter=dot",
    ],
    { RESPONSIVE_EVIDENCE: evidence, E2E_PORT: VITALS_PORT }
  );
  if (result.status !== 0) log("Some vitals checks failed; their measurements are kept.");
  const dir = join(evidence, "data");
  const records = existsSync(dir)
    ? readdirSync(dir).filter((name) => name.startsWith("vitals__") && name.endsWith(".json"))
    : [];
  if (records.length === 0) {
    log("No vitals were recorded; the snapshot marks them unavailable.");
    return null;
  }
  const results = records
    .map((name): VitalsResult => {
      const entry = readJson(join(dir, name)) as {
        route: string;
        viewport: { width: number };
        lcp: number;
        cls: number;
        longTasks: number[];
      };
      return {
        route: entry.route,
        viewport: entry.viewport.width,
        lcpMs: Math.round(entry.lcp),
        cls: entry.cls,
        longestTaskMs: Math.round(Math.max(0, ...entry.longTasks)),
      };
    })
    .sort((a, b) => a.route.localeCompare(b.route) || a.viewport - b.viewport);
  return {
    limits: {
      lcpMs: VITALS_LIMITS.lcpMs,
      cls: VITALS_LIMITS.cls,
      longTaskMs: VITALS_LIMITS.longTaskMs,
    },
    results,
  };
};

const githubToken = (): string | null => {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  try {
    return execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
};

const workflowRuns = async (sha: string): Promise<QualitySnapshot["verification"]["runs"]> => {
  log("GitHub Actions runs for this commit");
  const token = githubToken();
  const get = async (path: string): Promise<unknown> => {
    const response = await fetch(`https://api.github.com/repos/${REPOSITORY}${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`GitHub answered ${response.status} for ${path}`);
    return response.json();
  };
  try {
    const runs = (await get(`/actions/runs?head_sha=${sha}&per_page=100`)) as {
      workflow_runs?: { id: number }[];
    };
    const jobs = new Map<number, unknown>();
    for (const { id } of runs.workflow_runs ?? []) {
      jobs.set(id, await get(`/actions/runs/${id}/jobs?per_page=100`));
    }
    const finished = summarizeRuns(runs, jobs);
    if (finished.length < (runs.workflow_runs?.length ?? 0)) {
      log("Runs still in progress or started by hand are left out.");
    }
    return finished;
  } catch (error) {
    log(`Could not read GitHub Actions (${(error as Error).message}); runs marked unavailable.`);
    return null;
  }
};

const audit = (): QualitySnapshot["dependencies"]["audit"] => {
  const read = (args: string[]) => {
    const result = run(`pnpm audit ${args.join(" ")}`.trim(), "pnpm", ["audit", "--json", ...args]);
    return auditSeverities(JSON.parse(result.stdout));
  };
  try {
    return { production: read(["--prod"]), all: read([]) };
  } catch (error) {
    log(`pnpm audit failed (${(error as Error).message}); the audit is marked unavailable.`);
    return null;
  }
};

const dependencies = (): QualitySnapshot["dependencies"] => {
  const manifest = readJson(at("package.json")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  // pnpm 11+ writes the package manager's own install as a first YAML document.
  const [lockfile] = loadAll(readFileSync(at("pnpm-lock.yaml"), "utf8")).slice(-1) as {
    packages?: Record<string, unknown>;
  }[];
  return {
    runtime: Object.keys(manifest.dependencies ?? {}).length,
    development: Object.keys(manifest.devDependencies ?? {}).length,
    installed: Object.keys(lockfile.packages ?? {}).length,
    audit: audit(),
  };
};

const architecture = (): QualitySnapshot["architecture"] => {
  const routes = readJson(at(".next", "app-path-routes-manifest.json")) as Record<string, string>;
  const prerendered = readJson(at(".next", "prerender-manifest.json")) as {
    routes: Record<string, unknown>;
    dynamicRoutes: Record<string, unknown>;
  };
  const isPrerendered = (route: string) =>
    route in prerendered.routes || route in prerendered.dynamicRoutes;
  const source = ["app", "components", "features"].flatMap((dir) =>
    filesUnder(at(dir), (path) => /\.tsx?$/.test(path) && !/\.(spec|test)\.tsx?$/.test(path))
  );
  const shared = readdirSync(at("components", "hairline"), { withFileTypes: true }).filter(
    (entry) => entry.isDirectory() && !["__tests__", "styles"].includes(entry.name)
  );
  const tsconfig = readJson(at("tsconfig.json")) as { compilerOptions?: { strict?: boolean } };
  return {
    pageRoutes: Object.keys(routes).filter((file) => file.endsWith("/page")).length,
    handlers: Object.entries(routes)
      .filter(([file, route]) => file.endsWith("/route") && !isPrerendered(route))
      .map(([, route]) => route)
      .sort(),
    modules: source.length,
    clientModules: source.filter((path) => isClientModule(readFileSync(path, "utf8"))).length,
    sharedComponents: shared.length,
    strictTypeScript: tsconfig.compilerOptions?.strict === true,
  };
};

const verification = async (sha: string): Promise<QualitySnapshot["verification"]> => {
  const dir = at(".github", "workflows");
  const files = readdirSync(dir)
    .filter((name) => /\.ya?ml$/.test(name))
    .sort();
  const hook = (name: string) =>
    existsSync(at(".husky", name)) ? hookCommands(readFileSync(at(".husky", name), "utf8")) : [];
  return {
    workflows: files.map((name) => parseWorkflowFile(name, readFileSync(join(dir, name), "utf8"))),
    hooks: { preCommit: hook("pre-commit"), prePush: hook("pre-push") },
    runs: await workflowRuns(sha),
  };
};

const previousHistory = (): HistoryEntry[] => {
  if (!existsSync(at(SNAPSHOT))) return [];
  try {
    return parseQualitySnapshot(readJson(at(SNAPSHOT))).history;
  } catch (error) {
    log(`The committed snapshot is invalid (${(error as Error).message}); history starts over.`);
    return [];
  }
};

const write = async (snapshot: QualitySnapshot) => {
  const path = at(SNAPSHOT);
  const text = await format(JSON.stringify(snapshot), {
    ...(await resolveConfig(path)),
    parser: "json",
  });
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, text, "utf8");
  await rename(temporary, path);
};

const collect = async (): Promise<QualitySnapshot> => {
  assertCleanTree();
  const sha = git("rev-parse", "HEAD");
  const committedAt = new Date(git("show", "-s", "--format=%cI", "HEAD")).toISOString();
  const scratch = mkdtempSync(join(tmpdir(), "quality-"));
  console.log(`Collecting quality data for ${sha.slice(0, 7)}`);

  try {
    const unit = unitTests(scratch);
    build();
    const nextDir = at(".next");
    const assets = measureRouteAssets(nextDir);
    const chunks = lazyChunks(nextDir);
    const routes = measureRoutes(
      assets,
      readJson(join(nextDir, "prerender-manifest.json")),
      (route) => budgetFor(route)?.id ?? null,
      (route) => !isLabRoute(route)
    );
    const arch = architecture();
    const e2e = endToEnd();
    const vitals = labVitals(scratch);
    const checks = await verification(sha);
    const deps = dependencies();
    const collectedAt = new Date().toISOString();

    const draft: Omit<QualitySnapshot, "history"> = {
      schemaVersion: QUALITY_SCHEMA_VERSION,
      collectedAt,
      commit: { sha, committedAt },
      toolchain: {
        node: process.version,
        next: installedVersion("next"),
        react: installedVersion("react"),
        typescript: installedVersion("typescript"),
        jest: installedVersion("jest"),
        playwright: installedVersion("@playwright/test"),
      },
      machine: { platform: process.platform, arch: process.arch, cpus: cpus().length },
      unit,
      e2e,
      vitals,
      routes,
      budgets: {
        classes: JS_BUDGETS.map(({ id, label, maxGzipBytes }) => ({
          id,
          label,
          jsGzipBytes: maxGzipBytes,
        })),
        cssGzipBytes: CSS_BUDGET_BYTES,
        lazyChunkGzipBytes: LAZY_CHUNK_BUDGET_BYTES,
      },
      lazyChunks: {
        count: chunks.length,
        totalGzipBytes: chunks.reduce((sum, chunk) => sum + chunk.gzipBytes, 0),
        largestGzipBytes: chunks[0]?.gzipBytes ?? 0,
      },
      architecture: arch,
      verification: checks,
      dependencies: deps,
    };
    return parseQualitySnapshot({ ...draft, history: mergeHistory(previousHistory(), draft) });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
};

try {
  const snapshot = await collect();
  assertCleanTree();
  await write(snapshot);
  const { unit, e2e, routes, verification: checks } = snapshot;
  console.log(
    `Wrote ${relative(ROOT, at(SNAPSHOT)).split(sep).join("/")}: ${unit.passed}/${unit.tests} unit tests passed, ${e2e.tests} Playwright tests listed, ${routes.length} routes measured, ${snapshot.vitals?.results.length ?? "no"} vitals results, ${checks.runs?.length ?? "no"} finished CI runs.`
  );
} catch (error) {
  console.error(`quality snapshot: ${(error as Error).message}`);
  console.error(`${SNAPSHOT} was left unchanged.`);
  process.exitCode = 1;
}
