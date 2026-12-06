import { CONFLICT_INITIAL, CONFLICT_SCRIPT } from "data/architectureLab/resilience";
import {
  type ConflictWorld,
  conflictReducer,
  createConflictWorld,
  type SaveMode,
} from "features/playground/architecture/model/conflict";

/** Tab A saves first; tab B, still editing version 1, saves after it. */
export const scriptedConflict = (mode: SaveMode): ConflictWorld =>
  [
    { type: "edit", tab: "A", value: CONFLICT_SCRIPT.a },
    { type: "save", tab: "A" },
    { type: "edit", tab: "B", value: CONFLICT_SCRIPT.b },
    { type: "save", tab: "B" },
  ].reduce(
    (world, action) => conflictReducer(world, action as Parameters<typeof conflictReducer>[1]),
    createConflictWorld(CONFLICT_INITIAL, mode)
  );
