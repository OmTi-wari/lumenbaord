import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Download, LoaderCircle, TriangleAlert } from "lucide-react";

import { HelpMenu } from "@/components/board/help-menu";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { SaveStatus } from "@/hooks/use-board-save";
import type { ExportFormat } from "@/lib/board/export";
import { cn } from "@/lib/utils";

const statuses = {
  saved: { label: "On this device", icon: Check },
  saving: { label: "Saving…", icon: LoaderCircle },
  failed: { label: "Not saved", icon: TriangleAlert },
  conflict: { label: "Not saved", icon: TriangleAlert },
};

interface BoardHeaderProps {
  course: string;
  title: string;
  status: SaveStatus;
  onExport: (format: ExportFormat) => void;
}

export function BoardHeader({ course, title, status, onExport }: BoardHeaderProps) {
  const { label, icon: StatusIcon } = statuses[status];
  const unsaved = status === "failed" || status === "conflict";

  return (
    <header className="flex h-15 shrink-0 items-center gap-1 border-b bg-card px-1 sm:gap-2 sm:px-3">
      <Button asChild variant="ghost" className="h-11 min-w-11 px-2">
        <Link to="/" aria-label="Back">
          <ArrowLeft aria-hidden="true" />
          <span className="hidden sm:inline">Back</span>
        </Link>
      </Button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-sm font-semibold sm:text-base">{title}</h1>
        <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <span className="truncate">{course}</span>
          <span
            className={cn(
              "flex shrink-0 items-center gap-1",
              unsaved && "font-semibold text-destructive",
            )}
          >
            <StatusIcon className="size-3.5" aria-hidden="true" />
            {label}
          </span>
        </div>
      </div>
      <HelpMenu />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="h-11 min-w-11 px-2 sm:px-4" aria-label="Export">
            <Download aria-hidden="true" />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem className="min-h-11 px-3" onSelect={() => onExport("picture")}>
            Picture (PNG)
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 px-3" onSelect={() => onExport("steps")}>
            Steps as text
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-11 px-3" onSelect={() => onExport("file")}>
            Board data (JSON)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
