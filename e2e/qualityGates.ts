/**
 * Thresholds the browser suites enforce. Kept free of Playwright imports so the quality snapshot
 * collector can read them with plain Node and report exactly what the tests check.
 */

export const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export const AXE_DISABLED_RULES: string[] = [];

export interface KnownFinding {
  id: string;
  rule: string;
  within: string;
  reason: string;
  owner: string;
  seenIn: string[];
}

export const AXE_KNOWN_FINDINGS: KnownFinding[] = [];

/** Lab limits on a local production build, not field data. */
export const VITALS_LIMITS = {
  lcpMs: 2500,
  cls: 0.1,
  interactionMs: 200,
  longTaskMs: 250,
} as const;
