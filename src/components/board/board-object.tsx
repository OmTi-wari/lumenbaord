import { getStroke } from "perfect-freehand";
import { memo } from "react";

import { LineGraphView } from "@/components/board/line-graph";
import { Typeset } from "@/components/board/typeset";
import { strokeSize } from "@/lib/board/geometry";
import type { BoardObject, StrokePoint } from "@/lib/board/schema";
import { cn } from "@/lib/utils";

export function strokePath(points: StrokePoint[], size: number, simulatePressure: boolean) {
  const outline = getStroke(points, {
    size,
    simulatePressure,
    thinning: 0.5,
    smoothing: 0.5,
    streamline: 0.25,
    last: true,
  });
  const [first] = outline;
  if (!first) return "";
  const curves = outline.map(([x = 0, y = 0], index) => {
    const [nextX = 0, nextY = 0] = outline[(index + 1) % outline.length] ?? first;
    const middle = [(x + nextX) / 2, (y + nextY) / 2].map((value) => value.toFixed(2));
    return `Q${x.toFixed(2)},${y.toFixed(2)} ${middle.join(",")}`;
  });
  return `M${first[0]},${first[1]} ${curves.join(" ")} Z`;
}

function ObjectContent({ object }: { object: BoardObject }) {
  switch (object.kind) {
    case "stroke": {
      const { points, size, simulatePressure } = object.content;
      return (
        <svg {...strokeSize(object)} className="block overflow-visible fill-current">
          <path d={strokePath(points, size, simulatePressure)} />
        </svg>
      );
    }
    case "math":
      return (
        <div className="px-1 text-[28px] leading-normal whitespace-nowrap">
          <Typeset latex={object.content.latex} />
        </div>
      );
    case "graph":
      return <LineGraphView content={object.content} />;
    case "annotation":
      return (
        <p
          className="font-board text-2xl leading-snug wrap-anywhere whitespace-pre-wrap"
          style={{ width: object.content.width }}
        >
          {object.content.text}
        </p>
      );
    case "clip":
      return (
        <figure className="w-60 rounded-md bg-lumen p-3 text-lumen-foreground shadow-sm">
          <figcaption className="text-xs font-semibold wrap-anywhere">
            {object.content.label}
          </figcaption>
          <blockquote className="mt-1 text-sm wrap-anywhere">{object.content.quote}</blockquote>
        </figure>
      );
  }
}

interface BoardObjectViewProps {
  object: BoardObject;
  selected: boolean;
  /** Live offset while the object is being dragged. */
  dx: number;
  dy: number;
}

export const BoardObjectView = memo(function BoardObjectView({
  object,
  selected,
  dx,
  dy,
}: BoardObjectViewProps) {
  return (
    <div
      data-object-id={object.id}
      data-kind={object.kind}
      data-author={object.author}
      data-tone={object.kind === "stroke" ? object.content.tone : undefined}
      className={cn(
        "absolute w-max",
        object.author === "tutor" && "text-tutor",
        object.kind === "stroke" && object.content.tone === "amber" && "text-amber-mark",
        selected && "rounded-sm outline-2 outline-offset-6 outline-ring outline-dashed",
      )}
      style={{ left: object.x + dx, top: object.y + dy, zIndex: object.z }}
    >
      <ObjectContent object={object} />
    </div>
  );
});
