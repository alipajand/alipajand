export const STREAMING_EXPERIMENT = {
  id: "streaming-payloads",
  title: "Incremental chunks versus resending the whole message",
  summary:
    "A stream of n chunks of b bytes. Sending each chunk once costs n × b bytes. Resending the accumulated message with every chunk costs b + 2b + … + nb = b × n(n + 1) / 2, which grows with the square of the chunk count.",
  evidenceSource: "mathematical model with the inputs above",
  measuredSource: "JSON.stringify timed in your browser",
  caption:
    "Mathematical model using a constant payload per chunk. Excludes protocol overhead, compression, allocation and garbage collection.",
  notes: [
    "The overhead factor is (n + 1) / 2 whatever the chunk size: doubling the chunk count doubles it, and quadruples the accumulated bytes.",
    "The bytes are only part of the cost. Each resend is serialized, sent, parsed and often kept, so CPU time and memory grow the same way; a buffer that replays the stream keeps the full quadratic total.",
    "The fix is usually a protocol decision: send deltas and rebuild state on the client, or send snapshots less often than chunks. Both change what consumers can rely on, which is why it belongs to whoever owns the protocol.",
  ],
};

export const STREAMING_INPUTS = {
  chunks: { label: "Chunks", min: 10, max: 2000, step: 10, initial: 800, unit: "" },
  bytesPerChunk: { label: "Bytes per chunk", min: 1, max: 256, step: 1, initial: 8, unit: " B" },
} as const;

export const STREAMING_COPY = {
  incremental: "Incremental",
  accumulated: "Accumulated",
  overhead: "Overhead",
  totals: "Total bytes sent",
  chartCaption: "Total bytes sent as the stream grows",
  axis: { x: "Chunks sent", y: "Total bytes" },
  logScale: "Logarithmic scale",
  measuredTitle: "Serialize it in this browser",
  measuredIntro:
    "Builds the message chunk by chunk and runs JSON.stringify on either the new part or the whole message, as a server would before sending it. The bytes match the model plus an 11-byte JSON wrapper per chunk; the time is yours.",
  run: "Serialize both ways",
  tooLarge: (limit: string) =>
    `The accumulated stream would be over ${limit}, so the lab won't serialize it. Lower the chunk count or size.`,
  measuredCaption: "Serialized on this device",
  measuredHeaders: { mode: "Mode", bytes: "Bytes produced", time: "Time" },
  partial: (done: number, total: number) =>
    `stopped at the time limit after ${done} of ${total} chunks`,
  metric: "Serialize every chunk",
  runLabel: (mode: string, chunks: number, bytes: number) => `${mode}, ${chunks} × ${bytes} B`,
  ratio: (factor: string) => `Accumulated took ${factor} as long on this device.`,
  announce: (incremental: string, accumulated: string) =>
    `Incremental took ${incremental}, accumulated took ${accumulated}.`,
};

export const STREAMING_CONTEXT = {
  title: "Where this comes from",
  body: "The Vercel AI SDK's subagent pattern has this shape: issue #25838 reports out-of-memory crashes because every streamed chunk carries the whole accumulated message. My pull request #25862 reproduces the growth, traces it through the streaming pipeline and adds regression tests a fix must keep. It proposes no fix and changes no production code.",
  status: (status: string, when: string) =>
    `Pull request status on GitHub at the last snapshot (${when}): ${status.toLowerCase()}.`,
  issue: { label: "vercel/ai issue #25838", href: "https://github.com/vercel/ai/issues/25838" },
  pullRequest: {
    label: "vercel/ai pull request #25862",
    href: "https://github.com/vercel/ai/pull/25862",
  },
  repository: "vercel/ai",
  number: 25862,
};
