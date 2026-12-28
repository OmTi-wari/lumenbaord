/** The names of the demo states. Their data lives in `src/fixtures/scenarios.ts`. */
export const SCENARIO_IDS = [
  "guest",
  "new",
  "returning",
  "expired",
  "offline",
  "timeout",
  "low-minutes",
  "no-minutes",
  "save-failure",
] as const;

export type ScenarioId = (typeof SCENARIO_IDS)[number];
