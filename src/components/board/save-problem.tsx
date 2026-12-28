import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

interface SaveProblemProps {
  conflict: boolean;
  onRetry: () => void;
  onReload: () => void;
  onExport: () => void;
}

export function SaveProblem({ conflict, onRetry, onReload, onExport }: SaveProblemProps) {
  return (
    <div
      role="alert"
      className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-destructive bg-card px-4 py-2 text-sm"
    >
      <TriangleAlert className="size-4 shrink-0 text-destructive" aria-hidden="true" />
      <p className="min-w-0 flex-1 basis-60">
        {conflict
          ? "This board changed in another tab. Export your copy before you load the newer one."
          : "Your latest changes aren’t saved. This browser may be out of space or blocking storage."}
      </p>
      <div className="flex gap-2">
        <Button className="h-11" onClick={conflict ? onReload : onRetry}>
          {conflict ? "Load newer board" : "Try again"}
        </Button>
        <Button variant="outline" className="h-11" onClick={onExport}>
          Export a copy
        </Button>
      </div>
    </div>
  );
}
