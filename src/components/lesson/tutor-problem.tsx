import { Link } from "@tanstack/react-router";
import { CircleAlert, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ServiceProblem } from "@/lib/service-problem";

interface TutorProblemProps {
  boardId: string;
  problem: ServiceProblem;
  onRetry: () => void;
  onDismiss: () => void;
}

/** Shown on the board itself, so it is seen even while the lesson panel is closed. */
export function TutorProblem({ boardId, problem, onRetry, onDismiss }: TutorProblemProps) {
  return (
    <div
      role="alert"
      className="flex max-w-[min(36rem,calc(100%-1.5rem))] flex-wrap items-center gap-x-2 rounded-lg border border-input bg-card py-1 pr-1 pl-3 text-sm shadow-md"
    >
      <CircleAlert className="size-4 shrink-0 text-caution" aria-hidden="true" />
      <p className="min-w-0 flex-1 basis-48 py-1">
        {problem.reason}, so the tutor can’t answer. Your work is still here.
      </p>
      <div className="ml-auto flex items-center">
        {problem.next === "retry" && (
          <Button className="h-11" onClick={onRetry}>
            Try again
          </Button>
        )}
        {problem.next === "sign-in" && (
          <Button asChild className="h-11">
            <Link to="/sign-in" search={{ board: boardId }}>
              Sign in again
            </Link>
          </Button>
        )}
        {problem.next === "pricing" && (
          <Button asChild className="h-11">
            <Link to="/pricing">See pricing</Link>
          </Button>
        )}
        <Button variant="ghost" className="size-11 p-0" aria-label="Dismiss" onClick={onDismiss}>
          <X aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
