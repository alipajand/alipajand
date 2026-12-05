import type {
  ArchitectureEdgeKind,
  ArchitectureGroupKind,
  ArchitectureNodeKind,
} from "utils/architectureDiagram";

export const MCP_WORKFLOW_DIAGRAM_TITLE =
  "MCP workflow: the editor invokes an MCP server that runs lint, types, and tests; results feed back into the editor in a tight feedback loop.";

export const MCP_WORKFLOW_DIAGRAM_EDITOR_LABEL = "Editor";

export const MCP_WORKFLOW_DIAGRAM_EDITOR_SUBLABEL = "Cursor";

export const MCP_WORKFLOW_DIAGRAM_SERVER_LABEL = "MCP server";

export const MCP_WORKFLOW_DIAGRAM_SERVER_SUBLABEL = "tools · project context";

export const MCP_WORKFLOW_DIAGRAM_CHECKS_LABEL = "Lint · types · tests";

export const MCP_WORKFLOW_DIAGRAM_CHECKS_SUBLABEL_CI = "same scripts as CI";

export const MCP_WORKFLOW_DIAGRAM_CHECKS_SUBLABEL_OUTPUT = "structured output";

export const MCP_WORKFLOW_DIAGRAM_FEEDBACK_LABEL = "feedback loop";

export const ARCHITECTURE_NODE_KIND_LABELS: Record<ArchitectureNodeKind, string> = {
  actor: "Person",
  app: "App",
  service: "Service",
  store: "Data store",
  queue: "Queue",
  worker: "Worker",
  external: "External",
  package: "Package",
  tokens: "Tokens",
  docs: "Docs",
  check: "Check",
  process: "Step",
  infra: "Infrastructure",
  config: "Config",
};

export const ARCHITECTURE_EDGE_KIND_LABELS: Record<ArchitectureEdgeKind, string> = {
  request: "request",
  data: "data",
  dependency: "depends on",
  event: "async job or event",
  impact: "affects",
};

export const ARCHITECTURE_GROUP_KIND_LABELS: Record<ArchitectureGroupKind, string> = {
  trust: "Trust boundary",
  service: "Service boundary",
  tenant: "Tenant scope",
  layer: "Layer",
};

export const ARCHITECTURE_DIAGRAM_EYEBROW = "Architecture";

export const ARCHITECTURE_CANVAS_LABEL = (title: string): string => `${title}: components`;

export const ARCHITECTURE_HINT =
  "Select a component for details. Arrow keys move, Enter opens, Escape closes.";

export const ARCHITECTURE_STEPS_LABEL = "Walkthrough";
export const ARCHITECTURE_STEP_PREVIOUS = "Back";
export const ARCHITECTURE_STEP_NEXT = "Next";
export const ARCHITECTURE_STEP_START = "Step through";
export const ARCHITECTURE_STEP_RESET = "Show all";
export const architectureStepStatus = (index: number, total: number): string =>
  `Step ${index + 1} of ${total}`;

export const ARCHITECTURE_PANEL_CLOSE = "Close details";
export const ARCHITECTURE_PANEL_CONTAINS = "Contains";
export const ARCHITECTURE_PANEL_CONNECTIONS = "Connections";
export const ARCHITECTURE_PANEL_INSIDE = "Inside";
export const ARCHITECTURE_PANEL_TO = "outgoing";
export const ARCHITECTURE_PANEL_FROM = "incoming";
export const architecturePanelGoTo = (label: string, direction: string): string =>
  `Go to ${label} (${direction})`;

export const architectureAnnounceOpen = (label: string, connections: number): string =>
  `${label}: details shown below the diagram, ${connections} ${connections === 1 ? "connection" : "connections"}.`;
export const architectureAnnounceClose = (label: string): string => `${label}: details closed.`;
export const architectureAnnounceStep = (
  index: number,
  total: number,
  label: string,
  detail: string
): string => `${architectureStepStatus(index, total)}: ${label}. ${detail}`;
export const ARCHITECTURE_ANNOUNCE_ALL = "Showing the whole diagram.";

export const ARCHITECTURE_TEXT_SUMMARY = "Text version: components and connections";
export const ARCHITECTURE_TEXT_COMPONENTS = "Components";
export const ARCHITECTURE_TEXT_CONNECTIONS = "Connections";
export const ARCHITECTURE_TEXT_BOUNDARIES = "Boundaries";
export const ARCHITECTURE_TEXT_SEQUENCE = "Sequence";
export const ARCHITECTURE_TEXT_BOTH_WAYS = "both ways";

export const ARCHITECTURE_TEXT_TO = "to";
export const ARCHITECTURE_LEGEND_LABEL = "Legend";

export const ARCHITECTURE_LEGEND_EDGES: Record<ArchitectureEdgeKind, string> = {
  request: "Request",
  data: "Data",
  dependency: "Depends on",
  event: "Async job or event",
  impact: "Change affects",
};

/** A drawing of a former employer's system must never read as a leak of the real one. */
export const ARCHITECTURE_NOTE_EMPLOYER =
  "Illustrative architecture, not a verified representation of a former employer's internal systems.";

/** Under diagrams of my own products: simplified, and nothing a reader could use against them. */
export const ARCHITECTURE_NOTE_INDEPENDENT =
  "Illustrative and sanitized: drawn from the case study's description of the system, simplified, with no internal names, hosts or policies.";
