import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Paperclip, PenLine } from "lucide-react";
import { useRef, useState, type ChangeEvent, type RefObject } from "react";
import { toast } from "sonner";

import { ModeSwitch } from "@/components/mode-switch";
import { PreviewLabel } from "@/components/preview-label";
import { SourceChip } from "@/components/source-chip";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getDemoState, updateComposer, useDemoState } from "@/lib/demo-store";
import { learningModes } from "@/lib/modes";
import { services, type Board } from "@/services";

interface QuestionComposerProps {
  labelledBy: string;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

export function QuestionComposer({ labelledBy, textareaRef }: QuestionComposerProps) {
  const { composer } = useDemoState();
  const navigate = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [showError, setShowError] = useState(false);
  const [opening, setOpening] = useState(false);
  const missingQuestion = showError && !composer.question.trim();

  const openBoard = async (create: () => Promise<Board>) => {
    if (opening) return;
    setOpening(true);
    try {
      const board = await create();
      await navigate({ to: "/board/$id", params: { id: board.id } });
    } catch {
      toast.error("The board didn’t open. Your question is still here; please try again.");
    } finally {
      setOpening(false);
    }
  };

  const startLesson = () => {
    if (!composer.question.trim()) {
      setShowError(true);
      textareaRef.current?.focus();
      return;
    }
    void openBoard(() => services.boards.createFromQuestion(composer));
  };

  const addFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const added = await Promise.all(files.map((file) => services.sources.attach(file)));
    updateComposer({ sources: [...getDemoState().composer.sources, ...added] });
  };

  return (
    <form
      className="overflow-hidden rounded-xl border border-input bg-card shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        startLesson();
      }}
    >
      <ModeSwitch value={composer.mode} onChange={(mode) => updateComposer({ mode })} />
      <Textarea
        ref={textareaRef}
        aria-labelledby={labelledBy}
        aria-invalid={missingQuestion}
        aria-describedby={missingQuestion ? "question-error" : undefined}
        value={composer.question}
        placeholder={learningModes.find((mode) => mode.id === composer.mode)?.placeholder}
        onChange={(event) => updateComposer({ question: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            startLesson();
          }
        }}
        className="min-h-32 resize-y rounded-none border-0 px-4 py-4 text-lg shadow-none focus-visible:ring-2 focus-visible:ring-inset sm:min-h-40 sm:px-6 md:text-lg"
      />
      {missingQuestion && (
        <p id="question-error" role="alert" className="px-4 pb-3 text-sm text-destructive sm:px-6">
          Write a question first, or open a blank board.
        </p>
      )}
      {composer.sources.length > 0 && (
        <div className="space-y-2 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap gap-2">
            {composer.sources.map((source) => (
              <SourceChip
                key={source.id}
                source={source}
                onRemove={() =>
                  updateComposer({
                    sources: composer.sources.filter((item) => item.id !== source.id),
                  })
                }
              />
            ))}
          </div>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <PreviewLabel /> Only the file name is kept. Its contents aren’t read yet.
          </p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2 border-t p-2 sm:flex sm:items-center">
        <input
          ref={fileInput}
          type="file"
          multiple
          accept=".pdf,.txt,.md,.docx,image/*"
          onChange={addFiles}
          className="hidden"
          aria-label="Choose files"
        />
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="px-3"
          onClick={() => fileInput.current?.click()}
        >
          <Paperclip aria-hidden="true" />
          Add file
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          className="px-3"
          disabled={opening}
          onClick={() => void openBoard(services.boards.createBlank)}
        >
          <PenLine aria-hidden="true" />
          Open blank board
        </Button>
        <Button
          type="submit"
          size="lg"
          className="col-span-2 text-base sm:ml-auto"
          disabled={opening}
        >
          Start lesson
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
