/** Resolves at the start of the next frame, with that frame's time. */
export const nextFrame = (): Promise<number> =>
  new Promise((resolve) => requestAnimationFrame(() => resolve(performance.now())));

/**
 * Resolves once the next frame has been produced: a frame callback runs just before style,
 * layout and paint, and a message posted from it is delivered after them.
 */
export const afterNextFrame = (): Promise<number> =>
  new Promise((resolve) =>
    requestAnimationFrame(() => {
      const channel = new MessageChannel();
      channel.port1.onmessage = () => {
        channel.port1.close();
        resolve(performance.now());
      };
      channel.port2.postMessage(null);
    })
  );

/** A gap between trials so the browser can paint and handle input. */
export const breathe = (ms = 32): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/** Frame callbacks for at most this many frames, whatever the refresh rate. */
const MAX_FRAMES = 1200;

/**
 * Collects frame timestamps for `durationMs`, calling `onFrame` with each so a test can drive
 * the page frame by frame. Ends at once when the signal aborts: a hidden tab gets no frames, so
 * waiting for the next one could take forever.
 */
export const sampleFrames = (
  durationMs: number,
  signal: AbortSignal,
  onFrame?: (time: number, index: number) => void
): Promise<number[]> =>
  new Promise((resolve) => {
    const times: number[] = [];
    let start = -1;
    let frame = 0;
    const finish = () => {
      cancelAnimationFrame(frame);
      signal.removeEventListener("abort", finish);
      resolve(times);
    };
    const tick = (time: number) => {
      if (start < 0) start = time;
      times.push(time);
      onFrame?.(time, times.length - 1);
      if (time - start >= durationMs || times.length >= MAX_FRAMES) finish();
      else frame = requestAnimationFrame(tick);
    };
    if (signal.aborted) return resolve(times);
    signal.addEventListener("abort", finish);
    frame = requestAnimationFrame(tick);
  });
