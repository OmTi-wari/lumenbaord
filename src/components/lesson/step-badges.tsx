import { StepStatusLabel } from "@/components/lesson/step-status";
import type { LessonStep } from "@/hooks/use-lesson";
import { boardToScreen, type MeasureObject, type Size } from "@/lib/board/geometry";
import { latexToText } from "@/lib/board/steps";
import type { BoardDoc, Viewport } from "@/lib/board/schema";

interface StepBadgesProps {
  steps: LessonStep[];
  doc: BoardDoc;
  viewport: Viewport;
  size: Size;
  measure: MeasureObject;
  onOpen: (objectId: string) => void;
}

/** Puts each line's check state under it on the board. */
export function StepBadges({ steps, doc, viewport, size, measure, onOpen }: StepBadgesProps) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {steps.map((step) => {
        const object = doc.objects.find((item) => item.id === step.objectId);
        if (!object) return null;
        const corner = { x: object.x + 2, y: object.y + measure(object).height };
        const at = boardToScreen(corner, viewport, size);
        return (
          <button
            key={step.objectId}
            type="button"
            onClick={() => onOpen(step.objectId)}
            aria-label={`Step detail for ${latexToText(step.latex)}`}
            className="pointer-events-auto absolute flex h-6 cursor-pointer items-center rounded-full border border-input bg-card px-2 after:absolute after:-inset-x-1 after:-inset-y-2 hover:border-primary focus-visible:outline-2 focus-visible:outline-ring"
            style={{ left: at.x, top: at.y + 4 }}
          >
            <StepStatusLabel status={step.status} />
          </button>
        );
      })}
    </div>
  );
}
