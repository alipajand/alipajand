export interface StreamingInputs {
  chunks: number;
  bytesPerChunk: number;
}

/** Each chunk sends only what is new: n chunks of b bytes. */
export const incrementalBytes = ({ chunks, bytesPerChunk }: StreamingInputs): number =>
  chunks * bytesPerChunk;

/** Each chunk resends everything so far: b + 2b + ... + nb = b * n(n + 1) / 2. */
export const accumulatedBytes = ({ chunks, bytesPerChunk }: StreamingInputs): number =>
  (bytesPerChunk * chunks * (chunks + 1)) / 2;

/** Accumulated over incremental: (n + 1) / 2, whatever the chunk size. */
export const overheadFactor = (inputs: StreamingInputs): number =>
  inputs.chunks > 0 && inputs.bytesPerChunk > 0
    ? accumulatedBytes(inputs) / incrementalBytes(inputs)
    : 0;

export interface CurvePoint {
  chunks: number;
  incremental: number;
  accumulated: number;
}

export const streamingCurve = (
  { chunks, bytesPerChunk }: StreamingInputs,
  points = 24
): CurvePoint[] => {
  const steps = Math.max(1, Math.min(points, chunks));
  return Array.from({ length: steps + 1 }, (_, step) => {
    const n = Math.round((chunks * step) / steps);
    return {
      chunks: n,
      incremental: incrementalBytes({ chunks: n, bytesPerChunk }),
      accumulated: accumulatedBytes({ chunks: n, bytesPerChunk }),
    };
  });
};

/** Decimal kilobytes, as the bytes on the wire are usually quoted: 2,563,200 B is 2,563.2 KB. */
export const formatKilobytes = (bytes: number): string =>
  `${(bytes / 1000).toLocaleString("en-CA", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} KB`;

export const formatFactor = (factor: number): string =>
  `${factor.toLocaleString("en-CA", { maximumFractionDigits: 1 })}×`;

/** The measured run refuses inputs whose accumulated output would be larger than this. */
export const SERIALIZE_LIMIT_BYTES = 20_000_000;

export const canSerialize = (inputs: StreamingInputs): boolean =>
  accumulatedBytes(inputs) <= SERIALIZE_LIMIT_BYTES;

export interface SerializeProgress {
  chunksDone: number;
  bytes: number;
}

/**
 * Serializes a message that grows by `bytesPerChunk` per chunk, as a stream would: either the
 * new part only or the whole message each time. Works in slices that end at a deadline, so a
 * caller can yield to the browser between them.
 */
export const createSerializer = (mode: "incremental" | "accumulated", inputs: StreamingInputs) => {
  const piece = "x".repeat(Math.max(0, inputs.bytesPerChunk));
  let text = "";
  let chunksDone = 0;
  let bytes = 0;
  return {
    done: () => chunksDone >= inputs.chunks,
    /** Serializes chunks until `deadline` passes or the stream ends; returns the progress. */
    slice: (now: () => number, deadline: number): SerializeProgress => {
      while (chunksDone < inputs.chunks && now() < deadline) {
        text += piece;
        const payload = mode === "incremental" ? { text: piece } : { text };
        bytes += JSON.stringify(payload).length;
        chunksDone += 1;
      }
      return { chunksDone, bytes };
    },
  };
};

/** JSON adds {"text":""} around every chunk: eleven bytes the model leaves out. */
export const JSON_WRAPPER_BYTES = JSON.stringify({ text: "" }).length;
