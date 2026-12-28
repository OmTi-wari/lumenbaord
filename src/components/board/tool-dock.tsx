import {
  Eraser,
  Hand,
  MousePointer2,
  Pencil,
  Redo2,
  Sigma,
  Undo2,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Tool } from "@/lib/board/tools";
import { cn } from "@/lib/utils";

const tools: { id: Tool; label: string; key: string; icon: LucideIcon }[] = [
  { id: "select", label: "Select", key: "V", icon: MousePointer2 },
  { id: "pen", label: "Pen", key: "P", icon: Pencil },
  { id: "eraser", label: "Eraser", key: "E", icon: Eraser },
  { id: "pan", label: "Pan", key: "H", icon: Hand },
];

interface DockButtonProps {
  label: string;
  shortcut: string;
  icon: LucideIcon;
  onClick: () => void;
  pressed?: boolean;
  unavailable?: boolean;
}

function DockButton({ label, shortcut, icon: Icon, onClick, ...state }: DockButtonProps) {
  const { pressed, unavailable = false } = state;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          aria-label={label}
          aria-pressed={pressed}
          // Stays focusable, so keyboard focus is not lost when history runs out.
          aria-disabled={unavailable}
          onClick={() => {
            if (!unavailable) onClick();
          }}
          className={cn(
            "size-11 p-0 [&_svg]:size-5",
            pressed &&
              "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
            unavailable && "opacity-40",
          )}
        >
          <Icon aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent sideOffset={10}>
        {label} ({shortcut})
      </TooltipContent>
    </Tooltip>
  );
}

interface ToolDockProps {
  tool: Tool;
  canUndo: boolean;
  canRedo: boolean;
  onTool: (tool: Tool) => void;
  onEquation: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

export function ToolDock(props: ToolDockProps) {
  return (
    <div
      role="toolbar"
      aria-label="Board tools"
      className="flex items-center gap-0.5 rounded-xl border border-input bg-card p-1 shadow-md"
    >
      {tools.map((item) => (
        <DockButton
          key={item.id}
          label={item.label}
          shortcut={item.key}
          icon={item.icon}
          pressed={props.tool === item.id}
          onClick={() => props.onTool(item.id)}
        />
      ))}
      <DockButton label="Equation" shortcut="Q" icon={Sigma} onClick={props.onEquation} />
      <span className="mx-0.5 h-6 w-px bg-border" aria-hidden="true" />
      <DockButton
        label="Undo"
        shortcut="Ctrl Z"
        icon={Undo2}
        unavailable={!props.canUndo}
        onClick={props.onUndo}
      />
      <DockButton
        label="Redo"
        shortcut="Ctrl Shift Z"
        icon={Redo2}
        unavailable={!props.canRedo}
        onClick={props.onRedo}
      />
    </div>
  );
}
