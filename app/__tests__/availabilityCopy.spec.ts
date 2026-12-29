/** @jest-environment node */

import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const FOLDERS = ["app", "components", "content", "data", "features", "utils"];

/** These describe career-ops, which is a job search tool. */
const ABOUT_A_JOB_SEARCH_TOOL = [/career-ops/, /contributionsSnapshot\.json$/];

const PUBLISHED = [
  "README.md",
  "public/manifest.json",
  ...FOLDERS.flatMap((folder) =>
    readdirSync(join(ROOT, folder), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(?:tsx?|mdx?|json)$/.test(entry.name))
      .map((entry) => relative(ROOT, join(entry.parentPath, entry.name)))
      .filter((file) => !file.includes("__tests__"))
  ),
].filter((file) => !ABOUT_A_JOB_SEARCH_TOOL.some((exempt) => exempt.test(file)));

/** The site invites conversation about the work. It does not advertise that I am looking for a job. */
const JOB_SEEKING = new RegExp(
  [
    String.raw`\b(?:open to|available for|looking for|seeking)\b[^.\n"]{0,40}\b(?:roles?|jobs?|positions?|opportunit(?:y|ies)|hire)\b`,
    String.raw`\bopen to (?:new )?work\b`,
    String.raw`\b(?:open to|available for|looking for) (?:full-time|part-time|contract work|freelance)\b`,
    String.raw`\bavailable (?:immediately|now|from)\b`,
    String.raw`\bhire me\b`,
    String.raw`\byou(?:['’]|&apos;)re hiring\b`,
    String.raw`\b(?:discuss|for) a role\b`,
    String.raw`\binterview walkthroughs?\b`,
    String.raw`\brole fit\b`,
    String.raw`ce que je recherche`,
    String.raw`à la recherche d[’'](?:un|une) (?:poste|emploi|mandat|opportunité)`,
    String.raw`\bdisponible (?:pour|dès|immédiatement)`,
  ].join("|"),
  "i"
);

describe("availability copy", () => {
  it.each([
    "Open to roles",
    "Open to new work",
    "Open to senior roles",
    "Open to a new role",
    "Open to full-time or contract",
    "Available for hire",
    "Available for senior roles",
    "Available immediately",
    "Looking for my next role",
    "Looking for new opportunities",
    "Seeking a senior role",
    "Hire me",
    "If you're hiring",
    "If you’re hiring",
    "Discuss a role",
    "For a role or referral, tell me about the team",
    "Interview walkthroughs",
    "Portfolio role fit",
    "Ce que je recherche",
    "À la recherche d’un poste",
    "Disponible pour un mandat",
  ])("should recognise “%s” as job-seeking", (phrase) => {
    expect(phrase).toMatch(JOB_SEEKING);
  });

  it.each([
    "Based in Montreal.",
    "Get in touch",
    "Book a call",
    "A reviewer is looking for the clause that sets the renewal date.",
    "The endpoint is open to contract changes in the API.",
    "The role each person has in a workspace",
  ])("should accept “%s”", (phrase) => {
    expect(phrase).not.toMatch(JOB_SEEKING);
  });

  it("should not appear anywhere the site publishes from", () => {
    const matches = PUBLISHED.flatMap((file) => {
      const found = JOB_SEEKING.exec(readFileSync(join(ROOT, file), "utf8"));
      return found ? [`${file}: ${found[0]}`] : [];
    });
    expect(matches).toEqual([]);
  });
});
