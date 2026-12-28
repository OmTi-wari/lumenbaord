import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { BoardMessage } from "@/components/board/board-message";
import { Typeset } from "@/components/board/typeset";
import { CheckDetail } from "@/components/lesson/check-detail";
import { StepStatusLabel } from "@/components/lesson/step-status";
import { Button } from "@/components/ui/button";
import { useServiceQuery } from "@/hooks/use-service-query";
import { useDemoState } from "@/lib/demo-store";
import { recapOf } from "@/lib/lesson/progress";
import { emptyLesson } from "@/lib/lesson/schema";
import { services } from "@/services";

const title = "Lesson recap | LumenBoard";
const description = "The step you corrected, the rule behind it and one more problem to try.";

export const Route = createFileRoute("/lesson/$id/recap")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RecapPage,
});

function RecapPage() {
  const { id } = Route.useParams();
  const record = useDemoState().lessons[id] ?? emptyLesson;
  const { data: board, isPending } = useServiceQuery(["board", id], () => services.boards.get(id));
  const { data: session, isPending: sessionPending } = useServiceQuery(["tutoring", id], () =>
    services.tutoring.open(id),
  );

  if (isPending || sessionPending) return <BoardMessage title="Opening your recap…" />;
  if (!board) {
    return (
      <BoardMessage
        title="This lesson isn’t here"
        detail="Demo lessons live only in the browser that created them, until the demo is reset."
      />
    );
  }

  const lesson = session?.lesson;
  const recap = lesson ? recapOf(record, lesson.lines) : null;
  const backToBoard = (
    <Button asChild size="lg" variant={recap ? "outline" : "default"}>
      <Link to="/board/$id" params={{ id }}>
        Back to the board
      </Link>
    </Button>
  );

  if (!lesson || !recap) {
    return (
      <BoardMessage
        title="Nothing to recap yet"
        detail="A recap appears once one of your steps in the example lesson is verified."
      >
        {backToBoard}
      </BoardMessage>
    );
  }

  const { mistake, corrected, solved } = recap;
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 lg:py-14">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {mistake ? "The step you corrected" : "The step you got right"}
      </h1>
      <p className="mt-3 text-muted-foreground">
        From <Typeset latex={lesson.start} />
      </p>

      <div className="board-surface mt-6 grid items-center gap-4 rounded-xl border border-input bg-card p-5 sm:grid-flow-col sm:justify-start sm:gap-8 sm:p-8">
        {mistake && (
          <>
            <div>
              <p className="text-2xl sm:text-3xl">
                <Typeset latex={mistake.latex} />
              </p>
              <p className="mt-2">
                <StepStatusLabel status={mistake.result.status} />
              </p>
            </div>
            <ArrowRight className="size-6 rotate-90 sm:rotate-0" aria-label="became" />
          </>
        )}
        <div>
          <p className="text-2xl sm:text-3xl">
            <Typeset latex={corrected.latex} />
          </p>
          <p className="mt-2">
            <StepStatusLabel status={corrected.result.status} />
          </p>
        </div>
      </div>

      {corrected.result.detail && (
        <div className="mt-6">
          <CheckDetail detail={corrected.result.detail} />
        </div>
      )}
      <p className="mt-6">
        {solved
          ? "You carried on to the answer, x = 4."
          : "You haven’t solved for x yet. You can carry on from this step on the board."}
      </p>

      <div className="mt-8 flex flex-wrap gap-2">
        <Button asChild size="lg">
          <Link to="/review/$id" params={{ id: lesson.reviewId }}>
            Try another
          </Link>
        </Button>
        {backToBoard}
      </div>
    </main>
  );
}
