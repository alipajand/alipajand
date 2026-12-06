/**
 * Example content shared by the playground's previews and its generated code, so the two never
 * disagree. The records are made up for the examples; none of them describes real usage.
 */

export const EXAMPLE_TIME_ZONES = [
  { value: "america-toronto", label: "Eastern (Toronto)" },
  { value: "europe-london", label: "London" },
  { value: "asia-tokyo", label: "Tokyo" },
] as const;

export const EXAMPLE_DIGEST_OPTIONS = [
  { value: "daily", label: "Daily", description: "One summary each morning" },
  { value: "weekly", label: "Weekly", description: "Mondays at 9:00" },
  { value: "never", label: "Never" },
] as const;

export const EXAMPLE_SEGMENTS = [
  { value: "list", label: "List" },
  { value: "board", label: "Board" },
  { value: "table", label: "Table" },
] as const;

export const EXAMPLE_TABS = [
  { value: "overview", label: "Overview", text: "What the project does and who owns it." },
  { value: "activity", label: "Activity", text: "Recent changes, newest first." },
  { value: "settings", label: "Settings", text: "Access, notifications and danger zone." },
] as const;

export interface ExampleService {
  name: string;
  owner: string;
  builds: number;
  updated: string;
}

export const EXAMPLE_SERVICES: readonly ExampleService[] = [
  { name: "web-app", owner: "Product", builds: 128, updated: "2026-03-14" },
  { name: "billing-api", owner: "Payments", builds: 64, updated: "2026-02-02" },
  { name: "search-indexer", owner: "Platform", builds: 9, updated: "2026-03-01" },
  { name: "docs-site", owner: "Product", builds: 31, updated: "2026-01-20" },
  { name: "worker", owner: "Platform", builds: 87, updated: "2026-03-09" },
];

export const EXAMPLE_SERVICE_COLUMNS = [
  { key: "name", header: "Service", sortable: true },
  { key: "owner", header: "Owner", sortable: true },
  { key: "builds", header: "Builds", align: "end", sortable: true },
  { key: "updated", header: "Updated", align: "end", sortable: true },
] as const;

export interface ExampleDeploy {
  id: string;
  service: string;
  environment: "production" | "staging" | "preview";
  duration: number;
  status: "passed" | "failed";
}

const ENVIRONMENTS = ["production", "staging", "preview"] as const;

/** 24 made-up deploys, generated the same way on every render so server and client agree. */
export const EXAMPLE_DEPLOYS: readonly ExampleDeploy[] = Array.from({ length: 24 }, (_, index) => ({
  id: `deploy-${String(index + 1).padStart(2, "0")}`,
  service: EXAMPLE_SERVICES[index % EXAMPLE_SERVICES.length].name,
  environment: ENVIRONMENTS[index % ENVIRONMENTS.length],
  duration: 40 + ((index * 37) % 180),
  status: index % 7 === 3 ? "failed" : "passed",
}));
