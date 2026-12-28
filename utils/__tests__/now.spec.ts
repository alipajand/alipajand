import { NOW_PULLS, type NowPull } from "data/now";
import { buildContributionViews, CONTRIBUTION_SNAPSHOT } from "utils/contributions";
import { buildNowSections } from "utils/now";

const VIEWS = buildContributionViews(CONTRIBUTION_SNAPSHOT);
const [EXAMPLE] = VIEWS.filter((view) => view.kind === "pr");
const pull = (number: number, patch: Partial<typeof EXAMPLE>) => ({
  ...EXAMPLE,
  repository: "vercel/ai",
  number,
  status: "open" as const,
  mergedAt: null,
  release: null,
  ...patch,
});
const merged = (number: number, mergedAt: string, tag?: string) =>
  pull(number, {
    status: "merged",
    mergedAt,
    release: tag ? { tag, publishedAt: mergedAt, url: "" } : null,
  });
const entry = (...numbers: number[]): NowPull => ({
  repository: "vercel/ai",
  project: "AI SDK",
  numbers,
  text: "a change.",
});
const items = (id: string, sections: ReturnType<typeof buildNowSections>) =>
  sections.find((section) => section.id === id)?.items ?? [];

describe("buildNowSections", () => {
  it("should move a pull request to the merged list when the snapshot says it merged", () => {
    const open = buildNowSections([pull(1, {})], [entry(1)]);
    expect(items("in-review", open)).toEqual(["AI SDK #1: a change."]);
    expect(items("merged", open)).toEqual([]);

    const after = buildNowSections([merged(1, "2026-12-26T03:07:23Z", "v2")], [entry(1)]);
    expect(items("in-review", after)).toEqual([]);
    expect(items("merged", after)).toEqual([
      "AI SDK #1, merged December 26, 2026 and released in v2: a change.",
    ]);
  });

  it("should drop a pull request closed without merging", () => {
    const sections = buildNowSections([pull(1, { status: "closed" })], [entry(1)]);
    expect(sections.flatMap((section) => section.items).join(" ")).not.toContain("AI SDK #1");
  });

  it("should list the newest merge first and date a group by its days", () => {
    const sections = buildNowSections(
      [
        merged(1, "2026-12-05T01:00:00Z"),
        merged(2, "2026-12-07T01:00:00Z"),
        merged(3, "2026-12-12T01:00:00Z"),
      ],
      [entry(1), entry(2, 3)]
    );
    expect(items("merged", sections)).toEqual([
      "AI SDK #2 and #3, merged December 7 – 12, 2026: a change.",
      "AI SDK #1, merged December 5, 2026: a change.",
    ]);
  });

  it("should refuse an unknown pull request and a group that has not all merged", () => {
    expect(() => buildNowSections([], [entry(1)])).toThrow(/not in the snapshot/);
    expect(() =>
      buildNowSections([pull(1, {}), merged(2, "2026-12-05T01:00:00Z")], [entry(1, 2)])
    ).toThrow(/not all merged/);
  });

  it("should list every named pull request once", () => {
    const keys = NOW_PULLS.flatMap(({ repository, numbers }) =>
      numbers.map((number) => `${repository}#${number}`)
    );
    expect(new Set(keys).size).toBe(keys.length);
  });
});
