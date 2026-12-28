import snapshotJson from "data/contributionsSnapshot.json";
import {
  contributionKey,
  isIsoTimestamp,
  isNameWithOwner,
  parseContributionSnapshot,
  SnapshotValidationError,
} from "utils/contributionSnapshot";

type Json = Record<string, unknown>;

const repository = (nameWithOwner: string, role: "upstream" | "maintained", extra: Json = {}) => ({
  nameWithOwner,
  url: `https://github.com/${nameWithOwner}`,
  role,
  visibility: "public",
  latestRelease: null,
  ...extra,
});

const mergedPr: Json = {
  repository: "vercel/next.js",
  number: 10,
  kind: "pr",
  title: "Fix something",
  url: "https://github.com/vercel/next.js/pull/10",
  status: "merged",
  draft: false,
  stateReason: null,
  createdAt: "2026-11-01T10:00:00Z",
  updatedAt: "2026-11-02T10:00:00Z",
  closedAt: "2026-11-02T09:00:00Z",
  mergedAt: "2026-11-02T09:00:00Z",
};

const openIssue: Json = {
  repository: "vercel/next.js",
  number: 11,
  kind: "issue",
  title: "Report something",
  url: "https://github.com/vercel/next.js/issues/11",
  status: "open",
  draft: false,
  stateReason: null,
  createdAt: "2026-11-03T10:00:00Z",
  updatedAt: "2026-11-03T10:00:00Z",
  closedAt: null,
  mergedAt: null,
};

const valid = (overrides: Json = {}): Json => ({
  schemaVersion: 1,
  login: "alipajand",
  fetchedAt: "2026-12-05T18:08:33.705Z",
  source: "GitHub REST API",
  repositories: [
    repository("vercel/next.js", "upstream"),
    repository("alipajand/ci-kit", "maintained", {
      latestRelease: {
        tag: "v1.7.0",
        publishedAt: "2026-12-05T15:56:46Z",
        url: "https://github.com/alipajand/ci-kit/releases/tag/v1.7.0",
      },
    }),
  ],
  contributions: [mergedPr, openIssue],
  ...overrides,
});

const withContribution = (patch: Json, base: Json = mergedPr) =>
  valid({ contributions: [{ ...base, ...patch }] });

const expectRejection = (value: unknown, message: RegExp) => {
  expect(() => parseContributionSnapshot(value)).toThrow(SnapshotValidationError);
  expect(() => parseContributionSnapshot(value)).toThrow(message);
};

describe("parseContributionSnapshot", () => {
  it("should accept the committed snapshot", () => {
    const snapshot = parseContributionSnapshot(snapshotJson);
    expect(snapshot.contributions.length).toBeGreaterThan(0);
    expect(snapshot.repositories.every((entry) => entry.visibility === "public")).toBe(true);
  });

  it("should return a clean copy without unknown keys", () => {
    const parsed = parseContributionSnapshot(
      valid({
        extra: "dropped",
        contributions: [{ ...mergedPr, body: "dropped", user: { login: "x" } }],
      })
    );
    expect(parsed).not.toHaveProperty("extra");
    expect(Object.keys(parsed.contributions[0])).not.toEqual(
      expect.arrayContaining(["body", "user"])
    );
    expect(parsed.contributions[0]).toMatchObject({ number: 10, status: "merged" });
  });

  it.each([
    ["a non-object", "nope", /expected an object/],
    ["null", null, /expected an object/],
    ["a wrong schema version", valid({ schemaVersion: 2 }), /schemaVersion/],
    ["a missing login", valid({ login: undefined }), /snapshot\.login/],
    ["a non-ISO fetchedAt", valid({ fetchedAt: "yesterday" }), /fetchedAt/],
    ["repositories that are not an array", valid({ repositories: {} }), /repositories/],
    ["contributions that are not an array", valid({ contributions: null }), /contributions/],
  ])("should reject %s", (_case, value, message) => {
    expectRejection(value, message);
  });

  it.each(["private", "internal", undefined])(
    "should refuse a repository whose visibility is %s",
    (visibility) => {
      expectRejection(
        valid({ repositories: [repository("vercel/next.js", "upstream", { visibility })] }),
        /only public repositories may be shown/
      );
    }
  );

  it("accepts newly discovered public repositories and enforces ownership by role", () => {
    const external = repository("someone/project", "upstream");
    expect(
      parseContributionSnapshot(valid({ repositories: [external], contributions: [] })).repositories
    ).toEqual([external]);
    expectRejection(
      valid({ repositories: [repository("AliPajand/project", "upstream")], contributions: [] }),
      /external repository/
    );
    expectRejection(valid({ login: "someone" }), /snapshot.login/);
    expectRejection(
      valid({ repositories: [external, repository("Someone/Project", "upstream")] }),
      /listed twice/
    );
    expectRejection(
      valid({ repositories: [repository("vercel/next.js", "maintained")], contributions: [] }),
      /not in the maintained allowlist/
    );
  });

  it("should refuse a malformed repository name or URL", () => {
    expectRejection(
      valid({ repositories: [repository("not a name", "upstream")] }),
      /expected owner\/name/
    );
    expectRejection(
      valid({
        repositories: [repository("vercel/next.js", "upstream", { url: "https://evil.test/x" })],
      }),
      /github\.com/
    );
  });

  it("should refuse a release on an upstream repository and a release with a wrong URL", () => {
    expectRejection(
      valid({
        repositories: [
          repository("vercel/next.js", "upstream", {
            latestRelease: { tag: "v1", publishedAt: "2026-01-01T00:00:00Z", url: "x" },
          }),
        ],
      }),
      /only maintained repositories record a release/
    );
    expectRejection(
      valid({
        repositories: [
          repository("vercel/next.js", "upstream"),
          repository("alipajand/ci-kit", "maintained", {
            latestRelease: {
              tag: "v1.7.0",
              publishedAt: "2026-12-05T15:56:46Z",
              url: "https://github.com/alipajand/ci-kit/releases/tag/v1.6.0",
            },
          }),
        ],
      }),
      /releases\/tag\/v1\.7\.0/
    );
  });

  it("should record a release only for a merged pull request, after its merge", () => {
    const release = {
      tag: "v16.1.0",
      publishedAt: "2026-11-03T09:00:00Z",
      url: "https://github.com/vercel/next.js/releases/tag/v16.1.0",
    };
    const [parsed] = parseContributionSnapshot(withContribution({ release })).contributions;
    expect(parsed.release).toEqual(release);
    expect(parseContributionSnapshot(valid()).contributions[0]).not.toHaveProperty("release");

    expectRejection(withContribution({ release }, openIssue), /only a merged pull request/);
    expectRejection(
      withContribution({ release }, { ...mergedPr, status: "closed", mergedAt: null }),
      /only a merged pull request/
    );
    expectRejection(
      withContribution({ release: { ...release, publishedAt: "2026-11-01T09:00:00Z" } }),
      /published after the merge/
    );
    expectRejection(
      withContribution({
        release: { ...release, url: "https://github.com/vercel/ai/releases/tag/v16.1.0" },
      }),
      /releases\/tag\/v16\.1\.0/
    );
  });

  it("should accept a release tag GitHub encodes in the address", () => {
    const release = {
      tag: "next@16.1.0",
      publishedAt: "2026-11-03T09:00:00Z",
      url: "https://github.com/vercel/next.js/releases/tag/next%4016.1.0",
    };
    expect(
      parseContributionSnapshot(withContribution({ release })).contributions[0].release
    ).toEqual(release);
  });

  it("should refuse a repository listed twice", () => {
    expectRejection(
      valid({
        repositories: [
          repository("vercel/next.js", "upstream"),
          repository("vercel/next.js", "upstream"),
        ],
      }),
      /listed twice/
    );
  });

  it("should refuse a contribution in a repository the snapshot does not list", () => {
    expectRejection(
      withContribution({
        repository: "someone/private-app",
        url: "https://github.com/someone/private-app/pull/10",
      }),
      /not a public upstream repository/
    );
    expectRejection(
      withContribution({
        repository: "alipajand/ci-kit",
        url: "https://github.com/alipajand/ci-kit/pull/10",
      }),
      /not a public upstream repository/
    );
  });

  it.each([
    ["a missing title", { title: undefined }, /title/],
    ["an empty title", { title: "" }, /title/],
    ["a non-integer number", { number: 1.5 }, /number/],
    ["a zero number", { number: 0 }, /number/],
    ["an unknown kind", { kind: "discussion" }, /kind/],
    ["an unknown status", { status: "approved" }, /status/],
    ["a missing createdAt", { createdAt: undefined }, /createdAt/],
    ["a non-boolean draft", { draft: "no" }, /draft/],
    ["a URL to another item", { url: "https://github.com/vercel/next.js/pull/11" }, /pull\/10/],
    [
      "an issue URL for a pull request",
      { url: "https://github.com/vercel/next.js/issues/10" },
      /url/,
    ],
  ])("should reject a contribution with %s", (_case, patch, message) => {
    expectRejection(withContribution(patch), message);
  });

  it.each([
    ["an open item with a close date", { status: "open", mergedAt: null }, /open item/],
    ["a merged item without a merge date", { mergedAt: null }, /merged pull request/],
    ["a closed item with a merge date", { status: "closed" }, /closed item/],
    ["a pull request with a state reason", { stateReason: "completed" }, /pull requests have none/],
    [
      "a date after fetchedAt",
      { closedAt: "2026-12-06T00:00:00Z", mergedAt: "2026-12-06T00:00:00Z" },
      /fetchedAt/,
    ],
    ["a merge before creation", { mergedAt: "2026-10-01T00:00:00Z" }, /fetchedAt/],
  ])("should reject %s", (_case, patch, message) => {
    expectRejection(withContribution(patch), message);
  });

  it("should never let an issue be merged or a draft", () => {
    expectRejection(withContribution({ draft: true }, openIssue), /issue cannot be a draft/);
    expectRejection(
      withContribution(
        {
          status: "merged",
          closedAt: "2026-11-04T00:00:00Z",
          mergedAt: "2026-11-04T00:00:00Z",
          updatedAt: "2026-11-04T00:00:00Z",
        },
        openIssue
      ),
      /issue cannot be a draft or merged/
    );
  });

  it("should accept a closed issue with a state reason, and compare dates as instants", () => {
    const parsed = parseContributionSnapshot(
      withContribution(
        {
          status: "closed",
          stateReason: "completed",
          closedAt: "2026-11-03T10:00:00.500Z",
          updatedAt: "2026-11-03T10:00:01Z",
        },
        openIssue
      )
    );
    expect(parsed.contributions[0]).toMatchObject({ status: "closed", stateReason: "completed" });
  });

  it("should refuse a contribution listed twice", () => {
    expectRejection(
      valid({ contributions: [mergedPr, mergedPr] }),
      /vercel\/next\.js#10 is listed twice/
    );
  });

  it("should name the path of the first problem", () => {
    try {
      parseContributionSnapshot(valid({ contributions: [mergedPr, { ...openIssue, kind: "x" }] }));
      throw new Error("expected a rejection");
    } catch (error) {
      expect(error).toBeInstanceOf(SnapshotValidationError);
      expect((error as SnapshotValidationError).path).toBe("contributions[1].kind");
    }
  });
});

describe("snapshot helpers", () => {
  it("should recognise UTC ISO timestamps only", () => {
    expect(isIsoTimestamp("2026-12-05T18:08:33Z")).toBe(true);
    expect(isIsoTimestamp("2026-12-05T18:08:33.705Z")).toBe(true);
    expect(isIsoTimestamp("2026-12-05")).toBe(false);
    expect(isIsoTimestamp(1)).toBe(false);
  });

  it("should recognise owner/name pairs", () => {
    expect(isNameWithOwner("vercel/next.js")).toBe(true);
    expect(isNameWithOwner("vercel")).toBe(false);
    expect(isNameWithOwner("a/b/c")).toBe(false);
  });

  it("should key a contribution by repository and number", () => {
    expect(contributionKey({ repository: "vercel/ai", number: 25862 })).toBe("vercel/ai#25862");
  });
});
