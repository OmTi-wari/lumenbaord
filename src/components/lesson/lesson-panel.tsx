import { Link } from "@tanstack/react-router";

import { Typeset } from "@/components/board/typeset";
import { Conversation } from "@/components/lesson/conversation";
import { StepComposer } from "@/components/lesson/step-composer";
import { StepStatusLabel } from "@/components/lesson/step-status";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { LessonController } from "@/hooks/use-lesson";
import type { PinnedClip } from "@/lib/board/schema";
import { nextSamples, recapOf, verifiedLines } from "@/lib/lesson/progress";
import { helpLevelSchema, type HelpLevel } from "@/lib/lesson/schema";
import type { LessonScript } from "@/services";

const levels: { id: HelpLevel; name: string; meaning: string; action: string }[] = [
  { id: "strict", name: "Strict Socratic", meaning: "Questions only", action: "Ask me a question" },
  {
    id: "copilot",
    name: "Co-Pilot",
    meaning: "A hint or part of a step",
    action: "Give me a hint",
  },
  {
    id: "worked",
    name: "Worked Demo",
    meaning: "The steps worked out",
    action: "Show the worked steps",
  },
];

interface LessonPanelProps {
  boardId: string;
  lesson: LessonScript;
  controller: LessonController;
  onOpenStep: (objectId: string) => void;
  onPin: (clip: PinnedClip["content"]) => void;
  /** Lets the board come forward so the tutor's marks can be seen. */
  onTutorStart: () => void;
}

export function LessonPanel(props: LessonPanelProps) {
  const { boardId, lesson, controller, onOpenStep, onPin, onTutorStart } = props;
  const level = levels.find((item) => item.id === controller.help) ?? levels[0];
  const started = verifiedLines(controller.checks).length > 0;
  const recap = recapOf(
    { help: controller.help, clockMs: 0, transcript: [], checks: controller.checks },
    lesson.lines,
  );

  return (
    <div className="space-y-6">
      <StepComposer
        draft={controller.draft}
        samples={nextSamples(lesson.lines, controller.checks)}
        unclearSample={started ? null : lesson.unclearSample}
        onDraft={controller.setDraft}
        onSubmit={() => {
          onTutorStart();
          controller.submit();
        }}
      />

      {controller.steps.length > 0 && (
        <section aria-labelledby="checks-heading">
          <h2 id="checks-heading" className="text-sm font-semibold">
            Your steps
          </h2>
          <ul className="mt-1 divide-y">
            {controller.steps.map((step) => (
              <li key={step.objectId}>
                <button
                  type="button"
                  onClick={() => onOpenStep(step.objectId)}
                  className="w-full cursor-pointer rounded-sm py-2.5 text-left text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span className="flex flex-wrap items-center justify-between gap-x-2">
                    <span className="min-w-0 overflow-x-auto text-base">
                      <Typeset latex={step.latex} />
                    </span>
                    <StepStatusLabel status={step.status} />
                  </span>
                  {step.result && <span className="mt-1 block">{step.result.message}</span>}
                </button>
              </li>
            ))}
          </ul>
          {recap && (
            <Button asChild variant="outline" size="lg" className="mt-2 w-full">
              <Link to="/lesson/$id/recap" params={{ id: boardId }}>
                See the recap
              </Link>
            </Button>
          )}
        </section>
      )}

      <section aria-labelledby="help-heading">
        <h2 id="help-heading" className="text-sm font-semibold">
          How much help
        </h2>
        <RadioGroup
          aria-labelledby="help-heading"
          value={controller.help}
          onValueChange={(value) => {
            const next = helpLevelSchema.safeParse(value);
            if (next.success) controller.setHelp(next.data);
          }}
          className="mt-1 gap-0"
        >
          {levels.map((item) => (
            <div key={item.id} className="flex min-h-11 items-center gap-3">
              <RadioGroupItem value={item.id} id={`help-${item.id}`} />
              <Label htmlFor={`help-${item.id}`} className="flex-1 cursor-pointer py-1.5">
                <span className="block">{item.name}</span>
                <span className="mt-1 block text-xs font-normal text-muted-foreground">
                  {item.meaning}
                </span>
              </Label>
            </div>
          ))}
        </RadioGroup>
        <Button
          variant="secondary"
          size="lg"
          className="mt-2 w-full"
          onClick={() => {
            onTutorStart();
            controller.askForHelp();
          }}
        >
          {level?.action}
        </Button>
      </section>

      <Conversation transcript={controller.transcript} onReply={controller.reply} onPin={onPin} />
    </div>
  );
}
