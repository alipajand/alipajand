import { createRecords, type PerfRecord } from "features/playground/performance/model/dataset";
import { searchRecords } from "features/playground/performance/model/search";
import type {
  WorkerRequest,
  WorkerResponse,
} from "features/playground/performance/search/protocol";

let records: PerfRecord[] = [];

const reply = (message: WorkerResponse) => postMessage(message);

addEventListener("message", (event: MessageEvent<WorkerRequest>) => {
  const request = event.data;
  if (request.type === "load") {
    records = createRecords(request.count, request.seed);
    reply({ type: "loaded", count: records.length });
    return;
  }
  const start = performance.now();
  const result = searchRecords(records, request.query, request.mode);
  reply({ type: "result", id: request.id, result, searchMs: performance.now() - start });
});
