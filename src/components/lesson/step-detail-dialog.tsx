import { Typeset } from "@/components/board/typeset";
import { CheckDetail } from "@/components/lesson/check-detail";
import { StepStatusLabel } from "@/components/lesson/step-status";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { LessonStep } from "@/hooks/use-lesson";

interface StepDetailDialogProps {
  step: LessonStep | undefined;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
  onCheck: (objectId: string) => void;
}

export function StepDetailDialog({
  step,
  onClose,
  onCloseAutoFocus,
  onCheck,
}: StepDetailDialogProps) {
  const detail = step?.result?.detail;
  return (
    <Dialog open={step !== undefined} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-h-dvh grid-cols-[minmax(0,1fr)] overflow-y-auto"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        {step && (
          <>
            <DialogHeader className="space-y-3 text-left">
              <DialogTitle>Step detail</DialogTitle>
              <StepStatusLabel status={step.status} />
              <DialogDescription>
                {step.status === "checking"
                  ? "This line is being checked."
                  : (step.result?.message ?? "This line hasn’t been checked.")}
              </DialogDescription>
            </DialogHeader>
            {detail ? (
              <CheckDetail detail={detail} />
            ) : (
              <p className="overflow-x-auto rounded-md border bg-card p-3 text-lg">
                <Typeset latex={step.latex} />
              </p>
            )}
            {step.status === "unverified" && (
              <Button size="lg" onClick={() => onCheck(step.objectId)}>
                Check step
              </Button>
            )}
            <p className="text-xs text-muted-foreground">
              This demo compares your line with a short list of prepared steps.
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
