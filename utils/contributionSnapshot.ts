/**
 * The refresh script validates before writing and the site validates at build time. Use
 * relative imports because Node runs the script with type stripping.
 */
import { MAINTAINED_REPOSITORIES, OPEN_SOURCE_LOGIN } from "../data/contributionSources.ts";

export const SNAPSHOT_SCHEMA_VERSION = 1;

export const CONTRIBUTION_KINDS = ["issue", "pr"] as const;
export type ContributionKind = (typeof CONTRIBUTION_KINDS)[number];

export const CONTRIBUTION_STATUSES = ["open", "merged", "closed"] as const;
export type ContributionStatus = (typeof CONTRIBUTION_STATUSES)[number];

export const REPOSITORY_ROLES = ["upstream", "maintained"] as const;
export type RepositoryRole = (typeof REPOSITORY_ROLES)[number];

/** GitHub's reason an issue was closed or reopened; null for pull requests. */
export const ISSUE_STATE_REASONS = ["completed", "not_planned", "duplicate", "reopened"] as const;
export type IssueStateReason = (typeof ISSUE_STATE_REASONS)[number];

export interface SnapshotRelease {
  tag: string;
  publishedAt: string;
  url: string;
}

export interface SnapshotRepository {
  nameWithOwner: string;
  url: string;
  role: RepositoryRole;
  visibility: "public";
  latestRelease: SnapshotRelease | null;
}

export interface SnapshotContribution {
  repository: string;
  number: number;
  kind: ContributionKind;
  title: string;
  url: string;
  status: ContributionStatus;
  draft: boolean;
  stateReason: IssueStateReason | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  mergedAt: string | null;
  /** The first stable release whose notes name this merged pull request; absent without one. */
  release?: SnapshotRelease;
}

export interface ContributionSnapshot {
  schemaVersion: typeof SNAPSHOT_SCHEMA_VERSION;
  login: string;
  fetchedAt: string;
  source: string;
  repositories: readonly SnapshotRepository[];
  contributions: readonly SnapshotContribution[];
}

/** A snapshot that fails validation. `path` points at the offending value, e.g. `contributions[3].url`. */
export class SnapshotValidationError extends Error {
  path: string;

  constructor(path: string, message: string) {
    super(`${path}: ${message}`);
    this.name = "SnapshotValidationError";
    this.path = path;
  }
}

type JsonRecord = Record<string, unknown>;

const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const NAME_WITH_OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/;
const GITHUB = "https://github.com/";

const fail = (path: string, message: string): never => {
  throw new SnapshotValidationError(path, message);
};

export const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const isIsoTimestamp = (value: unknown): value is string =>
  typeof value === "string" && ISO_TIMESTAMP.test(value) && !Number.isNaN(Date.parse(value));

export const isNameWithOwner = (value: unknown): value is string =>
  typeof value === "string" && NAME_WITH_OWNER.test(value) && !/\/\.{1,2}$/.test(value);

export const isExternalRepository = (name: string): boolean =>
  isNameWithOwner(name) && name.split("/")[0].toLowerCase() !== OPEN_SOURCE_LOGIN.toLowerCase();

const isOneOf = <T extends string>(values: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (values as readonly string[]).includes(value);

const record = (value: unknown, path: string): JsonRecord =>
  isRecord(value) ? value : fail(path, "expected an object");

const text = (source: JsonRecord, key: string, path: string): string => {
  const value = source[key];
  return typeof value === "string" && value.trim() !== ""
    ? value
    : fail(`${path}.${key}`, "expected a non-empty string");
};

const timestamp = (source: JsonRecord, key: string, path: string): string => {
  const value = source[key];
  return isIsoTimestamp(value)
    ? value
    : fail(`${path}.${key}`, "expected an ISO 8601 UTC timestamp");
};

const optionalTimestamp = (source: JsonRecord, key: string, path: string): string | null =>
  source[key] === null ? null : timestamp(source, key, path);

const oneOf = <T extends string>(
  values: readonly T[],
  source: JsonRecord,
  key: string,
  path: string
): T => {
  const value = source[key];
  return isOneOf(values, value)
    ? value
    : fail(`${path}.${key}`, `expected one of ${values.join(", ")}`);
};

const githubUrl = (source: JsonRecord, key: string, path: string, expected?: string): string => {
  const value = text(source, key, path);
  if (!value.startsWith(GITHUB)) fail(`${path}.${key}`, "expected a https://github.com/ URL");
  if (expected !== undefined && value !== expected) fail(`${path}.${key}`, `expected ${expected}`);
  return value;
};

const parseRelease = (value: unknown, repository: string, path: string): SnapshotRelease | null => {
  if (value === null) return null;
  const release = record(value, path);
  const tag = text(release, "tag", path);
  // GitHub percent-encodes a tag such as next-intl@4.17.5 in the address.
  const page = `${GITHUB}${repository}/releases/tag/`;
  const encoded = `${page}${encodeURIComponent(tag)}`;
  return {
    tag,
    publishedAt: timestamp(release, "publishedAt", path),
    url: githubUrl(release, "url", path, release.url === encoded ? encoded : `${page}${tag}`),
  };
};

const parseRepository = (value: unknown, path: string): SnapshotRepository => {
  const repository = record(value, path);
  const nameWithOwner = text(repository, "nameWithOwner", path);
  if (!isNameWithOwner(nameWithOwner)) fail(`${path}.nameWithOwner`, "expected owner/name");
  if (repository.visibility !== "public") {
    fail(`${path}.visibility`, `refusing ${nameWithOwner}: only public repositories may be shown`);
  }
  const role = oneOf(REPOSITORY_ROLES, repository, "role", path);
  if (role === "upstream" && !isExternalRepository(nameWithOwner)) {
    fail(`${path}.nameWithOwner`, "expected an external repository");
  }
  if (role === "maintained" && !MAINTAINED_REPOSITORIES.some((name) => name === nameWithOwner)) {
    fail(`${path}.nameWithOwner`, `${nameWithOwner} is not in the ${role} allowlist`);
  }
  return {
    nameWithOwner,
    url: githubUrl(repository, "url", path, `${GITHUB}${nameWithOwner}`),
    role,
    visibility: "public",
    latestRelease:
      role === "maintained"
        ? parseRelease(repository.latestRelease, nameWithOwner, `${path}.latestRelease`)
        : repository.latestRelease === null
          ? null
          : fail(`${path}.latestRelease`, "only maintained repositories record a release"),
  };
};

const parseContribution = (
  value: unknown,
  path: string,
  upstream: ReadonlySet<string>,
  fetchedAt: string
): SnapshotContribution => {
  const item = record(value, path);
  const repository = text(item, "repository", path);
  if (!upstream.has(repository)) {
    fail(
      `${path}.repository`,
      `${repository} is not a public upstream repository in this snapshot`
    );
  }
  const number = item.number;
  if (typeof number !== "number" || !Number.isInteger(number) || number < 1) {
    fail(`${path}.number`, "expected a positive integer");
  }
  const kind = oneOf(CONTRIBUTION_KINDS, item, "kind", path);
  const status = oneOf(CONTRIBUTION_STATUSES, item, "status", path);
  const createdAt = timestamp(item, "createdAt", path);
  const updatedAt = timestamp(item, "updatedAt", path);
  const closedAt = optionalTimestamp(item, "closedAt", path);
  const mergedAt = optionalTimestamp(item, "mergedAt", path);
  if (typeof item.draft !== "boolean") fail(`${path}.draft`, "expected a boolean");
  const stateReason =
    item.stateReason === null ? null : oneOf(ISSUE_STATE_REASONS, item, "stateReason", path);

  if (kind === "issue" && (item.draft || mergedAt !== null || status === "merged")) {
    fail(path, "an issue cannot be a draft or merged");
  }
  if (kind === "pr" && stateReason !== null) fail(`${path}.stateReason`, "pull requests have none");
  if (status === "open" && (closedAt !== null || mergedAt !== null)) {
    fail(path, "an open item has no close or merge date");
  }
  if (status === "merged" && (mergedAt === null || closedAt === null)) {
    fail(path, "a merged pull request needs its merge and close dates");
  }
  if (status === "closed" && (closedAt === null || mergedAt !== null)) {
    fail(path, "a closed item needs a close date and no merge date");
  }
  const created = Date.parse(createdAt);
  const fetched = Date.parse(fetchedAt);
  const later = [mergedAt, closedAt, updatedAt].filter((date): date is string => date !== null);
  if (
    created > fetched ||
    later.some((date) => Date.parse(date) < created || Date.parse(date) > fetched)
  ) {
    fail(path, "dates must fall between creation and the snapshot's fetchedAt");
  }
  const release =
    item.release === undefined ? null : parseRelease(item.release, repository, `${path}.release`);
  if (release) {
    if (status !== "merged" || mergedAt === null) {
      fail(`${path}.release`, "only a merged pull request can be in a release");
    } else if (
      Date.parse(release.publishedAt) < Date.parse(mergedAt) ||
      Date.parse(release.publishedAt) > fetched
    ) {
      fail(`${path}.release`, "expected a release published after the merge");
    }
  }

  return {
    repository,
    number: number as number,
    kind,
    title: text(item, "title", path),
    url: githubUrl(
      item,
      "url",
      path,
      `${GITHUB}${repository}/${kind === "pr" ? "pull" : "issues"}/${number}`
    ),
    status,
    draft: item.draft as boolean,
    stateReason,
    createdAt,
    updatedAt,
    closedAt,
    mergedAt,
    ...(release ? { release } : {}),
  };
};

/**
 * Check an unknown value against the snapshot schema and return a clean copy (unknown keys are
 * dropped). Throws SnapshotValidationError on the first problem: a missing or malformed field,
 * an invalid or non-public repository, a contribution in a repository the snapshot
 * does not list, an impossible status/date combination, or a duplicate.
 */
export const parseContributionSnapshot = (value: unknown): ContributionSnapshot => {
  const snapshot = record(value, "snapshot");
  if (snapshot.schemaVersion !== SNAPSHOT_SCHEMA_VERSION) {
    fail("snapshot.schemaVersion", `expected ${SNAPSHOT_SCHEMA_VERSION}`);
  }
  const login = text(snapshot, "login", "snapshot");
  if (login !== OPEN_SOURCE_LOGIN) fail("snapshot.login", `expected ${OPEN_SOURCE_LOGIN}`);
  const fetchedAt = timestamp(snapshot, "fetchedAt", "snapshot");
  const source = text(snapshot, "source", "snapshot");

  if (!Array.isArray(snapshot.repositories)) fail("snapshot.repositories", "expected an array");
  const repositories = (snapshot.repositories as unknown[]).map((entry, index) =>
    parseRepository(entry, `repositories[${index}]`)
  );
  const names = new Set<string>();
  repositories.forEach((repository, index) => {
    const key = repository.nameWithOwner.toLowerCase();
    if (names.has(key)) {
      fail(`repositories[${index}]`, `${repository.nameWithOwner} is listed twice`);
    }
    names.add(key);
  });
  const upstream = new Set(
    repositories.filter((entry) => entry.role === "upstream").map((entry) => entry.nameWithOwner)
  );

  if (!Array.isArray(snapshot.contributions)) fail("snapshot.contributions", "expected an array");
  const contributions = (snapshot.contributions as unknown[]).map((entry, index) =>
    parseContribution(entry, `contributions[${index}]`, upstream, fetchedAt)
  );
  const keys = new Set<string>();
  contributions.forEach((contribution, index) => {
    const key = contributionKey(contribution);
    if (keys.has(key)) fail(`contributions[${index}]`, `${key} is listed twice`);
    keys.add(key);
  });

  return {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    login,
    fetchedAt,
    source,
    repositories,
    contributions,
  };
};

/** `owner/name#123`: one key per pull request or issue. */
export const contributionKey = ({
  repository,
  number,
}: Pick<SnapshotContribution, "repository" | "number">): string => `${repository}#${number}`;
