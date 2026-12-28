import { createConnectedServices } from "./connected";
import { mockServices } from "./mock";
import type { Services } from "./types";

const mockMode =
  import.meta.env.MODE === "test" || import.meta.env["VITE_LUMENBOARD_SERVICES"] === "mock";

if (import.meta.env.PROD && (mockMode || import.meta.env["VITE_LUMENBOARD_DEMO"] === "1")) {
  throw new Error("Demo adapters cannot be enabled in production.");
}

/** The one place that decides which implementation the app uses. */
export const services: Services = mockMode
  ? mockServices
  : createConnectedServices({ production: import.meta.env.PROD });

export * from "./types";
export { currentStorageKey } from "./connected";
