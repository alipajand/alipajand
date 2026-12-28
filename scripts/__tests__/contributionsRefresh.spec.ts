/** @jest-environment node */

import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { MAINTAINED_REPOSITORIES, OPEN_SOURCE_LOGIN } from "data/contributionSources";
import { parseContributionSnapshot } from "utils/contributionSnapshot";

import {
  type FetchLike,
  GitHubRequestError,
  nextPageUrl,
  notesNamePull,
  RefusedRepositoryError,
  rateLimitWaitMs,
  refreshContributionSnapshot,
  resolveToken,
  serializeSnapshot,
  searchAll,
} from "../contributionsRefresh";

const API = "https://api.github.com";
const NOW = new Date("2026-12-05T18:00:00Z");

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

const repositoryBody = (name: string, visibility = "public") => ({
  full_name: name,
  html_url: `https://github.com/${name}`,
  private: visibility !== "public",
  visibility,
});

const searchItem = (repository: string, number: number, extra: Record<string, unknown> = {}) => ({
  number,
  title: `Change ${number}`,
  html_url: `https://github.com/${repository}/pull/${number}`,
  repository_url: `${API}/repos/${repository}`,
  state: "closed",
  state_reason: null,
  draft: false,
  created_at: "2026-11-20T10:00:00Z",
  updated_at: "2026-11-21T10:00:00Z",
  closed_at: "2026-11-21T09:00:00Z",
  user: { login: OPEN_SOURCE_LOGIN },
  pull_request: { merged_at: "2026-11-21T09:00:00Z" },
  ...extra,
});

const PAGE_TWO = `${API}/search/issues?page=2`;

const issueItem = searchItem("career-ops-hq/career-ops", 3, {
  html_url: "https://github.com/career-ops-hq/career-ops/issues/3",
  state: "open",
  state_reason: null,
  created_at: "2026-11-22T10:00:00Z",
  updated_at: "2026-11-22T11:00:00Z",
  closed_at: null,
  pull_request: undefined,
});
delete (issueItem as Record<string, unknown>).pull_request;

type Handler = (url: string) => Response | Promise<Response>;

/** A fake GitHub: answers repository lookups and a two-page search. */
const fakeGitHub = (overrides: Record<string, Handler> = {}) => {
  const calls: string[] = [];
  const fetch: FetchLike = async (url) => {
    calls.push(url);
    for (const [prefix, handler] of Object.entries(overrides)) {
      // An override for a repository answers its lookup, not its release list.
      if (url.includes("/releases?") && !prefix.includes("/releases?")) continue;
      if (url.startsWith(prefix)) return handler(url);
    }
    if (url.endsWith("/releases/latest")) {
      const name = url.slice(`${API}/repos/`.length, -"/releases/latest".length);
      if (name === "alipajand/agent-readiness-kit") return json({ message: "Not Found" }, 404);
      return json({
        tag_name: "v1.0.0",
        html_url: `https://github.com/${name}/releases/tag/v1.0.0`,
        published_at: "2026-09-24T17:32:53Z",
        draft: false,
        prerelease: false,
      });
    }
    if (url.includes("/releases?")) return json([]);
    if (url.startsWith(`${API}/repos/`)) {
      return json(repositoryBody(url.slice(`${API}/repos/`.length)));
    }
    if (url === PAGE_TWO) {
      return json({ total_count: 3, incomplete_results: false, items: [issueItem] });
    }
    if (url.startsWith(`${API}/search/issues`)) {
      return json(
        {
          total_count: 3,
          incomplete_results: false,
          items: [searchItem("vercel/ai", 1), searchItem("vercel/next.js", 2)],
        },
        200,
        { link: `<${PAGE_TWO}>; rel="next", <${PAGE_TWO}>; rel="last"` }
      );
    }
    throw new Error(`unexpected request ${url}`);
  };
  return { fetch, calls };
};

const fakeSplitSearch = (hits: ReturnType<typeof searchItem>[]) => {
  const windows: { start: number; end: number }[] = [];
  const fetch: FetchLike = async (url) => {
    const next = new URL(url);
    const params = next.searchParams;
    const query = params.get("q") ?? "";
    const page = Number(params.get("page") ?? 1);
    const perPage = Number(params.get("per_page") ?? 30);
    const range = query.split(" ").find((term) => term.startsWith("created:"));
    let group = hits;
    if (range) {
      const [start, end] = range.slice("created:".length).split("..").map(Date.parse);
      if (page === 1) windows.push({ start, end });
      group = hits.filter(({ created_at }) => {
        const created = Date.parse(created_at);
        return start <= created && created <= end;
      });
    }
    next.searchParams.set("page", String(page + 1));
    return json(
      {
        total_count: group.length,
        incomplete_results: false,
        items: group.slice((page - 1) * perPage, page * perPage),
      },
      200,
      page * perPage < Math.min(group.length, 1000) ? { link: `<${next}>; rel="next"` } : {}
    );
  };
  return { fetch, windows };
};

const OLD_SNAPSHOT = '{ "old": true }\n';

describe("refreshContributionSnapshot", () => {
  let dir: string;
  let path: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "contributions-"));
    path = join(dir, "snapshot.json");
    await writeFile(path, OLD_SNAPSHOT);
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  const run = (fetch: FetchLike, sleep = jest.fn().mockResolvedValue(undefined)) =>
    refreshContributionSnapshot(path, {
      token: "test-token",
      fetch,
      sleep,
      now: () => NOW,
      maxAttempts: 3,
    });

  it("should follow pagination, validate and write a dated snapshot", async () => {
    const github = fakeGitHub();

    const result = await run(github.fetch);

    const written = JSON.parse(await readFile(path, "utf8"));
    expect(parseContributionSnapshot(written)).toEqual(result.snapshot);
    expect(written.fetchedAt).toBe(NOW.toISOString());
    expect(written.contributions.map((item: { number: number }) => item.number)).toEqual([1, 2, 3]);
    expect(written.contributions[2]).toMatchObject({
      kind: "issue",
      status: "open",
      url: "https://github.com/career-ops-hq/career-ops/issues/3",
    });
    expect(written.repositories).toHaveLength(3 + MAINTAINED_REPOSITORIES.length);
    expect(
      written.repositories.find(
        (entry: { nameWithOwner: string }) =>
          entry.nameWithOwner === "alipajand/agent-readiness-kit"
      ).latestRelease
    ).toBeNull();
    expect(github.calls).toContain(PAGE_TWO);
    expect(result.changed).toBe(true);
    expect(await readFile(path, "utf8")).toBe(serializeSnapshot(result.snapshot));
  });

  it("should send the token only in the Authorization header and search public external repositories", async () => {
    const inits: RequestInit[] = [];
    const github = fakeGitHub();
    await run((url, init) => {
      inits.push(init);
      return github.fetch(url, init);
    });

    const search = github.calls.find((url) => url.includes("/search/issues?"));
    expect(new URL(search ?? "").searchParams.get("q")).toBe(
      `author:${OPEN_SOURCE_LOGIN} is:public -user:${OPEN_SOURCE_LOGIN}`
    );
    expect(github.calls.every((url) => !url.includes("test-token"))).toBe(true);
    expect((inits[0].headers as Record<string, string>).Authorization).toBe("Bearer test-token");
    expect(await readFile(path, "utf8")).not.toContain("test-token");
  });

  it("should wait for the rate-limit reset on a 403 and then retry", async () => {
    let limited = true;
    const reset = Math.floor(NOW.getTime() / 1000) + 30;
    const github = fakeGitHub({
      [`${API}/repos/vercel/next.js`]: () => {
        if (!limited) return json(repositoryBody("vercel/next.js"));
        limited = false;
        return json({ message: "API rate limit exceeded" }, 403, {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(reset),
        });
      },
    });
    const sleep = jest.fn().mockResolvedValue(undefined);

    await run(github.fetch, sleep);

    expect(sleep).toHaveBeenCalledWith(31_000);
    expect(github.calls.filter((url) => url === `${API}/repos/vercel/next.js`)).toHaveLength(2);
  });

  it("should honour Retry-After on a secondary rate limit", async () => {
    let limited = true;
    const github = fakeGitHub({
      [`${API}/repos/vercel/ai`]: () => {
        if (!limited) return json(repositoryBody("vercel/ai"));
        limited = false;
        return json({ message: "secondary rate limit" }, 429, { "retry-after": "7" });
      },
    });
    const sleep = jest.fn().mockResolvedValue(undefined);

    await run(github.fetch, sleep);

    expect(sleep).toHaveBeenCalledWith(7000);
  });

  it("should give up, and keep the old snapshot, when the rate limit outlasts the limit", async () => {
    const github = fakeGitHub({
      [`${API}/repos/vercel/next.js`]: () =>
        json({ message: "API rate limit exceeded" }, 403, {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": String(Math.floor(NOW.getTime() / 1000) + 3600),
        }),
    });
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(run(github.fetch, sleep)).rejects.toThrow(/rate limited .* longer than/);
    expect(sleep).not.toHaveBeenCalled();
    expect(await readFile(path, "utf8")).toBe(OLD_SNAPSHOT);
  });

  it("should retry a 5xx answer and a network error with backoff", async () => {
    const failures = [
      () => json({ message: "Bad gateway" }, 502),
      () => Promise.reject(new TypeError("fetch failed")),
    ];
    const github = fakeGitHub({
      [`${API}/repos/vercel/next.js`]: () =>
        failures.length
          ? (failures.shift() as Handler)("")
          : json(repositoryBody("vercel/next.js")),
    });
    const sleep = jest.fn().mockResolvedValue(undefined);

    await run(github.fetch, sleep);

    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([1000, 2000]);
  });

  it("should fail after the last 5xx attempt and leave the old snapshot intact", async () => {
    const github = fakeGitHub({ [`${API}/search/issues`]: () => json({}, 503) });

    await expect(run(github.fetch)).rejects.toThrow(GitHubRequestError);
    expect(await readFile(path, "utf8")).toBe(OLD_SNAPSHOT);
  });

  it("should fail at once on a 403 that is not a rate limit", async () => {
    const github = fakeGitHub({
      [`${API}/repos/vercel/next.js`]: () => json({ message: "Resource not accessible" }, 403),
    });
    const sleep = jest.fn().mockResolvedValue(undefined);

    await expect(run(github.fetch, sleep)).rejects.toThrow("GitHub answered 403");
    expect(sleep).not.toHaveBeenCalled();
  });

  it.each(["private", "internal"])(
    "should refuse a %s repository and write nothing",
    async (visibility) => {
      const github = fakeGitHub({
        [`${API}/repos/career-ops-hq/career-ops`]: () =>
          json(repositoryBody("career-ops-hq/career-ops", visibility)),
      });

      await expect(run(github.fetch)).rejects.toThrow(RefusedRepositoryError);
      expect(github.calls).toContain(`${API}/repos/career-ops-hq/career-ops`);
      expect(await readFile(path, "utf8")).toBe(OLD_SNAPSHOT);
    }
  );

  it("should refuse a renamed repository", async () => {
    const github = fakeGitHub({
      [`${API}/repos/vercel/ai`]: () => json(repositoryBody("vercel/ai-sdk")),
    });

    await expect(run(github.fetch)).rejects.toThrow(/now calls it vercel\/ai-sdk/);
  });

  it("discovers external repositories and verifies each one only once", async () => {
    const github = fakeGitHub({
      [`${API}/search/issues`]: () =>
        json({
          total_count: 2,
          incomplete_results: false,
          items: [
            searchItem("tt-a1i/archify", 1825),
            searchItem("tt-a1i/archify", 1827, {
              state: "open",
              closed_at: null,
              pull_request: { merged_at: null },
            }),
          ],
        }),
    });
    const { snapshot } = await run(github.fetch);
    expect(github.calls.filter((url) => url === `${API}/repos/tt-a1i/archify`)).toHaveLength(1);
    expect(snapshot.repositories.filter((repo) => repo.role === "upstream")).toEqual([
      expect.objectContaining({ nameWithOwner: "tt-a1i/archify", visibility: "public" }),
    ]);
    expect(snapshot.contributions.map(({ number }) => number)).toEqual([1825, 1827]);
  });

  it.each([
    ["an owned repository", searchItem("AliPajand/example", 1), /owned by someone else/],
    [
      "another author",
      searchItem("someone/project", 1, { user: { login: "other" } }),
      /not opened/,
    ],
    ["a malformed path", searchItem("someone/..", 1), /owned by someone else/],
    [
      "a foreign URL",
      searchItem("someone/project", 1, {
        repository_url: "https://example.org/repos/someone/project",
      }),
      /owned by someone else/,
    ],
  ] as const)("rejects %s before looking up the repository", async (_label, item, message) => {
    const github = fakeGitHub({
      [`${API}/search/issues`]: () =>
        json({ total_count: 1, incomplete_results: false, items: [item] }),
    });
    await expect(run(github.fetch)).rejects.toThrow(message);
    expect(github.calls).toHaveLength(1);
    expect(await readFile(path, "utf8")).toBe(OLD_SNAPSHOT);
  });

  it("splits oversized searches into adjacent creation windows", async () => {
    const now = () => new Date(3000);
    const hits = Array.from({ length: 1001 }, (_, i) =>
      searchItem("example/project", i + 1, {
        created_at: new Date(Math.floor(i / 251) * 1000).toISOString(),
      })
    );
    const { fetch, windows } = fakeSplitSearch(hits);
    const items = await searchAll("author:me", { token: "test", fetch, now });
    expect(items).toEqual(hits);
    expect(windows).toHaveLength(2);
    expect(windows[1].start - windows[0].end).toBe(1000);
  });

  it("rejects 1,001 hits created within one second", async () => {
    const now = () => new Date(3000);
    const hits = Array.from({ length: 1001 }, (_, i) =>
      searchItem("example/project", i + 1, { created_at: now().toISOString() })
    );
    const { fetch } = fakeSplitSearch(hits);

    await expect(searchAll("author:me", { token: "test", fetch, now })).rejects.toThrow(
      "too many results for author:me created:1970-01-01T00:00:03Z..1970-01-01T00:00:03Z"
    );
  });

  it.each([
    [
      "truncated results",
      { total_count: 2, incomplete_results: false, items: [] },
      /expected 2 results/,
    ],
    ["incomplete results", { total_count: 1, incomplete_results: true, items: [] }, /incomplete/],
    [
      "a malformed item",
      { total_count: 1, incomplete_results: false, items: [{ number: "1" }] },
      /unexpected search item/,
    ],
    ["a malformed page", { items: "nope" }, /unexpected search response/],
  ])("should refuse %s and keep the old snapshot", async (_case, body, message) => {
    const github = fakeGitHub({ [`${API}/search/issues?q=author`]: () => json(body) });

    await expect(run(github.fetch)).rejects.toThrow(message);
    expect(await readFile(path, "utf8")).toBe(OLD_SNAPSHOT);
  });

  it("should refuse a snapshot the validator rejects", async () => {
    const github = fakeGitHub({
      [`${API}/search/issues?q=author`]: () =>
        json({
          total_count: 1,
          incomplete_results: false,
          items: [searchItem("vercel/ai", 1, { created_at: "2027-01-01T00:00:00Z" })],
        }),
    });

    await expect(run(github.fetch)).rejects.toThrow(/fetchedAt/);
    expect(await readFile(path, "utf8")).toBe(OLD_SNAPSHOT);
  });

  describe("release evidence", () => {
    const RELEASES = `${API}/repos/vercel/ai/releases?`;
    const release = (tag: string, published_at: string | null, extra = {}) => ({
      tag_name: tag,
      html_url: `https://github.com/vercel/ai/releases/tag/${tag}`,
      published_at,
      draft: false,
      prerelease: false,
      body: "* Change 1 by @alipajand in https://github.com/vercel/ai/pull/1",
      ...extra,
    });
    const releaseOf = async (releases: unknown[]) => {
      const { snapshot } = await run(fakeGitHub({ [RELEASES]: () => json(releases) }).fetch);
      return snapshot.contributions.find((item) => item.repository === "vercel/ai")?.release;
    };

    it("should record the first stable release whose notes name the pull request", async () => {
      expect(
        await releaseOf([
          release("v3", "2026-11-24T10:00:00Z"),
          release("v2", "2026-11-23T10:00:00Z"),
          release("v2-beta.1", "2026-11-22T10:00:00Z", { prerelease: true }),
        ])
      ).toEqual({
        tag: "v2",
        publishedAt: "2026-11-23T10:00:00Z",
        url: "https://github.com/vercel/ai/releases/tag/v2",
      });
    });

    it("should not infer a release from a merge date, an earlier release or a draft", async () => {
      expect(
        await releaseOf([
          release("v5", null, { draft: true }),
          release("v4", "2026-11-25T10:00:00Z", { body: "Other work, #11 and other/repo#1" }),
          release("v3", "2026-11-24T10:00:00Z", { body: null }),
          release("v1", "2026-11-20T10:00:00Z"),
        ])
      ).toBeUndefined();
    });

    it("should keep a release it has recorded without looking it up again", async () => {
      const recorded = await releaseOf([release("v2", "2026-11-23T10:00:00Z")]);
      const github = fakeGitHub({ [RELEASES]: () => json([]) });
      const { snapshot } = await run(github.fetch);
      const item = snapshot.contributions.find((entry) => entry.repository === "vercel/ai");
      expect(item?.release).toEqual(recorded);
      expect(github.calls.some((url) => url.startsWith(RELEASES))).toBe(false);
    });

    it("should finish without a release when a project publishes too many to search", async () => {
      const next = { link: `<${RELEASES}page=2>; rel="next"` };
      const github = fakeGitHub({
        [RELEASES]: () => json([release("v2", "2026-11-23T10:00:00Z")], 200, next),
      });
      const { snapshot } = await run(github.fetch);
      const item = snapshot.contributions.find((entry) => entry.repository === "vercel/ai");
      expect(item).toMatchObject({ status: "merged" });
      expect(item?.release).toBeUndefined();
    });

    it("should keep the old snapshot when releases can't be read", async () => {
      const github = fakeGitHub({ [RELEASES]: () => json({ message: "Not Found" }, 404) });
      await expect(run(github.fetch)).rejects.toThrow();
      expect(await readFile(path, "utf8")).toBe(OLD_SNAPSHOT);
    });

    it.each([
      ["- Fix a thing - [#12](https://github.com/vercel/ai/pull/12)", true],
      ["- Fix a thing (#12)", true],
      ["- vercel/ai#12", true],
      ["- Fix a thing (#123)", false],
      ["- See other/repo#12", false],
      ["- https://github.com/other/repo/pull/12", false],
      ["- See [#12](https://github.com/other/repo/pull/12)", false],
      ["- See [[#12]](https://github.com/other/repo/pull/12)", false],
      ["- See [#12][other]\n\n[other]: https://github.com/other/repo/pull/12", false],
      ["- See [#12]\n\n[#12]: https://github.com/other/repo/pull/12", false],
      ["- Fix a thing [#12][own]\n\n[own]: https://github.com/vercel/ai/pull/12", true],
      ["- Fix a thing [#12]", true],
      ["- Fix the button (#12)", true],
      ["- Fix the revert button (#12)", true],
      ['- Revert "Fix a thing" (#12)', false],
      ['- Vite: Revert "Fix a thing" (#12)', false],
      ["- revert(core): fix a thing (#12)", false],
      ["- This reverts #12", false],
      ["- Fix a thing (#12), reverted in #20", false],
      ['- [Revert "Fix a thing"](https://github.com/vercel/ai/pull/12)', false],
      ['- Revert "Fix a thing" [#12][own]\n\n[own]: https://github.com/vercel/ai/pull/12', false],
    ])("should read %s as %s", (notes, expected) => {
      expect(notesNamePull(notes, "vercel/ai", 12)).toBe(expected);
    });

    it.each(["[", "[](https://github.com/", "[a](https://github.com/a "])(
      "should read long notes full of %s without slowing down",
      (piece) => {
        const started = performance.now();
        expect(notesNamePull(`${piece.repeat(32_000)}\n- Fix (#12)`, "vercel/ai", 12)).toBe(true);
        expect(performance.now() - started).toBeLessThan(500);
      }
    );
  });

  it("should report no change when only the date differs", async () => {
    await run(fakeGitHub().fetch);
    const second = await refreshContributionSnapshot(path, {
      token: "test-token",
      fetch: fakeGitHub().fetch,
      now: () => new Date("2026-12-06T00:00:00Z"),
    });

    expect(second.changed).toBe(false);
  });
});

describe("refresh helpers", () => {
  it("should read the next page from a Link header", () => {
    expect(nextPageUrl('<https://a/?page=2>; rel="next", <https://a/?page=5>; rel="last"')).toBe(
      "https://a/?page=2"
    );
    expect(nextPageUrl('<https://a/?page=1>; rel="prev"')).toBeNull();
    expect(nextPageUrl(null)).toBeNull();
  });

  it("should only treat rate-limit answers as waits", () => {
    expect(rateLimitWaitMs(json({}, 404), NOW, 1)).toBeNull();
    expect(rateLimitWaitMs(json({}, 403), NOW, 1)).toBeNull();
    expect(rateLimitWaitMs(json({}, 429), NOW, 2)).toBe(2000);
    expect(rateLimitWaitMs(json({}, 403, { "retry-after": "0" }), NOW, 1)).toBe(0);
  });

  it("should take the token from the environment, then from gh, and never invent one", () => {
    const gh = jest.fn().mockReturnValue("gho_from_cli\n");
    expect(resolveToken({ GITHUB_TOKEN: " env-token " }, gh)).toBe("env-token");
    expect(gh).not.toHaveBeenCalled();
    expect(resolveToken({}, gh)).toBe("gho_from_cli");
    expect(() => resolveToken({ GITHUB_TOKEN: "" }, () => null)).toThrow(/no GitHub token/);
  });
});
