/**
 * Refreshes data/contributionsSnapshot.json from GitHub's REST API: the owner's pull requests and
 * issues in public external repositories, the release that shipped each merged pull request, and the
 * latest release of each maintained repository.
 * Run locally with `pnpm data:open-source`; the site never calls GitHub.
 *
 * Each discovered repository must independently pass a public visibility check before its
 * contributions are written. The site and refresh script use the same snapshot validator.
 * Any failure leaves the committed snapshot as it was.
 *
 * Relative imports only: Node runs this file directly with type stripping.
 */
import { randomBytes } from "node:crypto";
import { readFile, rename, rm, writeFile } from "node:fs/promises";

import { MAINTAINED_REPOSITORIES, OPEN_SOURCE_LOGIN } from "../data/contributionSources.ts";
import {
  type ContributionSnapshot,
  type ContributionStatus,
  ISSUE_STATE_REASONS,
  type IssueStateReason,
  isExternalRepository,
  isIsoTimestamp,
  isRecord,
  parseContributionSnapshot,
  type RepositoryRole,
  SNAPSHOT_SCHEMA_VERSION,
  type SnapshotContribution,
  type SnapshotRelease,
  type SnapshotRepository,
} from "../utils/contributionSnapshot.ts";

export const GITHUB_API = "https://api.github.com";
export const SNAPSHOT_SOURCE =
  "GitHub REST API: /search/issues (public external repositories), /repos, /releases, /releases/latest";

const API_VERSION = "2022-11-28";
const PER_PAGE = 100;
const MAX_PAGES = 10;

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

export interface RefreshOptions {
  token: string;
  fetch?: FetchLike;
  sleep?: (ms: number) => Promise<void>;
  now?: () => Date;
  log?: (message: string) => void;
  /** Attempts per request, counting the first. */
  maxAttempts?: number;
  /** The longest rate-limit wait the script will sit through before giving up. */
  maxWaitMs?: number;
  timeoutMs?: number;
}

export class GitHubRequestError extends Error {
  status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = "GitHubRequestError";
    this.status = status;
  }
}

/** A repository that is private, internal, renamed, or otherwise unexpected. */
export class RefusedRepositoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RefusedRepositoryError";
  }
}

interface Settings {
  token: string;
  fetch: FetchLike;
  sleep: (ms: number) => Promise<void>;
  now: () => Date;
  log: (message: string) => void;
  maxAttempts: number;
  maxWaitMs: number;
  timeoutMs: number;
}

const settingsFrom = (options: RefreshOptions): Settings => ({
  token: options.token,
  fetch: options.fetch ?? ((url, init) => fetch(url, init)),
  sleep: options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms))),
  now: options.now ?? (() => new Date()),
  log: options.log ?? (() => {}),
  maxAttempts: options.maxAttempts ?? 4,
  maxWaitMs: options.maxWaitMs ?? 5 * 60 * 1000,
  timeoutMs: options.timeoutMs ?? 15_000,
});

/** The `rel="next"` URL of a GitHub Link header, if there is one. */
export const nextPageUrl = (link: string | null): string | null => {
  if (!link) return null;
  for (const part of link.split(",")) {
    const match = /<([^>]+)>\s*;\s*rel="next"/.exec(part);
    if (match) return match[1];
  }
  return null;
};

/**
 * How long to wait before retrying a rate-limited response, or null when the response is not a
 * rate limit (a 403 for a missing permission must fail, not wait). Primary limits name a reset
 * time; secondary limits send Retry-After or nothing, in which case back off.
 */
export const rateLimitWaitMs = (response: Response, now: Date, attempt: number): number | null => {
  if (response.status !== 403 && response.status !== 429) return null;
  const retryAfter = Number(response.headers.get("retry-after"));
  if (response.headers.has("retry-after") && Number.isFinite(retryAfter) && retryAfter >= 0) {
    return retryAfter * 1000;
  }
  if (response.headers.get("x-ratelimit-remaining") === "0") {
    const reset = Number(response.headers.get("x-ratelimit-reset"));
    if (Number.isFinite(reset) && reset > 0) {
      return Math.max(0, reset * 1000 - now.getTime()) + 1000;
    }
  }
  return response.status === 429 ? backoffMs(attempt) : null;
};

const backoffMs = (attempt: number) => 1000 * 2 ** (attempt - 1);

interface Page {
  body: unknown;
  next: string | null;
}

/** One GET with retries for network errors, 5xx answers and rate limits. */
export const requestGitHub = async (
  url: string,
  options: RefreshOptions,
  { allowNotFound = false } = {}
): Promise<Page | null> => {
  const settings = settingsFrom(options);
  for (let attempt = 1; ; attempt += 1) {
    const last = attempt >= settings.maxAttempts;
    let response: Response;
    try {
      response = await settings.fetch(url, {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${settings.token}`,
          "User-Agent": "open-source-snapshot-refresh",
          "X-GitHub-Api-Version": API_VERSION,
        },
        signal: AbortSignal.timeout(settings.timeoutMs),
      });
    } catch (error) {
      if (last) {
        throw new GitHubRequestError(`${url} failed: ${(error as Error).message}`);
      }
      settings.log(`network error on ${url}; retrying (${attempt}/${settings.maxAttempts})`);
      await settings.sleep(backoffMs(attempt));
      continue;
    }

    if (response.ok) {
      return { body: await response.json(), next: nextPageUrl(response.headers.get("link")) };
    }
    if (response.status === 404 && allowNotFound) return null;

    const wait = rateLimitWaitMs(response, settings.now(), attempt);
    if (wait !== null) {
      if (wait > settings.maxWaitMs) {
        throw new GitHubRequestError(
          `rate limited on ${url} for ${Math.ceil(wait / 1000)} s, longer than the ${Math.ceil(
            settings.maxWaitMs / 1000
          )} s limit`,
          response.status
        );
      }
      if (last) throw new GitHubRequestError(`still rate limited on ${url}`, response.status);
      settings.log(`rate limited on ${url}; waiting ${Math.ceil(wait / 1000)} s`);
      await settings.sleep(wait);
      continue;
    }
    if (response.status >= 500 && !last) {
      settings.log(`GitHub answered ${response.status} on ${url}; retrying`);
      await settings.sleep(backoffMs(attempt));
      continue;
    }
    throw new GitHubRequestError(`GitHub answered ${response.status} on ${url}`, response.status);
  }
};

interface RepositoryResponse {
  full_name: string;
  html_url: string;
  private: boolean;
  visibility: string;
}

export const isRepositoryResponse = (value: unknown): value is RepositoryResponse =>
  isRecord(value) &&
  typeof value.full_name === "string" &&
  typeof value.html_url === "string" &&
  typeof value.private === "boolean" &&
  typeof value.visibility === "string";

interface ReleaseResponse {
  tag_name: string;
  html_url: string;
  published_at: string;
  draft: boolean;
  prerelease: boolean;
}

export const isReleaseResponse = (value: unknown): value is ReleaseResponse =>
  isRecord(value) &&
  typeof value.tag_name === "string" &&
  typeof value.html_url === "string" &&
  isIsoTimestamp(value.published_at) &&
  typeof value.draft === "boolean" &&
  typeof value.prerelease === "boolean";

interface SearchItem {
  number: number;
  title: string;
  html_url: string;
  repository_url: string;
  state: "open" | "closed";
  state_reason?: string | null;
  draft?: boolean;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
  user: { login: string };
  pull_request?: { merged_at: string | null };
}

export const isSearchItem = (value: unknown): value is SearchItem =>
  isRecord(value) &&
  typeof value.number === "number" &&
  typeof value.title === "string" &&
  typeof value.html_url === "string" &&
  typeof value.repository_url === "string" &&
  (value.state === "open" || value.state === "closed") &&
  isIsoTimestamp(value.created_at) &&
  isIsoTimestamp(value.updated_at) &&
  (value.closed_at === null || isIsoTimestamp(value.closed_at)) &&
  isRecord(value.user) &&
  typeof value.user.login === "string" &&
  (value.pull_request === undefined ||
    (isRecord(value.pull_request) &&
      (value.pull_request.merged_at === null || isIsoTimestamp(value.pull_request.merged_at))));

interface SearchPage {
  total_count: number;
  incomplete_results: boolean;
  items: unknown[];
}

const isSearchPage = (value: unknown): value is SearchPage =>
  isRecord(value) &&
  typeof value.total_count === "number" &&
  typeof value.incomplete_results === "boolean" &&
  Array.isArray(value.items);

const REPOSITORY_API_PREFIX = `${GITHUB_API}/repos/`;

const repositoryOf = (item: SearchItem): string => {
  const name = item.repository_url.slice(REPOSITORY_API_PREFIX.length);
  if (!item.repository_url.startsWith(REPOSITORY_API_PREFIX) || !isExternalRepository(name)) {
    throw new RefusedRepositoryError("expected a GitHub repository owned by someone else");
  }
  return name;
};

/** Map one search hit to the snapshot's shape. GitHub's status is taken as is. */
export const toSnapshotContribution = (item: SearchItem): SnapshotContribution => {
  const kind = item.pull_request ? "pr" : "issue";
  const mergedAt = item.pull_request?.merged_at ?? null;
  const status: ContributionStatus =
    mergedAt !== null ? "merged" : item.state === "open" ? "open" : "closed";
  const reason = item.state_reason ?? null;
  const stateReason: IssueStateReason | null =
    kind === "issue" && (ISSUE_STATE_REASONS as readonly string[]).includes(reason ?? "")
      ? (reason as IssueStateReason)
      : null;
  return {
    repository: repositoryOf(item),
    number: item.number,
    kind,
    title: item.title.trim(),
    url: item.html_url,
    status,
    draft: kind === "pr" && item.draft === true,
    stateReason,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
    closedAt: item.closed_at,
    mergedAt,
  };
};

const readRepository = async (
  nameWithOwner: string,
  role: RepositoryRole,
  options: RefreshOptions
): Promise<SnapshotRepository> => {
  const page = await requestGitHub(`${GITHUB_API}/repos/${nameWithOwner}`, options);
  const body = page?.body;
  if (!isRepositoryResponse(body)) {
    throw new GitHubRequestError(`unexpected repository response for ${nameWithOwner}`);
  }
  if (body.private || body.visibility !== "public") {
    throw new RefusedRepositoryError(
      `refusing ${nameWithOwner}: it is ${body.visibility}, and only public repositories may be shown`
    );
  }
  if (body.full_name.toLowerCase() !== nameWithOwner.toLowerCase()) {
    throw new RefusedRepositoryError(
      `refusing ${nameWithOwner}: GitHub now calls it ${body.full_name}`
    );
  }

  let latestRelease: SnapshotRelease | null = null;
  if (role === "maintained") {
    const release = await requestGitHub(
      `${GITHUB_API}/repos/${nameWithOwner}/releases/latest`,
      options,
      { allowNotFound: true }
    );
    if (release !== null) {
      if (!isReleaseResponse(release.body) || release.body.draft || release.body.prerelease) {
        throw new GitHubRequestError(`unexpected latest release for ${nameWithOwner}`);
      }
      latestRelease = {
        tag: release.body.tag_name,
        publishedAt: release.body.published_at,
        url: release.body.html_url,
      };
    }
  }

  return {
    nameWithOwner,
    url: `https://github.com/${nameWithOwner}`,
    role,
    visibility: "public",
    latestRelease,
  };
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Put the address of each GitHub link after its label and drop the label's `#123`, which belongs to
 * the repository it links to. Handles `[#12](url)`, `[#12][ref]` and `[#12]` with a `[#12]: url`
 * line. No pattern can run past the next bracket, so long notes stay linear to read.
 */
const expandLinks = (notes: string): string => {
  const addresses = new Map<string, string>();
  const expand = (label: string, url: string) => `${label.replace(/#\d+/g, "")} ${url}`;
  return notes
    .replace(
      /^ {0,3}\[([^[\]]+)\]:[ \t]*<?(https:\/\/github\.com\/[^\s>]+).*$/gm,
      (_line, label: string, url: string) => {
        addresses.set(label.toLowerCase(), url);
        return "";
      }
    )
    .replace(
      /\[([^[\]]*)\]+\((https:\/\/github\.com\/[^()\s]+)(?:\s[^()]*)?\)/g,
      (_link, label: string, url: string) => expand(label, url)
    )
    .replace(
      /\[([^[\]]+)\](?:\[([^[\]]*)\])?/g,
      (link: string, label: string, reference: string | undefined) => {
        const url = addresses.get((reference || label).toLowerCase());
        return url ? expand(label, url) : link;
      }
    );
};

/** An entry that opens with "revert", after any bullet or scope: `- Vite: Revert "Fix a thing"`. */
const REVERT_ENTRY = /(?:^[\s>*+\-\d.)]*|[:!]\s*|\s[-–]\s)[*_[`]*revert(?:s|ed|ing)?\b/i;
/** A revert named mid-sentence: "this reverts #12", "(reverted in #20)". */
const REVERT_REFERENCE =
  /\brevert(?:s|ed|ing)?\s+(?:["“'`#[(]|https:|[\w.-]+\/[\w.-]+#|(?:commit|pull|pr)\b)|\breverted\s+(?:in|by)\b/i;

/**
 * Whether release notes name a pull request of the same repository, as `#123` or by its address.
 * A reference to another repository (`other/repo#123`) and a line that reverts it do not count.
 */
export const notesNamePull = (notes: string, repository: string, number: number): boolean => {
  const name = escapeRegExp(repository);
  const reference = new RegExp(
    `(?:github\\.com/${name}/(?:pull|issues)/|(?<![\\w/.-])#|(?<![\\w/.-])${name}#)${number}(?!\\d)`,
    "i"
  );
  return expandLinks(notes)
    .split(/\r?\n/)
    .some(
      (line) => reference.test(line) && !REVERT_ENTRY.test(line) && !REVERT_REFERENCE.test(line)
    );
};

interface ListedRelease extends ReleaseResponse {
  body: string | null;
}

const isListedRelease = (value: unknown): value is ListedRelease =>
  isRecord(value) &&
  isReleaseResponse(value) &&
  "body" in value &&
  (value.body === null || typeof value.body === "string");

/**
 * The stable releases a repository published since a merge, oldest first. GitHub lists the newest
 * first, so reading stops at a page that holds nothing recent enough. A project that publishes
 * more than MAX_PAGES since then returns nothing: the oldest match could be on a page left unread.
 */
const readReleasesSince = async (
  repository: string,
  since: string,
  options: RefreshOptions
): Promise<ListedRelease[]> => {
  const recent: ListedRelease[] = [];
  let url: string | null =
    `${GITHUB_API}/repos/${repository}/releases?${new URLSearchParams({ per_page: String(PER_PAGE) })}`;
  for (let count = 1; url !== null; count += 1) {
    if (count > MAX_PAGES) {
      settingsFrom(options).log(`${repository} has too many releases to search; none recorded`);
      return [];
    }
    const page: Page | null = await requestGitHub(url, options);
    if (!Array.isArray(page?.body)) {
      throw new GitHubRequestError(`unexpected releases response for ${repository}`);
    }
    // A draft has no publication date, and only a maintainer's token would list one.
    const published = page.body.filter((entry) => !(isRecord(entry) && entry.draft === true));
    const listed = published.filter(isListedRelease);
    if (listed.length !== published.length) {
      throw new GitHubRequestError(`unexpected release in ${repository}`);
    }
    const fresh = listed.filter((release) => Date.parse(release.published_at) >= Date.parse(since));
    recent.push(...fresh.filter((release) => !release.prerelease));
    url = fresh.length > 0 ? page.next : null;
    if (url && !url.startsWith(`${GITHUB_API}/`)) {
      throw new GitHubRequestError("unexpected release pagination URL");
    }
  }
  return recent.sort((a, b) => Date.parse(a.published_at) - Date.parse(b.published_at));
};

/**
 * Record the release that shipped each merged pull request, from the project's own release notes.
 * A pull request no release names stays merged without one: a merge date is not evidence. A
 * release already recorded does not change, so it is kept and not looked up again.
 */
const withReleases = async (
  merged: readonly SnapshotContribution[],
  previous: ContributionSnapshot | null,
  options: RefreshOptions
): Promise<SnapshotContribution[]> => {
  const known = new Map(
    previous?.contributions.map((entry) => [`${entry.url} ${entry.mergedAt}`, entry.release])
  );
  const contributions = merged.map((contribution) => {
    const release = known.get(`${contribution.url} ${contribution.mergedAt}`);
    return release ? { ...contribution, release } : contribution;
  });
  const firstMerge = new Map<string, string>();
  for (const { repository, mergedAt, release } of contributions) {
    if (mergedAt === null || release) continue;
    const first = firstMerge.get(repository);
    if (first === undefined || mergedAt < first) firstMerge.set(repository, mergedAt);
  }
  const releases = new Map<string, ListedRelease[]>();
  for (const [repository, since] of firstMerge) {
    releases.set(repository, await readReleasesSince(repository, since, options));
  }
  return contributions.map((contribution) => {
    const { repository, number, mergedAt } = contribution;
    if (mergedAt === null || contribution.release) return contribution;
    const release = releases
      .get(repository)
      ?.find(
        (entry) =>
          Date.parse(entry.published_at) >= Date.parse(mergedAt) &&
          notesNamePull(entry.body ?? "", repository, number)
      );
    if (!release) return contribution;
    return {
      ...contribution,
      release: {
        tag: release.tag_name,
        publishedAt: release.published_at,
        url: release.html_url,
      },
    };
  });
};

const searchUrl = (query: string) =>
  `${GITHUB_API}/search/issues?${new URLSearchParams({
    q: query,
    per_page: String(PER_PAGE),
    sort: "created",
    order: "asc",
  })}`;

const searchTime = (seconds: number) =>
  new Date(seconds * 1000).toISOString().replace(".000Z", "Z");

// GitHub search exposes at most 1,000 hits. Split oversized searches into disjoint creation
// windows at second precision, and verify the total before replacing the previous snapshot.
export const searchAll = async (
  base: string,
  options: RefreshOptions,
  range?: { start: number; end: number }
): Promise<SearchItem[]> => {
  const query = range
    ? `${base} created:${searchTime(range.start)}..${searchTime(range.end)}`
    : base;
  const items: SearchItem[] = [];
  let expected = 0;
  let url: string | null = searchUrl(query);
  for (let page = 1; url !== null; page += 1) {
    if (page > MAX_PAGES) throw new GitHubRequestError(`more than ${MAX_PAGES} pages for ${query}`);
    const result: Page | null = await requestGitHub(url, options);
    const body = result?.body;
    if (!isSearchPage(body))
      throw new GitHubRequestError(`unexpected search response for ${query}`);
    if (body.incomplete_results) {
      throw new GitHubRequestError(`GitHub returned incomplete results for ${query}`);
    }
    if (page === 1) expected = body.total_count;
    if (expected > PER_PAGE * MAX_PAGES) {
      const start = range?.start ?? 0;
      const end = range?.end ?? Math.floor(settingsFrom(options).now().getTime() / 1000);
      if (start >= end) throw new GitHubRequestError(`too many results for ${query}`);
      const middle = Math.floor((start + end) / 2);
      items.push(...(await searchAll(base, options, { start, end: middle })));
      items.push(...(await searchAll(base, options, { start: middle + 1, end })));
      break;
    }
    body.items.forEach((item, index) => {
      if (!isSearchItem(item)) {
        throw new GitHubRequestError(`unexpected search item ${index} on page ${page}`);
      }
      items.push(item);
    });
    url = result?.next ?? null;
    if (url && !url.startsWith(`${GITHUB_API}/search/issues?`)) {
      throw new GitHubRequestError("unexpected search pagination URL");
    }
  }
  if (items.length !== expected) {
    throw new GitHubRequestError(
      `expected ${expected} results for ${query}, received ${items.length}`
    );
  }
  return items;
};

export interface RefreshResult {
  snapshot: ContributionSnapshot;
}

export const fetchContributionSnapshot = async (
  options: RefreshOptions,
  previous: ContributionSnapshot | null = null
): Promise<RefreshResult> => {
  const hits = await searchAll(
    `author:${OPEN_SOURCE_LOGIN} is:public -user:${OPEN_SOURCE_LOGIN}`,
    options
  );
  const upstream = new Map<string, SnapshotRepository>();
  const contributions: SnapshotContribution[] = [];
  for (const item of hits) {
    if (item.user.login.toLowerCase() !== OPEN_SOURCE_LOGIN.toLowerCase()) {
      throw new GitHubRequestError(`search hit was not opened by ${OPEN_SOURCE_LOGIN}`);
    }
    const contribution = toSnapshotContribution(item);
    const key = contribution.repository.toLowerCase();
    let repository = upstream.get(key);
    if (!repository) {
      repository = await readRepository(contribution.repository, "upstream", options);
      upstream.set(key, repository);
    }
    contributions.push({ ...contribution, repository: repository.nameWithOwner });
  }

  const repositories = [...upstream.values()].sort((a, b) =>
    a.nameWithOwner.localeCompare(b.nameWithOwner)
  );
  for (const name of MAINTAINED_REPOSITORIES) {
    repositories.push(await readRepository(name, "maintained", options));
  }
  contributions.sort(
    (a, b) =>
      a.createdAt.localeCompare(b.createdAt) ||
      a.repository.localeCompare(b.repository) ||
      a.number - b.number
  );

  // Before fetchedAt is read, so a release published meanwhile is not later than the snapshot.
  const released = await withReleases(contributions, previous, options);
  const snapshot = parseContributionSnapshot({
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    login: OPEN_SOURCE_LOGIN,
    fetchedAt: settingsFrom(options).now().toISOString(),
    source: SNAPSHOT_SOURCE,
    repositories,
    contributions: released,
  });
  return { snapshot };
};

export const serializeSnapshot = (snapshot: ContributionSnapshot): string =>
  `${JSON.stringify(snapshot, null, 2)}\n`;

/**
 * Write through a temporary file and a rename, so a reader never sees half a snapshot and a
 * failed write leaves the old one in place.
 */
export const writeSnapshotFile = async (path: string, snapshot: ContributionSnapshot) => {
  const temporary = `${path}.${randomBytes(6).toString("hex")}.tmp`;
  try {
    await writeFile(temporary, serializeSnapshot(snapshot), "utf8");
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
};

/**
 * Fetch, validate and write. Nothing touches `path` until the new snapshot has passed
 * validation; on any error the previous file stays exactly as it was.
 */
export const refreshContributionSnapshot = async (
  path: string,
  options: RefreshOptions
): Promise<RefreshResult & { changed: boolean }> => {
  const previous = await readFile(path, "utf8").catch(() => null);
  const result = await fetchContributionSnapshot(options, readSnapshot(previous));
  await writeSnapshotFile(path, result.snapshot);
  return { ...result, changed: withoutFetchedAt(previous) !== withoutFetchedAt(result.snapshot) };
};

/** The committed snapshot, or null when it is missing or no longer valid. */
const readSnapshot = (text: string | null): ContributionSnapshot | null => {
  try {
    return text === null ? null : parseContributionSnapshot(JSON.parse(text));
  } catch {
    return null;
  }
};

/** The snapshot's content apart from its date, to tell a real change from a re-fetch. */
const withoutFetchedAt = (snapshot: ContributionSnapshot | string | null): string | null => {
  if (snapshot === null) return null;
  try {
    const value: unknown = typeof snapshot === "string" ? JSON.parse(snapshot) : snapshot;
    return isRecord(value) ? JSON.stringify({ ...value, fetchedAt: null }) : null;
  } catch {
    return null;
  }
};

/**
 * The token for the run: GITHUB_TOKEN from the environment, else the GitHub CLI's. It is only
 * ever sent to api.github.com and never written or printed.
 */
export const resolveToken = (
  env: Record<string, string | undefined>,
  ghToken: () => string | null
): string => {
  const token = env.GITHUB_TOKEN?.trim() || ghToken()?.trim();
  if (!token) {
    throw new Error("no GitHub token: set GITHUB_TOKEN or sign in with `gh auth login`");
  }
  return token;
};
