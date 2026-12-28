import { cn } from "@/lib/utils";
import type { SuggestedProblem } from "@/services";

interface SuggestedProblemCardProps {
  problem: SuggestedProblem;
  onSelect: () => void;
}

export function SuggestedProblemCard({ problem, onSelect }: SuggestedProblemCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex w-full cursor-pointer flex-col gap-4 rounded-xl border border-input bg-card p-4 text-left transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5"
    >
      <span className="text-sm font-medium text-muted-foreground">
        Try an example: {problem.topic}
      </span>
      <span className="font-board text-lg leading-snug">{problem.question}</span>
      <span
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3"
        aria-hidden="true"
      >
        <span className="space-y-1.5">
          {Array.from({ length: problem.picture.groups }, (_, group) => (
            <span key={group} className="flex gap-1 text-center text-sm font-medium">
              {problem.picture.parts.map((part, index) => (
                <span
                  key={part}
                  className={cn(
                    "rounded-xs py-1",
                    index === 0 ? "flex-2 bg-secondary" : "flex-1 bg-lumen text-lumen-foreground",
                  )}
                >
                  {part}
                </span>
              ))}
            </span>
          ))}
        </span>
        <span className="font-board text-xl">= {problem.picture.total}</span>
      </span>
      <span className="text-sm font-semibold underline decoration-lumen decoration-3 underline-offset-4 group-hover:decoration-primary">
        Use this question
      </span>
    </button>
  );
}
