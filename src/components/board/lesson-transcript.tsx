import { useNavigate } from "@tanstack/react-router";
import { LoaderCircle, Pin, TimerOff, WifiOff } from "lucide-react";

import { PreviewLabel } from "@/components/preview-label";
import { Button } from "@/components/ui/button";
import { useServiceQuery } from "@/hooks/use-service-query";
import type { PinnedClip } from "@/lib/board/schema";
import { ServiceError, services } from "@/services";

interface LessonTranscriptProps {
  boardId: string;
  onPin: (clip: PinnedClip["content"]) => void;
}

export function LessonTranscript({ boardId, onPin }: LessonTranscriptProps) {
  const { data, error, isFetching, refetch } = useServiceQuery(["tutoring", boardId], () =>
    services.tutoring.open(boardId),
  );
  const navigate = useNavigate();
  const openExample = async () => {
    const { question, mode } = await services.courses.getSuggestedProblem();
    const board = await services.boards.createFromQuestion({ question, mode, sources: [] });
    await navigate({ to: "/board/$id", params: { id: board.id } });
  };
  const offline = error instanceof ServiceError && error.code === "offline";
  const ErrorIcon = offline ? WifiOff : TimerOff;

  return (
    <section aria-labelledby="lesson-heading" aria-live="polite">
      <h2
        id="lesson-heading"
        className="flex items-center justify-between gap-2 text-sm font-semibold"
      >
        Lesson
        {data && <PreviewLabel />}
      </h2>
      {isFetching ? (
        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Opening your lesson…
        </p>
      ) : error ? (
        <div className="mt-2 space-y-3 text-sm">
          <p className="flex gap-2">
            <ErrorIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {offline
              ? "You’re offline, so the lesson can’t open. You can keep working on the board."
              : "The lesson took too long to open. You can keep working on the board."}
          </p>
          <Button size="lg" onClick={() => void refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <>
          <ul className="divide-y">
            {data?.transcript.map((line) => {
              const speaker = line.speaker === "tutor" ? "Tutor" : "You";
              return (
                <li key={line.id} className="flex gap-1 py-2 text-sm">
                  <p className="min-w-0 flex-1 py-1">
                    <span className="block font-semibold">{speaker}</span>
                    {line.text}
                  </p>
                  <Button
                    variant="ghost"
                    className="size-11 shrink-0 p-0"
                    aria-label={`Pin to board: ${line.text}`}
                    title="Pin to board"
                    onClick={() =>
                      onPin({ origin: "transcript", label: speaker, quote: line.text })
                    }
                  >
                    <Pin aria-hidden="true" />
                  </Button>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-sm text-muted-foreground">
            {data?.transcript.length
              ? "This is a sample conversation. Live tutoring isn’t available in this demo yet."
              : "Guided steps aren’t available for this question yet. You can work on the board yourself."}
          </p>
          <p className="mt-4 text-sm">There’s a scripted lesson for one example problem.</p>
          <Button variant="outline" size="lg" className="mt-2" onClick={() => void openExample()}>
            Open the example lesson
          </Button>
        </>
      )}
    </section>
  );
}
