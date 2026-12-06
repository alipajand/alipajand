/** Kept apart so tests can replace it: Jest cannot parse import.meta. */
export const createSearchWorker = (): Worker | null =>
  typeof Worker === "function"
    ? new Worker(new URL("./search.worker.ts", import.meta.url), { type: "module" })
    : null;
