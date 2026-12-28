import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

interface ZoomControlsProps {
  zoom: number;
  onZoom: (factor: number) => void;
  onFit: () => void;
}

export function ZoomControls({ zoom, onZoom, onFit }: ZoomControlsProps) {
  return (
    <div
      role="group"
      aria-label="Zoom"
      className="flex items-center rounded-lg border border-input bg-card shadow-sm"
    >
      <Button
        variant="ghost"
        className="size-11 p-0"
        aria-label="Zoom out"
        onClick={() => onZoom(1 / 1.25)}
      >
        <Minus aria-hidden="true" />
      </Button>
      <span className="w-11 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
      <Button
        variant="ghost"
        className="size-11 p-0"
        aria-label="Zoom in"
        onClick={() => onZoom(1.25)}
      >
        <Plus aria-hidden="true" />
      </Button>
      <Button variant="ghost" className="h-11 border-l px-3" onClick={onFit}>
        Fit
      </Button>
    </div>
  );
}
