/**
 * @jest-environment node
 */
import { ANSWER_SCRIPT } from "data/aiLab/streaming";
import {
  createStreamSession,
  DROP_AFTER_PARTS,
  FIRST_PART_MS,
  nextAnnouncement,
  screenUpdates,
  SLOW_FIRST_PART_MS,
  type StreamFault,
  visibleText,
} from "features/playground/ai/model/stream";
import { createScheduler } from "utils/scheduler";

const fullText = ANSWER_SCRIPT.flatMap(({ part }) =>
  part.type === "text" ? [part.text] : []
).join("");

const setup = (fault: StreamFault = "none") => {
  const scheduler = createScheduler();
  return { scheduler, session: createStreamSession({ scheduler, script: ANSWER_SCRIPT, fault }) };
};

describe("streamed answer", () => {
  it("waits for the first part, streams, and finishes with every part applied once", () => {
    const { scheduler, session } = setup();
    session.start();
    expect(session.snapshot().message.status).toBe("waiting");
    scheduler.advanceBy(FIRST_PART_MS);
    expect(session.snapshot().message.status).toBe("streaming");
    expect(session.snapshot().message.tools).toEqual([
      expect.objectContaining({ name: "get_contract", status: "running" }),
    ]);
    scheduler.runAll();
    const { message, appliedAt } = session.snapshot();
    expect(message.status).toBe("done");
    expect(message.finishReason).toBe("stop");
    expect(message.text).toBe(fullText);
    expect(message.tools[0].status).toBe("done");
    expect(message.sources.map((source) => source.id)).toEqual(["1", "2"]);
    expect(appliedAt).toHaveLength(ANSWER_SCRIPT.length);
  });

  it("keeps the client waiting longer when the first part is slow", () => {
    const { scheduler, session } = setup("slow");
    session.start();
    scheduler.advanceBy(SLOW_FIRST_PART_MS - 1);
    expect(session.snapshot().message.status).toBe("waiting");
    scheduler.advanceBy(1);
    expect(session.snapshot().message.status).toBe("streaming");
  });

  it("drops late parts from a cancelled request instead of appending them", () => {
    const { scheduler, session } = setup();
    session.start();
    scheduler.advanceBy(FIRST_PART_MS + 800);
    const before = session.snapshot().message;
    expect(session.cancel()).toBe(true);
    scheduler.runAll();
    const { message, wire } = session.snapshot();
    expect(message.status).toBe("cancelled");
    expect(message.text).toBe(before.text);
    expect(wire.some((event) => event.kind === "ignored")).toBe(true);
    expect(wire.filter((event) => event.kind === "part")).toHaveLength(before.lastIndex + 1);
  });

  it("never lets a part from an abandoned request land in the retried one", () => {
    const { scheduler, session } = setup();
    session.start();
    scheduler.advanceBy(FIRST_PART_MS + 800);
    session.cancel();
    session.retry("restart");
    scheduler.runAll();
    const { message, wire } = session.snapshot();
    expect(message.status).toBe("done");
    expect(message.text).toBe(fullText);
    expect(wire.filter((event) => event.kind === "part" && event.request === 2)).toHaveLength(
      ANSWER_SCRIPT.length
    );
    expect(
      wire.filter((event) => event.kind === "ignored").every((event) => event.request === 1)
    ).toBe(true);
  });

  it("loses the connection after a few parts and resumes without repeating any", () => {
    const { scheduler, session } = setup("drop");
    session.start();
    scheduler.runAll();
    let snapshot = session.snapshot();
    expect(snapshot.message.status).toBe("error");
    expect(snapshot.message.lastIndex).toBe(DROP_AFTER_PARTS - 1);
    expect(snapshot.wire.at(-1)).toMatchObject({ kind: "disconnected", index: DROP_AFTER_PARTS });

    expect(session.retry("resume")).toBe(true);
    expect(session.snapshot().message.text).toBe(snapshot.message.text);
    scheduler.runAll();
    snapshot = session.snapshot();
    expect(snapshot.message.status).toBe("done");
    expect(snapshot.message.text).toBe(fullText);
    expect(snapshot.wire).toContainEqual(
      expect.objectContaining({ kind: "request", request: 2, from: DROP_AFTER_PARTS })
    );
  });

  it("starts the answer again from the first part when asked to start over", () => {
    const { scheduler, session } = setup("drop");
    session.start();
    scheduler.runAll();
    session.retry("restart");
    expect(session.snapshot().message.text).toBe("");
    scheduler.runAll();
    expect(session.snapshot().message.text).toBe(fullText);
  });

  it("marks a running tool call as interrupted when the stream stops", () => {
    const { scheduler, session } = setup();
    session.start();
    scheduler.advanceBy(FIRST_PART_MS);
    session.cancel();
    expect(session.snapshot().message.tools[0].status).toBe("interrupted");
  });

  it("refuses to cancel or retry from the wrong state", () => {
    const { scheduler, session } = setup();
    expect(session.cancel()).toBe(false);
    session.start();
    expect(session.retry("resume")).toBe(false);
    scheduler.runAll();
    expect(session.cancel()).toBe(false);
    expect(session.retry("resume")).toBe(false);
  });
});

describe("announcing a stream", () => {
  it("announces complete sentences only, then the rest when finished", () => {
    expect(nextAnnouncement("The fee is", 0, false)).toBeNull();
    const first = nextAnnouncement("The fee is fixed. The term", 0, false)!;
    expect(first).toEqual({ text: "The fee is fixed.", upTo: 17 });
    expect(nextAnnouncement("The fee is fixed. The term", first.upTo, false)).toBeNull();
    expect(nextAnnouncement("The fee is fixed. The term", first.upTo, true)).toEqual({
      text: "The term",
      upTo: 26,
    });
  });

  it("groups every sentence completed since the last announcement", () => {
    expect(nextAnnouncement("One. Two. Thr", 0, false)).toEqual({ text: "One. Two.", upTo: 9 });
  });

  it("does not split a sentence at a decimal point or a citation marker", () => {
    expect(nextAnnouncement("It is CAD $48,000.50 [1] and more", 0, false)).toBeNull();
  });

  it("announces every sentence of the scripted answer exactly once", () => {
    const heard: string[] = [];
    let upTo = 0;
    let text = "";
    for (const { part } of ANSWER_SCRIPT) {
      if (part.type !== "text") continue;
      text += part.text;
      const next = nextAnnouncement(text, upTo, false);
      if (next) {
        heard.push(next.text);
        upTo = next.upTo;
      }
    }
    const last = nextAnnouncement(text, upTo, true);
    if (last) heard.push(last.text);
    expect(heard.join(" ")).toBe(fullText.trim());
    expect(heard).toHaveLength(3);
  });
});

describe("showing a stream", () => {
  it("shows whole sentences only under reduced motion until the answer finishes", () => {
    expect(visibleText("One. Tw", true, false)).toBe("One.");
    expect(visibleText("On", true, false)).toBe("");
    expect(visibleText("One. Tw", false, false)).toBe("One. Tw");
    expect(visibleText("One. Tw", true, true)).toBe("One. Tw");
  });

  it("counts screen updates per part or per frame", () => {
    const times = [0, 5, 10, 16, 40, 41];
    expect(screenUpdates(times, 0)).toBe(6);
    expect(screenUpdates(times, 16)).toBe(3);
  });
});
