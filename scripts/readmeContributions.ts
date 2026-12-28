/**
 * Compare the pull request statuses README.md states with the snapshot. The README is written by
 * hand, so this reports what is out of date and never edits it.
 */
interface SnapshotPull {
  repository: string;
  number: number;
  kind: string;
  status: string;
  url: string;
  release?: { tag: string; url: string };
}

export interface ReadmeCheck {
  /** A claim GitHub does not support: a merge, a release or a pull request it does not list. */
  errors: string[];
  /** Something that has moved on since the README was edited, as any open pull request will. */
  notices: string[];
}

/** "Merged:" or "Open:", then everything up to the next label or the end of the line. */
const STATED = /\b(Merged|Open):(.*?)(?=\b(?:Merged|Open):|<\/sub>|$)/gm;
const PULL = /href="(https:\/\/github\.com\/[^"/]+\/[^"/]+\/pull\/\d+)"/g;
const RELEASE = /href="(https:\/\/github\.com\/([^"/]+\/[^"/]+)\/releases\/tag\/[^"]+)"/g;
const TOTAL =
  /href="https:\/\/github\.com\/([^"/]+\/[^"/]+)\/pulls\?[^"]*"[^>]*>(\d+) pull requests?</g;

export const checkReadme = (
  readme: string,
  contributions: readonly SnapshotPull[]
): ReadmeCheck => {
  const errors: string[] = [];
  const notices: string[] = [];
  const pulls = contributions.filter((entry) => entry.kind === "pr");
  const seen = new Set<string>();

  for (const [, label, text] of readme.matchAll(STATED)) {
    const stated = label.toLowerCase();
    for (const [, url] of text.matchAll(PULL)) {
      const pull = pulls.find((entry) => entry.url === url);
      if (!pull) errors.push(`${url} is not in the snapshot`);
      else if (pull.status !== stated) {
        // Failing on this would block the weekly refresh, which commits only the snapshot.
        (stated === "open" ? notices : errors).push(
          `${pull.repository}#${pull.number} is listed as ${stated}, but it is ${pull.status}`
        );
      }
      if (seen.has(url)) errors.push(`${url} is listed twice`);
      seen.add(url);
    }
    for (const [, repository, count] of text.matchAll(TOTAL)) {
      const actual = pulls.filter(
        (entry) => entry.repository === repository && entry.status === stated
      ).length;
      if (actual !== Number(count)) {
        notices.push(`${repository}: README says ${count} ${stated}, the snapshot has ${actual}`);
      }
    }
  }
  for (const [, url, repository] of readme.matchAll(RELEASE)) {
    const known = pulls.some(
      (entry) => entry.repository === repository && entry.release?.url === url
    );
    if (!known) errors.push(`${url} is not a release of a merged pull request in the snapshot`);
  }
  return { errors, notices };
};
