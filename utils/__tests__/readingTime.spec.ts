import { countWords, readingMinutes } from "utils/readingTime";

describe("countWords", () => {
  it("should count prose words, keeping contractions and hyphenated words whole", () => {
    expect(countWords("It's a well-known v1.7.0 release, isn't it?")).toBe(7);
  });

  it("should leave out fenced code, diagram specs, HTML tags and link targets", () => {
    const markdown = [
      "Read [the pull request](https://github.com/vercel/ai/pull/25862) first.",
      "",
      "```ts",
      "const ignored = words.in.code;",
      "```",
      "",
      "~~~diagram",
      "type: flow",
      "~~~",
      "",
      "O(n<sup>2</sup>) bytes.",
    ].join("\n");
    expect(countWords(markdown)).toBe(9);
  });
});

describe("readingMinutes", () => {
  it.each([
    [0, 1],
    [100, 1],
    [460, 2],
    [2300, 10],
  ])("should estimate %i words as %i minutes", (words, minutes) => {
    expect(readingMinutes(words)).toBe(minutes);
  });
});
