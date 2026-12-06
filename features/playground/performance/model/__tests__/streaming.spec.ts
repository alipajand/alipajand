/**
 * @jest-environment node
 */
import {
  accumulatedBytes,
  canSerialize,
  createSerializer,
  formatFactor,
  formatKilobytes,
  incrementalBytes,
  JSON_WRAPPER_BYTES,
  overheadFactor,
  streamingCurve,
} from "features/playground/performance/model/streaming";

describe("streaming payload model", () => {
  const example = { chunks: 800, bytesPerChunk: 8 };

  it("reproduces the 800 chunks of 8 bytes example", () => {
    expect(incrementalBytes(example)).toBe(6_400);
    expect(accumulatedBytes(example)).toBe(2_563_200);
    expect(formatKilobytes(incrementalBytes(example))).toBe("6.4 KB");
    expect(formatKilobytes(accumulatedBytes(example))).toBe("2,563.2 KB");
    expect(overheadFactor(example)).toBe(400.5);
    expect(formatFactor(overheadFactor(example))).toBe("400.5×");
  });

  it("grows the overhead with the chunk count, not the chunk size", () => {
    expect(overheadFactor({ chunks: 800, bytesPerChunk: 256 })).toBe(400.5);
    expect(overheadFactor({ chunks: 1, bytesPerChunk: 8 })).toBe(1);
    expect(overheadFactor({ chunks: 0, bytesPerChunk: 8 })).toBe(0);
  });

  it("quadruples accumulated bytes when the chunk count doubles, roughly", () => {
    const small = accumulatedBytes({ chunks: 1000, bytesPerChunk: 8 });
    const large = accumulatedBytes({ chunks: 2000, bytesPerChunk: 8 });
    expect(large / small).toBeCloseTo(4, 2);
  });

  it("draws a curve that starts at zero and ends at the inputs", () => {
    const curve = streamingCurve(example, 8);
    expect(curve[0]).toEqual({ chunks: 0, incremental: 0, accumulated: 0 });
    expect(curve[curve.length - 1]).toEqual({
      chunks: 800,
      incremental: 6_400,
      accumulated: 2_563_200,
    });
    expect(streamingCurve({ chunks: 3, bytesPerChunk: 1 }, 24)).toHaveLength(4);
  });

  it("produces the modelled bytes plus a fixed JSON wrapper per chunk when serialized", () => {
    const inputs = { chunks: 120, bytesPerChunk: 16 };
    for (const mode of ["incremental", "accumulated"] as const) {
      const serializer = createSerializer(mode, inputs);
      const run = serializer.slice(() => 0, 1);
      const model = mode === "incremental" ? incrementalBytes(inputs) : accumulatedBytes(inputs);
      expect(run.chunksDone).toBe(120);
      expect(run.bytes).toBe(model + inputs.chunks * JSON_WRAPPER_BYTES);
      expect(serializer.done()).toBe(true);
    }
  });

  it("serializes in slices that stop at the deadline and resume", () => {
    let time = 0;
    const serializer = createSerializer("accumulated", { chunks: 10, bytesPerChunk: 4 });
    const first = serializer.slice(() => time++, 3);
    expect(first.chunksDone).toBe(3);
    expect(serializer.done()).toBe(false);
    time = 0;
    expect(serializer.slice(() => 0, 1).chunksDone).toBe(10);
  });

  it("refuses to serialize inputs above the size limit", () => {
    expect(canSerialize(example)).toBe(true);
    expect(canSerialize({ chunks: 2000, bytesPerChunk: 256 })).toBe(false);
  });
});
