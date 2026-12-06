import { resolve } from "path";

import { defineConfig, devices } from "@playwright/test";

import { E2E_SERVER_NOW } from "./e2e/clock";

const PORT = Number(process.env.E2E_PORT ?? 3456);
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  workers: CI ? 4 : undefined,
  reporter: CI ? [["list"], ["github"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    ...devices["Desktop Chrome"],
    // The site follows the system theme and Playwright emulates a light system by default.
    // Suites pin the reference dark theme; e2e/theme.e2e.ts covers light and system.
    colorScheme: "dark",
    locale: "en-US",
    timezoneId: "UTC",
  },
  webServer: {
    command: `pnpm start -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !CI,
    timeout: 120_000,
    env: {
      E2E_NOW: process.env.E2E_NOW ?? E2E_SERVER_NOW,
      NODE_OPTIONS: [
        process.env.NODE_OPTIONS,
        `--require=${JSON.stringify(resolve("e2e/fixed-clock.cjs"))}`,
      ]
        .filter(Boolean)
        .join(" "),
    },
  },
});
