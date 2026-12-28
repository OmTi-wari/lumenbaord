import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, UserRound, WifiOff } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

import { Notice } from "@/components/notice";
import { QuestionComposer } from "@/components/question-composer";
import { SuggestedProblemCard } from "@/components/suggested-problem-card";
import { Button } from "@/components/ui/button";
import { useServiceQuery } from "@/hooks/use-service-query";
import { getDemoState, updateComposer } from "@/lib/demo-store";
import { services } from "@/services";

const title = "LumenBoard: work through any question on a board";
const description =
  "Ask about a topic you want to understand and open it on a board. No account needed to start.";

export const Route = createFileRoute("/")({
  loader: () => services.courses.getSuggestedProblem(),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StartPage,
});

function StartPage() {
  const problem = Route.useLoaderData();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { data: connection } = useServiceQuery(["connection"], services.connection.get);
  const { data: session } = useServiceQuery(["session"], services.identity.getSession);
  const { data: usage } = useServiceQuery(["usage"], services.usage.get);
  const { data: resumable } = useServiceQuery(["resumable"], services.boards.getResumable);

  const selectExample = () => {
    const previous = getDemoState().composer;
    updateComposer({ question: problem.question, mode: problem.mode });
    textareaRef.current?.focus();
    if (previous.question.trim() && previous.question !== problem.question) {
      toast("Your question was replaced by the example.", {
        action: {
          label: "Undo",
          onClick: () => updateComposer({ question: previous.question, mode: previous.mode }),
        },
      });
    }
  };

  return (
    <main className="board-surface flex-1">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-16">
        <h1
          id="question-label"
          className="text-[1.75rem] leading-tight font-semibold tracking-tight text-balance sm:text-5xl"
        >
          What are you working on?
        </h1>
        <div className="mt-4 grid items-start gap-6 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-8">
          <div className="min-w-0 space-y-3">
            {connection === "offline" && (
              <Notice icon={WifiOff}>
                You’re offline. You can still open a board; it stays in this browser.
              </Notice>
            )}
            {session?.kind === "expired" && (
              <Notice
                icon={UserRound}
                action={
                  <Link to="/sign-in" className="py-1 font-semibold underline underline-offset-4">
                    Sign in again
                  </Link>
                }
              >
                {session.displayName}, your demo sign-in expired. Boards in this browser still open.
              </Notice>
            )}
            {usage?.isLow && (
              <Notice
                icon={Clock}
                action={
                  <Link to="/pricing" className="py-1 font-semibold underline underline-offset-4">
                    See pricing
                  </Link>
                }
              >
                {usage.minutesRemaining
                  ? `${usage.minutesRemaining} tutoring minutes left.`
                  : "No tutoring minutes left. You can still use your boards and check steps."}
              </Notice>
            )}
            <QuestionComposer labelledBy="question-label" textareaRef={textareaRef} />
            {resumable && (
              <Link
                to="/board/$id"
                params={{ id: resumable.id }}
                className="flex min-h-14 items-center gap-3 rounded-lg border border-input bg-card px-4 py-3 text-sm hover:border-primary focus-visible:outline-2 focus-visible:outline-ring"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">Continue your last board</span>
                  <span className="block truncate text-muted-foreground">
                    {resumable.question || "Blank board"}
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </Link>
            )}
            {resumable && (
              <Button asChild variant="link" className="h-11 px-1">
                <Link to="/boards">Find another board</Link>
              </Button>
            )}
          </div>
          <SuggestedProblemCard problem={problem} onSelect={selectExample} />
        </div>
      </div>
    </main>
  );
}
