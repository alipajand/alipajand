/**
 * @jest-environment node
 */
import {
  RACE_POLICIES,
  type RaceOptions,
  scriptedServer,
  seededServer,
  simulateRace,
  typing,
  type UserAction,
} from "features/playground/architecture/model/requests";

const WORDS = ["react", "redux", "remix", "rest", "relay", "rollup"];
const search = (query: string) => WORDS.filter((word) => word.startsWith(query));

const options = (overrides: Partial<RaceOptions> = {}): RaceOptions => ({
  policy: "naive",
  timeoutMs: null,
  maxRetries: 0,
  retryDelayMs: 200,
  ...overrides,
});

// "re" is slow, so its response lands after the one for "react".
const OUT_OF_ORDER = scriptedServer({
  r: [{ latency: 200, outcome: "ok" }],
  re: [{ latency: 900, outcome: "ok" }],
  rea: [{ latency: 300, outcome: "ok" }],
  reac: [{ latency: 250, outcome: "ok" }],
  react: [{ latency: 200, outcome: "ok" }],
});
const TYPE_REACT = typing("react", 100);

describe("simulateRace with responses arriving out of order", () => {
  it("shows the slow, older response last when every response is written to the screen", () => {
    const trace = simulateRace(TYPE_REACT, OUT_OF_ORDER, options(), search);
    expect(trace.final).toMatchObject({ input: "react", shownQuery: "re", status: "success" });
    expect(trace.final.results).toEqual(search("re"));
    expect(trace.mismatch).toBe(true);
  });

  it("drops responses that aren't for the latest request", () => {
    const trace = simulateRace(
      TYPE_REACT,
      OUT_OF_ORDER,
      options({ policy: "latest-only" }),
      search
    );
    expect(trace.final).toMatchObject({ input: "react", shownQuery: "react", status: "success" });
    expect(trace.mismatch).toBe(false);
    expect(trace.stats).toMatchObject({ sent: 5, applied: 1, discarded: 4, aborted: 0 });
  });

  it("aborts the request in flight when a new one starts, so stale responses never arrive", () => {
    const trace = simulateRace(TYPE_REACT, OUT_OF_ORDER, options({ policy: "abort" }), search);
    expect(trace.final.shownQuery).toBe("react");
    expect(trace.stats).toMatchObject({ applied: 1, discarded: 0, aborted: 4 });
    expect(trace.requests.slice(0, 4).every((request) => request.status === "aborted")).toBe(true);
    expect(
      trace.frames.some((frame) => frame.event.kind === "response" && frame.event.query === "re")
    ).toBe(false);
  });

  it("never shows results for a query other than the input once settled, for any guarded policy and seed", () => {
    for (const policy of ["latest-only", "abort"] as const) {
      for (let seed = 1; seed <= 200; seed += 1) {
        const trace = simulateRace(
          typing("redux", 60),
          seededServer(seed, 50, 900, 0),
          options({ policy }),
          search
        );
        expect(trace.mismatch).toBe(false);
        expect(trace.final.shownQuery).toBe("redux");
      }
    }
  });

  it("finds seeds where the naive policy shows the wrong results", () => {
    const wrong = Array.from({ length: 200 }, (_, index) => index + 1).filter(
      (seed) =>
        simulateRace(typing("redux", 60), seededServer(seed, 50, 900, 0), options(), search)
          .mismatch
    );
    expect(wrong.length).toBeGreaterThan(0);
  });
});

describe("simulateRace failures, timeouts and cancellation", () => {
  it("retries a timed-out request with exponential backoff and then succeeds", () => {
    const server = scriptedServer({
      rest: [
        { latency: 2000, outcome: "ok" },
        { latency: 2000, outcome: "ok" },
        { latency: 100, outcome: "ok" },
      ],
    });
    const trace = simulateRace(
      [{ at: 0, type: "query", query: "rest" }],
      server,
      options({ policy: "latest-only", timeoutMs: 500, maxRetries: 2, retryDelayMs: 100 }),
      search
    );
    const [request] = trace.requests;
    expect(request.attempts.map((attempt) => [attempt.sentAt, attempt.result])).toEqual([
      [0, "timeout"],
      [600, "timeout"],
      [1300, "ok"],
    ]);
    expect(trace.final).toMatchObject({ status: "success", shownQuery: "rest" });
    expect(trace.stats.retries).toBe(2);
  });

  it("shows an error once the retries run out", () => {
    const trace = simulateRace(
      [{ at: 0, type: "query", query: "relay" }],
      scriptedServer({ relay: [{ latency: 100, outcome: "error" }] }),
      options({ policy: "abort", maxRetries: 1, retryDelayMs: 50 }),
      search
    );
    expect(trace.final).toMatchObject({ status: "error", errorQuery: "relay", shownQuery: null });
    expect(trace.requests[0].attempts).toHaveLength(2);
  });

  it("lets an old failure overwrite newer results unless stale responses are dropped", () => {
    const server = scriptedServer({
      re: [{ latency: 800, outcome: "error" }],
      rest: [{ latency: 100, outcome: "ok" }],
    });
    const actions: UserAction[] = [
      { at: 0, type: "query", query: "re" },
      { at: 100, type: "query", query: "rest" },
    ];
    expect(simulateRace(actions, server, options(), search).final.status).toBe("error");
    const guarded = simulateRace(actions, server, options({ policy: "latest-only" }), search);
    expect(guarded.final).toMatchObject({ status: "success", shownQuery: "rest" });
  });

  it("cancels every request in flight and ignores what would have arrived", () => {
    const actions: UserAction[] = [
      { at: 0, type: "query", query: "remix" },
      { at: 50, type: "cancel" },
    ];
    for (const policy of RACE_POLICIES) {
      const trace = simulateRace(
        actions,
        scriptedServer({ remix: [{ latency: 300, outcome: "ok" }] }),
        options({ policy }),
        search
      );
      expect(trace.final).toMatchObject({ status: "idle", shownQuery: null });
      expect(trace.requests[0].status).toBe("aborted");
      expect(trace.frames.at(-1)?.event.kind).toBe("cancel");
    }
  });

  it("produces an identical trace for identical inputs", () => {
    const run = () =>
      simulateRace(
        typing("rollup", 40),
        seededServer(42, 50, 600, 0.3),
        options({ maxRetries: 1, timeoutMs: 400 }),
        search
      );
    expect(run()).toEqual(run());
  });
});

describe("seededServer", () => {
  it("answers the same call the same way and stays inside the latency range", () => {
    const server = seededServer(3, 100, 400, 0.5);
    const reply = server({ query: "re", attempt: 1, sentAt: 0 });
    expect(server({ query: "re", attempt: 1, sentAt: 999 })).toEqual(reply);
    const replies = Array.from({ length: 100 }, (_, index) =>
      server({ query: `q${index}`, attempt: 1, sentAt: 0 })
    );
    expect(replies.every((entry) => entry.latency >= 100 && entry.latency <= 400)).toBe(true);
    const failures = replies.filter((entry) => entry.outcome === "error").length;
    expect(failures).toBeGreaterThan(25);
    expect(failures).toBeLessThan(75);
  });
});
