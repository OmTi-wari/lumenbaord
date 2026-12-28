import { Pin } from "lucide-react";
import type { ReactNode } from "react";

import { LessonTranscript } from "@/components/board/lesson-transcript";
import { SourcePages } from "@/components/lesson/source-pages";
import { PreviewLabel } from "@/components/preview-label";
import { SourceChip } from "@/components/source-chip";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { BoardDoc, PinnedClip } from "@/lib/board/schema";
import { boardSteps } from "@/lib/board/steps";
import { cn } from "@/lib/utils";
import type { Board, Source } from "@/services";

interface BoardRailProps {
  board: Board;
  doc: BoardDoc;
  /** The scripted lesson, on boards that have one. */
  lessonPanel: ReactNode;
  lessonSource: Source | null;
  onShow: (objectId: string) => void;
  onPin: (clip: PinnedClip["content"]) => void;
}

export function BoardRail({
  board,
  doc,
  lessonPanel,
  lessonSource,
  onShow,
  onPin,
}: BoardRailProps) {
  const steps = boardSteps(doc);
  return (
    <Tabs defaultValue="transcript" className="flex h-full min-h-0 flex-col">
      <TabsList className="m-3 grid h-11 shrink-0 grid-cols-2">
        <TabsTrigger value="transcript" className="h-9">
          Transcript
        </TabsTrigger>
        <TabsTrigger value="source" className="h-9">
          Source
        </TabsTrigger>
      </TabsList>
      <TabsContent
        value="transcript"
        className="mt-0 min-h-0 flex-1 space-y-6 overflow-y-auto px-4 pb-6"
      >
        {lessonPanel}
        <section aria-labelledby="steps-heading">
          <h2 id="steps-heading" className="text-sm font-semibold">
            Steps on the board
          </h2>
          {steps.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Nothing yet. Each mark you make is listed here in words.
            </p>
          ) : (
            <ol className="mt-1 divide-y">
              {steps.map((step, index) => (
                <li key={step.id}>
                  <button
                    type="button"
                    onClick={() => onShow(step.targetId)}
                    className="grid w-full cursor-pointer grid-cols-[1.25rem_minmax(0,1fr)] gap-2 rounded-sm py-2.5 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <span className="text-muted-foreground tabular-nums">{index + 1}</span>
                    <span className="wrap-anywhere">
                      <span
                        className={cn("font-semibold", step.author === "tutor" && "text-tutor")}
                      >
                        {step.author === "tutor" ? "Tutor" : "You"}
                      </span>{" "}
                      {step.text}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
        {!lessonPanel && <LessonTranscript boardId={board.id} onPin={onPin} />}
      </TabsContent>
      <TabsContent
        value="source"
        className="mt-0 min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-6 text-sm"
      >
        {lessonSource?.pages && (
          <SourcePages source={lessonSource} pages={lessonSource.pages} onPin={onPin} />
        )}
        {board.sources.length === 0 && !lessonSource ? (
          <p className="text-muted-foreground">
            No files on this board. You can add them next to your question before you start.
          </p>
        ) : (
          board.sources.map((source) => (
            <section key={source.id} className="space-y-3 border-b pb-4" aria-label={source.name}>
              <SourceChip source={source} />
              {source.excerpt ? (
                <blockquote>{source.excerpt}</blockquote>
              ) : (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <PreviewLabel /> File contents aren’t read yet.
                </p>
              )}
              <Button
                variant="outline"
                size="lg"
                onClick={() =>
                  onPin({
                    origin: "source",
                    label: source.excerpt ? source.name : "Source file",
                    quote: source.excerpt ?? source.name,
                  })
                }
              >
                <Pin aria-hidden="true" />
                Pin to board
              </Button>
            </section>
          ))
        )}
      </TabsContent>
    </Tabs>
  );
}
