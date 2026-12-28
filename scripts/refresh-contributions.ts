/**
 * `pnpm data:open-source`: refresh data/contributionsSnapshot.json from GitHub.
 *
 * Uses GITHUB_TOKEN from the environment, else `gh auth token`. Needs Node 22.18+ (type
 * stripping). On failure it exits non-zero and leaves the committed snapshot untouched.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { refreshContributionSnapshot, resolveToken } from "./contributionsRefresh.ts";
import { checkReadme } from "./readmeContributions.ts";

const SNAPSHOT_PATH = fileURLToPath(new URL("../data/contributionsSnapshot.json", import.meta.url));
const README_PATH = fileURLToPath(new URL("../README.md", import.meta.url));

const ghToken = (): string | null => {
  try {
    return execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null;
  }
};

try {
  const token = resolveToken(process.env, ghToken);
  const result = await refreshContributionSnapshot(SNAPSHOT_PATH, {
    token,
    log: (message) => console.log(`  ${message}`),
  });
  const { snapshot } = result;
  const counts = snapshot.contributions.reduce<Record<string, number>>((all, item) => {
    all[item.status] = (all[item.status] ?? 0) + 1;
    return all;
  }, {});
  console.log(
    `Wrote ${snapshot.contributions.length} contributions (${Object.entries(counts)
      .map(([status, count]) => `${count} ${status}`)
      .join(
        ", "
      )}) and ${snapshot.repositories.length} repositories, fetched ${snapshot.fetchedAt}.`
  );
  console.log(
    result.changed ? "Content changed since the last snapshot." : "No change apart from the date."
  );
  const { errors, notices } = checkReadme(
    readFileSync(README_PATH, "utf8"),
    snapshot.contributions
  );
  for (const line of [...errors, ...notices]) console.log(`README.md needs an edit: ${line}`);
} catch (error) {
  console.error(`open-source snapshot: ${(error as Error).message}`);
  console.error(`${SNAPSHOT_PATH} was left unchanged.`);
  process.exitCode = 1;
}
