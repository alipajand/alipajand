import { SEARCH_RECENT_LIMIT } from "data/search";
import {
  readRecentSearches,
  rememberRecentSearch,
  SEARCH_RECENT_STORAGE_KEY,
} from "utils/searchRecent";

beforeEach(() => window.localStorage.clear());

describe("recent searches", () => {
  it("should keep the newest destination first without duplicates", () => {
    rememberRecentSearch("/writing");
    rememberRecentSearch("/resume");
    rememberRecentSearch("/writing");
    expect(readRecentSearches()).toEqual(["/writing", "/resume"]);
  });

  it("should keep only the most recent few", () => {
    for (let index = 0; index < SEARCH_RECENT_LIMIT + 3; index += 1) {
      rememberRecentSearch(`/page-${index}`);
    }
    expect(readRecentSearches()).toHaveLength(SEARCH_RECENT_LIMIT);
    expect(readRecentSearches()[0]).toBe(`/page-${SEARCH_RECENT_LIMIT + 2}`);
  });

  it("should read corrupt or foreign values as nothing", () => {
    window.localStorage.setItem(SEARCH_RECENT_STORAGE_KEY, "{not json");
    expect(readRecentSearches()).toEqual([]);
    window.localStorage.setItem(
      SEARCH_RECENT_STORAGE_KEY,
      JSON.stringify(["/now", "https://example.com", 4])
    );
    expect(readRecentSearches()).toEqual(["/now"]);
  });

  it("should keep working when storage refuses writes", () => {
    const setItem = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    expect(() => rememberRecentSearch("/now")).not.toThrow();
    setItem.mockRestore();
  });
});
