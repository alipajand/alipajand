import type { QueryMode, SearchResult } from "features/playground/performance/model/search";

export type WorkerRequest =
  | { type: "load"; count: number; seed: number }
  | { type: "search"; id: number; query: string; mode: QueryMode };

export type WorkerResponse =
  | { type: "loaded"; count: number }
  | { type: "result"; id: number; result: SearchResult; searchMs: number };
