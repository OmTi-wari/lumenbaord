import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import type { BoardDoc } from "@/lib/board/schema";
import { describeObject, latexToText } from "@/lib/board/steps";

interface ReplayBarProps {
  doc: BoardDoc;
  /** How many objects are shown. */
  position: number;
  onPosition: (position: number) => void;
  onJump: (position: number) => void;
  onBack: () => void;
}

export function ReplayBar({ doc, position, onPosition, onJump, onBack }: ReplayBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  // The Replay button is gone once this shows, so focus moves on to the slider.
  // The slider's handle stays hidden until it has been measured, hence the wait for a frame.
  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      bar.current?.querySelector<HTMLElement>('[role="slider"]')?.focus(),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  const total = doc.objects.length;
  const latest = doc.objects[position - 1];
  const equations = doc.objects.flatMap((object, index) =>
    object.kind === "math" ? [{ position: index + 1, object }] : [],
  );
  const atEquation = equations.some((item) => item.position === position);

  return (
    <div
      ref={bar}
      role="group"
      aria-label="Replay"
      className="w-[min(40rem,calc(100%-1.5rem))] space-y-3 rounded-xl border border-input bg-card p-3 shadow-md"
    >
      <p className="flex justify-between gap-3 text-sm">
        <span className="min-w-0 truncate">
          {latest ? describeObject(latest) : "An empty board"}
        </span>
        <span className="shrink-0 text-muted-foreground tabular-nums">
          {position} of {total}
        </span>
      </p>
      <Slider
        aria-label="Replay position"
        aria-valuetext={`${position} of ${total}`}
        className="h-6"
        min={0}
        max={total}
        step={1}
        value={[position]}
        onValueChange={([next]) => next !== undefined && onPosition(next)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={atEquation ? String(position) : ""}
          onValueChange={(value) => value && onJump(Number(value))}
        >
          <SelectTrigger
            aria-label="Jump to equation"
            className="h-11 min-w-40 flex-1"
            disabled={equations.length === 0}
          >
            <SelectValue placeholder="Jump to equation" />
          </SelectTrigger>
          <SelectContent>
            {equations.map((item) => (
              <SelectItem key={item.object.id} value={String(item.position)} className="min-h-10">
                {item.object.author === "tutor" ? "Tutor" : "You"}:{" "}
                {latexToText(item.object.content.latex)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="lg" onClick={onBack}>
          Back to live board
        </Button>
      </div>
    </div>
  );
}
