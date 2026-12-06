import {
  hasTopic,
  matchesWritingFilters,
  pad,
  parseWritingFilters,
  pickFeatured,
  serializeWritingFilters,
  timelinePosition,
  timelineRange,
  topicLanes,
} from "features/writing/writingModel";
import { mcpWorkflowFlow } from "features/writing/WritingMcpWorkflow";
import { launchSceneStep } from "features/writing/WritingLaunchScene";
import { timelineReadout } from "features/writing/WritingTimeline";
import { WRITING_POST_MCP_FIGCAPTION } from "data/writing";

const post = (tags: string[], extra: Partial<{ featured: boolean }> = {}) => ({
  tags,
  featured: false,
  ...extra,
});

describe("writingModel", () => {
  it("should group tags case-insensitively, keep the first spelling and sort by use", () => {
    const lanes = topicLanes(
      [post(["AI", "DX"]), post(["ai", "React"]), post(["Ai", "dx"]), post(["React"])],
      2
    );
    expect(lanes).toEqual([
      { key: "ai", label: "AI", count: 3 },
      { key: "dx", label: "DX", count: 2 },
      { key: "react", label: "React", count: 2 },
    ]);
  });

  it("should count a tag once per post and drop lanes under the minimum", () => {
    expect(topicLanes([post(["AI", "ai"]), post(["DX"])], 2)).toEqual([]);
  });

  it("should match topics by key, with all matching everything", () => {
    expect(hasTopic(post(["Design Systems"]), "design systems")).toBe(true);
    expect(hasTopic(post(["React"]), "ai")).toBe(false);
    expect(hasTopic(post([]), "all")).toBe(true);
  });

  it("should feature the first featured post", () => {
    const featured = post([], { featured: true });
    expect(pickFeatured([post([]), featured])).toBe(featured);
    expect(pickFeatured([post([])])).toBeNull();
  });

  it("should pad indexes from one", () => {
    expect(pad(0)).toBe("01");
    expect(pad(11)).toBe("12");
  });

  it("should span whole months from January to the month after the newest post", () => {
    const range = timelineRange(["2026-10-28", "2026-03-04", "2026-07-19"]);
    expect(range).toEqual({
      start: Date.UTC(2026, 0, 1),
      end: Date.UTC(2026, 10, 1),
      months: 10,
      year: 2026,
    });
    expect(timelinePosition("2026-01-01", range)).toBe(0);
    expect(timelinePosition("2026-11-01", range)).toBe(1);
  });

  it("should cross years and tolerate an empty list", () => {
    expect(timelineRange(["2025-11-02", "2026-02-10"]).months).toBe(14);
    expect(timelineRange([]).year).toBe(2026);
  });

  it("should describe the timeline position for the readout", () => {
    const posts = [
      { slug: "a", title: "A", tags: [], date: "2026-03-04" },
      { slug: "b", title: "B", tags: [], date: "2026-10-28" },
    ];
    expect(timelineReadout(posts, 1)).toBe("02 / 2 · Oct 28");
    expect(timelineReadout(posts, 0)).toBe("01 / 2 · Mar 4");
  });

  it("should step the launch scene at the artifact's thresholds", () => {
    expect([0, 0.29, 0.3, 0.63, 0.64, 1].map(launchSceneStep)).toEqual([1, 1, 2, 2, 3, 3]);
  });

  it("should build the MCP workflow flow with the default caption", () => {
    const flow = mcpWorkflowFlow();
    expect(flow.type).toBe("flow");
    expect(flow.steps).toHaveLength(3);
    expect(flow.caption).toBe(WRITING_POST_MCP_FIGCAPTION);
    expect(mcpWorkflowFlow("Custom").caption).toBe("Custom");
  });
});

describe("writing filters", () => {
  const lanes = [{ key: "ai" }, { key: "design systems" }];

  it("should read a known topic and the query, and ignore an unknown topic", () => {
    expect(parseWritingFilters("?topic=design+systems&q=tokens", lanes)).toEqual({
      topic: "design systems",
      query: "tokens",
    });
    expect(parseWritingFilters("?topic=crypto", lanes)).toEqual({ topic: "all", query: "" });
    expect(parseWritingFilters(`?q=${"a".repeat(140)}`, lanes).query).toHaveLength(100);
  });

  it("should write only what differs from the defaults and keep other parameters", () => {
    expect(serializeWritingFilters({ topic: "all", query: "  " })).toBe("");
    expect(serializeWritingFilters({ topic: "ai", query: "agents" }, "?ref=feed&q=old")).toBe(
      "?ref=feed&q=agents&topic=ai"
    );
  });

  it("should match a post on topic and on words from its title, excerpt or tags", () => {
    const post = { title: "Selective CI", excerpt: "Skipped jobs", tags: ["Security"] };
    expect(matchesWritingFilters(post, { topic: "security", query: "ci jobs" })).toBe(true);
    expect(matchesWritingFilters(post, { topic: "ai", query: "" })).toBe(false);
    expect(matchesWritingFilters(post, { topic: "all", query: "storybook" })).toBe(false);
  });
});
