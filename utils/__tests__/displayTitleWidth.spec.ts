import { longestWordEm } from "utils/displayTitleWidth";

describe("longestWordEm", () => {
  it("measures the widest word, not the whole title", () => {
    expect(longestWordEm("UX and detail decisions")).toBe(longestWordEm("decisions"));
  });

  it("covers the measured width of a long word with some room", () => {
    expect(longestWordEm("Accessibility")).toBeGreaterThan(9.907);
    expect(longestWordEm("Accessibility")).toBeLessThan(10.5);
  });

  it("counts narrow capitals as narrow", () => {
    expect(longestWordEm("Constraints")).toBeGreaterThan(longestWordEm("Accessibility") - 1);
    expect(longestWordEm("Illi")).toBeLessThan(longestWordEm("Mwmw"));
  });

  it("treats characters outside the table as wide", () => {
    expect(longestWordEm("É")).toBeGreaterThan(longestWordEm("E"));
  });

  it("returns zero for an empty title", () => {
    expect(longestWordEm("")).toBe(0);
  });
});
