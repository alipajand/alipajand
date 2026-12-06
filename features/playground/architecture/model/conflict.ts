/**
 * overwrite: the last save wins, whatever it was based on.
 * if-match: a save carries the version it was edited from, and the server refuses it when the
 * document has moved on (HTTP 412, or a 409 with the current version).
 */
export type SaveMode = "overwrite" | "if-match";

export const SAVE_MODES: readonly SaveMode[] = ["overwrite", "if-match"];

export type TabId = "A" | "B";

export const TAB_IDS: readonly TabId[] = ["A", "B"];

export interface DocumentVersion {
  value: string;
  version: number;
}

export interface TabState {
  /** The version this tab loaded and is editing from. */
  base: DocumentVersion;
  draft: string;
  result: "saved" | "conflict" | "overwrote" | null;
}

export type ConflictEventKind = "save" | "conflict" | "lost-update" | "reload" | "stale-notice";

export interface ConflictEvent {
  step: number;
  tab: TabId;
  kind: ConflictEventKind;
  version: number;
}

export interface ConflictWorld {
  mode: SaveMode;
  /** Other tabs hear about saves (as with a BroadcastChannel) and can warn before an edit. */
  notify: boolean;
  server: DocumentVersion;
  tabs: Readonly<Record<TabId, TabState>>;
  lostUpdates: number;
  log: readonly ConflictEvent[];
}

export type ConflictAction =
  | { type: "edit"; tab: TabId; value: string }
  | { type: "save"; tab: TabId }
  | { type: "reload"; tab: TabId }
  | { type: "mode"; mode: SaveMode }
  | { type: "notify"; notify: boolean };

export const createConflictWorld = (
  value: string,
  mode: SaveMode = "if-match",
  notify = false
): ConflictWorld => {
  const server = { value, version: 1 };
  const tab: TabState = { base: server, draft: value, result: null };
  return { mode, notify, server, tabs: { A: tab, B: tab }, lostUpdates: 0, log: [] };
};

/** The tab is editing an older version than the server holds. */
export const isStale = (world: ConflictWorld, tab: TabId): boolean =>
  world.tabs[tab].base.version < world.server.version;

export const conflictReducer = (world: ConflictWorld, action: ConflictAction): ConflictWorld => {
  const event = (tab: TabId, kind: ConflictEventKind, version: number): ConflictEvent => ({
    step: world.log.length + 1,
    tab,
    kind,
    version,
  });

  switch (action.type) {
    case "mode":
      return { ...world, mode: action.mode };
    case "notify":
      return { ...world, notify: action.notify };
    case "edit":
      return {
        ...world,
        tabs: {
          ...world.tabs,
          [action.tab]: { ...world.tabs[action.tab], draft: action.value, result: null },
        },
      };
    case "reload":
      return {
        ...world,
        tabs: {
          ...world.tabs,
          [action.tab]: { base: world.server, draft: world.server.value, result: null },
        },
        log: [...world.log, event(action.tab, "reload", world.server.version)],
      };
    case "save": {
      const tab = world.tabs[action.tab];
      const stale = tab.base.version !== world.server.version;
      if (stale && world.mode === "if-match") {
        return {
          ...world,
          tabs: { ...world.tabs, [action.tab]: { ...tab, result: "conflict" } },
          log: [...world.log, event(action.tab, "conflict", world.server.version)],
        };
      }
      const server = { value: tab.draft, version: world.server.version + 1 };
      const others = TAB_IDS.filter((id) => id !== action.tab);
      const log = [
        ...world.log,
        event(action.tab, stale ? "lost-update" : "save", server.version),
        ...(world.notify ? others.map((id) => event(id, "stale-notice", server.version)) : []),
      ].map((entry, index) => ({ ...entry, step: index + 1 }));
      return {
        ...world,
        server,
        tabs: {
          ...world.tabs,
          [action.tab]: {
            base: server,
            draft: server.value,
            result: stale ? "overwrote" : "saved",
          },
        },
        lostUpdates: world.lostUpdates + (stale ? 1 : 0),
        log,
      };
    }
  }
};
