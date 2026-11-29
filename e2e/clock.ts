export const E2E_SERVER_NOW = "2026-10-28T16:00:00.000Z";

export const e2eServerNow = (): Date => new Date(process.env.E2E_NOW ?? E2E_SERVER_NOW);
