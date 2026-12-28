import { CircleHelp } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const topics: { title: string; intro: string; rows: [string, string][] }[] = [
  {
    title: "Keyboard shortcuts",
    intro: "These work while the board or its tools have focus.",
    rows: [
      ["V, P, E, H", "Select, pen, eraser, pan"],
      ["Q", "Add an equation"],
      ["N", "Add a note"],
      ["Arrow keys", "Move the pen, the selected object or the board. Hold Shift to go further"],
      ["Space", "Put the pen down or lift it, or erase at the crosshair"],
      ["[ and ]", "Select the previous or next object"],
      ["Enter", "Edit the selected object"],
      ["Delete", "Remove the selected object"],
      ["Ctrl or ⌘ Z", "Undo your last step. Add Shift to redo"],
      ["Esc", "Stop the tutor"],
      ["+, − and 0", "Zoom in, zoom out, fit"],
    ],
  },
  {
    title: "Mouse, touch and stylus",
    intro: "Every way of drawing works on the same board.",
    rows: [
      ["Scroll", "Move around. Hold Ctrl or ⌘ to zoom"],
      ["Two fingers", "Pinch to zoom, or drag to move"],
      ["Stylus", "Press harder for a wider line. Your fingers then move the board"],
      ["Double-click", "With Select, add a note or edit an object"],
      ["Eraser", "Drag over strokes, or tap any object of yours"],
    ],
  },
  {
    title: "Saving and undo",
    intro: "Your board stays in this browser. It isn’t sent anywhere.",
    rows: [
      ["On this device", "Your latest change is stored in this browser"],
      ["Not saved", "This browser couldn’t store it. Try again or export a copy"],
      ["Undo", "Takes back your own steps. Tutor marks stay"],
      ["Replay", "Shows the board being built up. Marks you erased aren’t included"],
      ["Reloading", "Keeps the board, but starts a new undo history"],
    ],
  },
];

export function HelpMenu() {
  const [topic, setTopic] = useState<(typeof topics)[number] | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={trigger}
            variant="ghost"
            className="h-11 min-w-11 px-2 sm:px-3"
            aria-label="Help"
          >
            <CircleHelp aria-hidden="true" />
            <span className="hidden sm:inline">Help</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {topics.map((item) => (
            <DropdownMenuItem
              key={item.title}
              className="min-h-11 px-3"
              onSelect={() => setTopic(item)}
            >
              {item.title}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={topic !== null} onOpenChange={(open) => !open && setTopic(null)}>
        <DialogContent
          className="max-h-dvh overflow-y-auto"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
        >
          <DialogHeader className="text-left">
            <DialogTitle>{topic?.title}</DialogTitle>
            <DialogDescription>{topic?.intro}</DialogDescription>
          </DialogHeader>
          <dl className="divide-y text-sm">
            {topic?.rows.map(([term, meaning]) => (
              <div key={term} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2">
                <dt className="font-semibold">{term}</dt>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </DialogContent>
      </Dialog>
    </>
  );
}
