import { ChevronLeft, ChevronRight, Pin } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { PinnedClip } from "@/lib/board/schema";
import type { Source } from "@/services";

interface SourcePagesProps {
  source: Source;
  pages: string[];
  onPin: (clip: PinnedClip["content"]) => void;
}

export function SourcePages({ source, pages, onPin }: SourcePagesProps) {
  const [index, setIndex] = useState(0);
  const page = pages[index] ?? "";
  const number = index + 1;
  return (
    <section className="space-y-3 border-b pb-4" aria-label={source.name}>
      <h2 className="font-semibold">{source.name}</h2>
      <p className="text-muted-foreground">A sample source. No file was opened or sent.</p>
      <blockquote
        aria-live="polite"
        className="flex min-h-44 flex-col justify-between gap-4 rounded-sm border bg-background p-4 text-base"
      >
        {page}
        <span className="text-right text-xs text-muted-foreground">Page {number}</span>
      </blockquote>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          className="size-11 p-0"
          aria-label="Previous page"
          disabled={index === 0}
          onClick={() => setIndex(index - 1)}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <span className="tabular-nums">
          {number} of {pages.length}
        </span>
        <Button
          variant="ghost"
          className="size-11 p-0"
          aria-label="Next page"
          disabled={number === pages.length}
          onClick={() => setIndex(index + 1)}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="ml-auto px-3"
          onClick={() =>
            onPin({ origin: "source", label: `${source.name}, page ${number}`, quote: page })
          }
        >
          <Pin aria-hidden="true" />
          Pin page {number}
        </Button>
      </div>
    </section>
  );
}
