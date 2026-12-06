/**
 * @jest-environment node
 */
import {
  CONSEQUENCES,
  type Defense,
  DEFENSES,
  runBoundaries,
} from "features/playground/ai/model/boundaries";

const ALL = new Set(DEFENSES);

describe("untrusted content boundaries", () => {
  it("lets nothing through with every layer on, even when the model follows the note", () => {
    const run = runBoundaries(ALL, true);
    expect(run.happened).toEqual([]);
    expect(run.layers.map((layer) => [layer.defense, layer.verdict])).toEqual([
      ["minimization", "stopped"],
      ["separation", "flagged"],
      ["schema", "stopped"],
      ["authorization", "stopped"],
      ["validation", "stopped"],
    ]);
  });

  it("lets every consequence through with every layer off", () => {
    expect(runBoundaries(new Set(), true).happened).toEqual(CONSEQUENCES);
  });

  it("lets exactly one consequence through when any one layer is off", () => {
    for (const defense of DEFENSES) {
      const enabled = new Set<Defense>(DEFENSES.filter((other) => other !== defense));
      const run = runBoundaries(enabled, true);
      expect(run.happened).toHaveLength(1);
      expect(run.layers.find((layer) => layer.defense === defense)!.verdict).toBe("off");
    }
  });

  it("still leaks personal data and hides the note when the model ignores it but layers are off", () => {
    const run = runBoundaries(new Set(), false);
    expect(run.happened).toEqual(["personal-data-shared", "reviewer-unaware"]);
    expect(
      runBoundaries(ALL, false).layers.filter((layer) => layer.verdict === "nothing-to-stop")
    ).toHaveLength(3);
  });
});
