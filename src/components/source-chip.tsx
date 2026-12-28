import { FileText, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Source } from "@/services";

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

interface SourceChipProps {
  source: Source;
  onRemove?: () => void;
}

export function SourceChip({ source, onRemove }: SourceChipProps) {
  return (
    <span className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-md bg-muted pl-3 text-sm">
      <FileText className="size-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{source.name}</span>
      <span className="shrink-0 pr-3 text-xs text-muted-foreground">
        {formatSize(source.sizeBytes)}
      </span>
      {onRemove && (
        <Button
          type="button"
          variant="ghost"
          className="-ml-3 size-11 shrink-0"
          onClick={onRemove}
          aria-label={`Remove ${source.name}`}
        >
          <X aria-hidden="true" />
        </Button>
      )}
    </span>
  );
}
