import {
  entryMatches,
  highlightSegments,
  type SearchEntry,
  scoreEntry,
  searchEntries,
  toSearchEntries,
} from "utils/searchRank";

const entry = (title: string, extra: Partial<SearchEntry> = {}): SearchEntry => ({
  group: "writing",
  title,
  href: `/writing/${title.toLowerCase().replace(/\W+/g, "-")}`,
  ...extra,
});

describe("entryMatches", () => {
  it("should need every word somewhere in the title, keywords or detail", () => {
    const post = entry("Design systems that stick", { keywords: "adoption", detail: "Governance" });
    expect(entryMatches(post, "design adoption")).toBe(true);
    expect(entryMatches(post, "GOVERNANCE stick")).toBe(true);
    expect(entryMatches(post, "design tokens")).toBe(false);
  });

  it("should ignore accents in either direction", () => {
    expect(entryMatches(entry("Résumé"), "resume")).toBe(true);
    expect(entryMatches(entry("Resume"), "résumé")).toBe(true);
  });
});

describe("scoreEntry", () => {
  it("should rank an exact title over a prefix, a word start and a match inside a word", () => {
    const exact = scoreEntry(entry("Design system"), "design system");
    const prefix = scoreEntry(entry("Design system lab"), "design system");
    const wordStart = scoreEntry(entry("Shared design system"), "design system");
    const inside = scoreEntry(entry("Redesign systems"), "design system");
    expect(exact).toBeGreaterThan(prefix);
    expect(prefix).toBeGreaterThan(wordStart);
    expect(wordStart).toBeGreaterThan(inside);
  });

  it("should weigh the title over keywords and keywords over the detail", () => {
    const title = scoreEntry(entry("Fastify API"), "fastify");
    const keywords = scoreEntry(entry("Backend", { keywords: "Fastify" }), "fastify");
    const detail = scoreEntry(entry("Backend", { detail: "Fastify" }), "fastify");
    expect(title).toBeGreaterThan(keywords);
    expect(keywords).toBeGreaterThan(detail);
  });

  it("should break ties toward pages", () => {
    expect(scoreEntry(entry("Writing", { group: "pages" }), "writing")).toBeGreaterThan(
      scoreEntry(entry("Writing", { group: "sections" }), "writing")
    );
  });
});

describe("searchEntries", () => {
  const entries: SearchEntry[] = [
    entry("Accessibility as product quality"),
    entry("Accessibility", { group: "sections", href: "/engineering/quality#accessibility" }),
    entry("Accessibility lab", { group: "playground", href: "/playground/design-system#a11y" }),
    entry("Accessible charts", { group: "playground", href: "/playground/visualization" }),
    entry("Performance", { group: "sections", href: "/engineering/quality#performance" }),
  ];

  it("should leave out entries that miss a word", () => {
    const results = searchEntries(entries, "accessib", 10).flatMap((group) => group.entries);
    expect(results.map((result) => result.title)).not.toContain("Performance");
    expect(results).toHaveLength(4);
  });

  it("should order groups by their best entry and entries by score", () => {
    const groups = searchEntries(entries, "accessibility", 10);
    expect(groups[0]).toEqual({ group: "sections", entries: [entries[1]] });
    expect(groups.map((group) => group.group)).toEqual(["sections", "writing", "playground"]);
    expect(groups[2].entries.map((result) => result.title)).toEqual(["Accessibility lab"]);
  });

  it("should cap every group", () => {
    const many = Array.from({ length: 9 }, (_, index) => entry(`Note ${index}`));
    expect(searchEntries(many, "note", 6)[0].entries).toHaveLength(6);
  });

  it("should keep the original order between equal scores", () => {
    const tied = [entry("Note b"), entry("Note a")];
    expect(searchEntries(tied, "note", 6)[0].entries).toEqual(tied);
  });
});

describe("highlightSegments", () => {
  it("should mark every occurrence of every word", () => {
    expect(highlightSegments("Design systems as design", "design sys")).toEqual([
      { text: "Design", match: true },
      { text: " ", match: false },
      { text: "sys", match: true },
      { text: "tems as ", match: false },
      { text: "design", match: true },
    ]);
  });

  it("should mark the original accented characters", () => {
    expect(highlightSegments("Le résumé", "resume")).toEqual([
      { text: "Le ", match: false },
      { text: "résumé", match: true },
    ]);
  });

  it("should leave text alone for an empty query", () => {
    expect(highlightSegments("Anything", " ")).toEqual([{ text: "Anything", match: false }]);
  });
});

describe("toSearchEntries", () => {
  it("should keep only well-formed same-site entries", () => {
    const good = { group: "pages", title: "Now", href: "/now", detail: "Current focus" };
    expect(
      toSearchEntries([
        good,
        { group: "pages", title: "Elsewhere", href: "https://example.com" },
        { group: "pages", title: "Protocol-relative", href: "//example.com" },
        { group: "recent", title: "Not a source group", href: "/now" },
        { group: "pages", title: 3, href: "/now" },
        { group: "pages", title: "Bad detail", href: "/now", detail: 1 },
        null,
      ])
    ).toEqual([good]);
  });

  it("should read anything that is not a list as an empty index", () => {
    expect(toSearchEntries({ entries: [] })).toEqual([]);
  });
});
