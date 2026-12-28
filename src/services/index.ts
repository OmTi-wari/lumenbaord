import { mockServices } from "./mock";
import type { Services } from "./types";

/** The one place that decides which implementation the app uses. */
export const services: Services = mockServices;

export * from "./types";
