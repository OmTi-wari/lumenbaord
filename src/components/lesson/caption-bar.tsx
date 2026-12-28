import { Captions, CaptionsOff, Square } from "lucide-react";

import { Button } from "@/components/ui/button";

interface CaptionBarProps {
  caption: string;
  showCaptions: boolean;
  onToggleCaptions: () => void;
  onStop: () => void;
}

export function CaptionBar({ caption, showCaptions, onToggleCaptions, onStop }: CaptionBarProps) {
  return (
    <div
      data-caption-bar
      className="flex max-w-[min(36rem,calc(100%-1.5rem))] items-center gap-2 rounded-lg bg-primary py-1 pr-1 pl-4 text-sm text-primary-foreground shadow-md"
    >
      <p className="min-w-0 flex-1 py-1" role="status">
        {!caption ? "The tutor is thinking…" : showCaptions ? caption : "The tutor is talking."}
      </p>
      <Button
        variant="ghost"
        className="size-11 shrink-0 p-0 hover:bg-primary-foreground/10 hover:text-primary-foreground"
        aria-label="Captions"
        title="Captions"
        aria-pressed={showCaptions}
        onClick={onToggleCaptions}
      >
        {showCaptions ? <Captions aria-hidden="true" /> : <CaptionsOff aria-hidden="true" />}
      </Button>
      <Button variant="secondary" className="h-11 shrink-0" onClick={onStop}>
        <Square className="fill-current" aria-hidden="true" />
        Stop
      </Button>
    </div>
  );
}
