/** @jest-environment node */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { CONTRIBUTION_SNAPSHOT } from "utils/contributions";

import { checkReadme } from "../readmeContributions";

const pull = (number: number, status: string, tag?: string) => ({
  repository: "vercel/ai",
  number,
  kind: "pr",
  status,
  url: `https://github.com/vercel/ai/pull/${number}`,
  release: tag ? { tag, url: `https://github.com/vercel/ai/releases/tag/${tag}` } : undefined,
});
const link = (number: number) =>
  `<a href="https://github.com/vercel/ai/pull/${number}">#${number}</a>`;

describe("checkReadme", () => {
  it("should accept links under the status and release the snapshot gives them", () => {
    const readme = `<sub>Merged: ${link(1)} · Released in <a href="https://github.com/vercel/ai/releases/tag/v2">v2</a> · Open: ${link(2)}</sub>`;
    expect(checkReadme(readme, [pull(1, "merged", "v2"), pull(2, "open")])).toEqual({
      errors: [],
      notices: [],
    });
  });

  it("should refuse a closed pull request listed as merged, and notice a merged one listed as open", () => {
    const readme = `<sub>Merged: ${link(2)} · Open: ${link(1)}</sub>`;
    expect(checkReadme(readme, [pull(1, "merged"), pull(2, "closed")])).toEqual({
      errors: ["vercel/ai#2 is listed as merged, but it is closed"],
      notices: ["vercel/ai#1 is listed as open, but it is merged"],
    });
  });

  it("should report a release no merged pull request is recorded in, and a duplicate", () => {
    const readme = `<sub>Merged: ${link(1)}, ${link(1)} · Released in <a href="https://github.com/vercel/ai/releases/tag/v9">v9</a></sub>`;
    expect(checkReadme(readme, [pull(1, "merged", "v2")]).errors).toEqual([
      "https://github.com/vercel/ai/pull/1 is listed twice",
      "https://github.com/vercel/ai/releases/tag/v9 is not the release of a pull request listed with it",
    ]);
  });

  it("should match a release only to the pull requests in the same entry", () => {
    const release = (tag: string) =>
      `<a href="https://github.com/vercel/ai/releases/tag/${tag}">${tag}</a>`;
    const snapshot = [pull(1, "merged", "v2"), pull(2, "merged", "v3")];
    const both = `<sub>Merged: ${link(1)}, ${link(2)} · Released in ${release("v2")} and ${release("v3")}</sub>`;
    expect(checkReadme(both, snapshot).errors).toEqual([]);

    const swapped = `<sub>Merged: ${link(2)} · Released in ${release("v2")}</sub>\n<sub>Merged: ${link(1)}</sub>`;
    expect(checkReadme(swapped, snapshot).errors).toEqual([
      "https://github.com/vercel/ai/releases/tag/v2 is not the release of a pull request listed with it",
    ]);
  });

  it.each(["ai@4.1.0", "ai%404.1.0"])("should accept the release address with tag %s", (tag) => {
    const readme = `<sub>Merged: ${link(1)} · Released in <a href="https://github.com/vercel/ai/releases/tag/${tag}">4.1.0</a></sub>`;
    expect(checkReadme(readme, [pull(1, "merged", "ai@4.1.0")]).errors).toEqual([]);
  });

  it("should only notice a total that has moved on", () => {
    const readme = `<sub>Merged: <a href="https://github.com/vercel/ai/pulls?q=is%3Amerged">3 pull requests</a></sub>`;
    expect(checkReadme(readme, [pull(1, "merged")])).toEqual({
      errors: [],
      notices: ["vercel/ai: README says 3 merged, the snapshot has 1"],
    });
  });
});

describe("README.md", () => {
  const readme = readFileSync(join(process.cwd(), "README.md"), "utf8");

  it("should claim only merges and releases the snapshot records", () => {
    expect(checkReadme(readme, CONTRIBUTION_SNAPSHOT.contributions).errors).toEqual([]);
  });
});
