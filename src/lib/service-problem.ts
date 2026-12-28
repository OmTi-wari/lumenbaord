import { ServiceError } from "@/services/types";

export interface ServiceProblem {
  /** What went wrong, without a full stop, so a page can add what it means there. */
  reason: string;
  next: "retry" | "sign-in" | "pricing";
}

/** Puts a service failure into words. Anything unexpected reads as a request that can be retried. */
export function problemOf(error: unknown): ServiceProblem {
  const code = error instanceof ServiceError ? error.code : null;
  if (code === "offline") return { reason: "You’re offline", next: "retry" };
  if (code === "timeout") return { reason: "That took too long", next: "retry" };
  if (code === "signed-out") return { reason: "Your demo sign-in expired", next: "sign-in" };
  if (code === "no-minutes") {
    return { reason: "You have no tutoring minutes left", next: "pricing" };
  }
  return { reason: "Something went wrong", next: "retry" };
}
