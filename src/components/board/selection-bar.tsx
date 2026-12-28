import { BadgeCheck, BringToFront, PencilLine, SendToBack, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { BoardObject } from "@/lib/board/schema";

interface SelectionBarProps {
  object: BoardObject;
  /** Given for lines the lesson can check. */
  onCheck?: (() => void) | undefined;
  onEdit: () => void;
  onRestack: (to: "front" | "back") => void;
  onDelete: () => void;
}

export function SelectionBar({ object, onCheck, onEdit, onRestack, onDelete }: SelectionBarProps) {
  if (object.author === "tutor") {
    return (
      <p className="rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-sm">
        Tutor mark. It stays in place.
      </p>
    );
  }
  const editable = object.kind !== "stroke" && object.kind !== "clip";
  return (
    <div
      role="toolbar"
      aria-label="Selected object"
      className="flex items-center rounded-lg border border-input bg-card shadow-sm"
    >
      {onCheck && (
        <Button variant="ghost" className="h-11 px-3" onClick={onCheck}>
          <BadgeCheck aria-hidden="true" />
          Check
        </Button>
      )}
      {editable && (
        <Button variant="ghost" className="h-11 px-3" onClick={onEdit}>
          <PencilLine aria-hidden="true" />
          Edit
        </Button>
      )}
      <Button
        variant="ghost"
        className="size-11 p-0"
        aria-label="Bring to front"
        title="Bring to front"
        onClick={() => onRestack("front")}
      >
        <BringToFront aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        className="size-11 p-0"
        aria-label="Send to back"
        title="Send to back"
        onClick={() => onRestack("back")}
      >
        <SendToBack aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        className="size-11 p-0"
        aria-label="Delete"
        title="Delete"
        onClick={onDelete}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  );
}
