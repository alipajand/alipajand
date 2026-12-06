import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  BREAKPOINT_TOKENS,
  ELEVATION_TOKENS,
  FOCUS_TOKENS,
  LAYOUT_TOKENS,
  LEADING_TOKENS,
  SHAPE_TOKENS,
  SPACE_TOKENS,
  type TokenEntry,
  TYPE_TOKENS,
} from "utils/theme/scales";

const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

/** The first declaration of a custom property in the stylesheet. */
const declared = (name: string): string | undefined =>
  css.match(new RegExp(`\\s${name}:\\s*([^;]+);`))?.[1].trim();

const ALL: readonly (readonly [string, readonly TokenEntry[]])[] = [
  ["spacing", SPACE_TOKENS],
  ["type", TYPE_TOKENS],
  ["leading", LEADING_TOKENS],
  ["shape", SHAPE_TOKENS],
  ["focus", FOCUS_TOKENS],
  ["layout", LAYOUT_TOKENS],
  ["elevation", ELEVATION_TOKENS],
  ["breakpoints", BREAKPOINT_TOKENS],
];

describe("token scales mirror", () => {
  it.each(ALL)("should match globals.css for %s", (_, tokens) => {
    for (const token of tokens) expect(declared(token.name)).toBe(token.value);
  });

  it("should list every spacing step and breakpoint the stylesheet declares", () => {
    const names = (prefix: string) =>
      [...css.matchAll(new RegExp(`\\s(${prefix}[a-z0-9-]+):`, "g"))].map((match) => match[1]);
    expect(new Set(names("--space-"))).toEqual(new Set(SPACE_TOKENS.map((token) => token.name)));
    expect(new Set(names("--breakpoint-"))).toEqual(
      new Set(BREAKPOINT_TOKENS.map((token) => token.name))
    );
  });
});
