/**
 * @jest-environment node
 */
import {
  RENDERING_STRATEGIES,
  type RenderingInputs,
  renderingTimeline,
  timelineEnd,
} from "features/playground/architecture/model/rendering";

const INPUTS: RenderingInputs = {
  edgeRttMs: 30,
  originRttMs: 120,
  dataMs: 400,
  renderMs: 80,
  scriptMs: 150,
  hydrateMs: 100,
};

const all = (inputs: RenderingInputs) =>
  Object.fromEntries(
    RENDERING_STRATEGIES.map((strategy) => [strategy, renderingTimeline(strategy, inputs)])
  );

describe("renderingTimeline", () => {
  it("keeps milestones in order for every strategy", () => {
    for (const timeline of Object.values(all(INPUTS))) {
      expect(timeline.firstByte).toBeLessThanOrEqual(timeline.firstPaint);
      expect(timeline.firstPaint).toBeLessThanOrEqual(timeline.content);
      expect(timeline.phases.every((phase) => phase.end >= phase.start)).toBe(true);
      expect(timelineEnd(timeline)).toBeGreaterThanOrEqual(timeline.interactive);
    }
  });

  it("paints prerendered HTML first and full content with it", () => {
    const { static: prerendered, dynamic } = all(INPUTS);
    expect(prerendered.firstPaint).toBeLessThan(dynamic.firstPaint);
    expect(prerendered.content).toBe(prerendered.firstPaint);
    expect(prerendered.freshness).toBe("build");
  });

  it("sends a streamed shell before the data is ready, unlike a blocking server render", () => {
    const { streaming, dynamic } = all(INPUTS);
    expect(streaming.firstPaint).toBeLessThan(INPUTS.dataMs);
    expect(dynamic.firstPaint).toBeGreaterThan(INPUTS.dataMs);
    expect(streaming.content).toBeLessThanOrEqual(dynamic.content);
  });

  it("serves the partial prerender shell from the edge and the dynamic part at request time", () => {
    const { partial, streaming } = all(INPUTS);
    expect(partial.firstPaint).toBeLessThan(streaming.firstPaint);
    expect(partial.freshness).toBe("request");
    expect(partial.content).toBeGreaterThan(partial.firstPaint);
  });

  it("shows client-rendered content last, after the script, render and a second round trip", () => {
    const timelines = all(INPUTS);
    const client = timelines.client;
    for (const strategy of RENDERING_STRATEGIES.filter((entry) => entry !== "client")) {
      expect(client.content).toBeGreaterThan(timelines[strategy].content);
    }
    expect(client.content).toBeGreaterThanOrEqual(
      client.interactive + INPUTS.originRttMs + INPUTS.dataMs
    );
  });

  it("makes the data cost disappear from prerendered pages only", () => {
    const slow = all({ ...INPUTS, dataMs: 2000 });
    const fast = all(INPUTS);
    expect(slow.static.content).toBe(fast.static.content);
    expect(slow.dynamic.content - fast.dynamic.content).toBe(1600);
  });
});
