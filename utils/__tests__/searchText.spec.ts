import { matchesAllWords } from "utils/searchText";

describe("matchesAllWords", () => {
  it("should match every word anywhere, ignoring case and accents", () => {
    expect(matchesAllWords("Résumé summary for recruiters", "RESUME recruit")).toBe(true);
    expect(matchesAllWords("Résumé summary", "resume portfolio")).toBe(false);
  });

  it("should match everything for an empty or blank query", () => {
    expect(matchesAllWords("anything", "")).toBe(true);
    expect(matchesAllWords("anything", "   ")).toBe(true);
  });
});
