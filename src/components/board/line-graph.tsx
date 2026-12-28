import { useId } from "react";

import { formatLine, graphLayout, GRAPH_SIZE, linePoints, lineValue } from "@/lib/board/graph";
import type { LineGraph } from "@/lib/board/schema";

export function LineGraphView({ content }: { content: LineGraph["content"] }) {
  const clipId = useId();
  const { px, py, xTicks, yTicks, left, top, right, bottom } = graphLayout(content);
  const minus = (value: number) => String(value).replace("-", "−");
  const axisY = py(0);
  const axisX = content.xMin <= 0 && content.xMax >= 0 ? px(0) : left;

  return (
    <svg
      width={GRAPH_SIZE.width}
      height={GRAPH_SIZE.height}
      className="block rounded-lg border border-input bg-card font-sans"
    >
      <text x={left} y={26} className="fill-foreground text-base font-semibold">
        {formatLine(content)}
      </text>
      <g className="stroke-border" strokeWidth={1}>
        {xTicks.map((x) => (
          <line key={x} x1={px(x)} x2={px(x)} y1={top} y2={bottom} />
        ))}
        {yTicks.map((y) => (
          <line key={y} x1={left} x2={right} y1={py(y)} y2={py(y)} />
        ))}
      </g>
      <g className="stroke-foreground" strokeWidth={1.5}>
        <line x1={left} x2={right} y1={axisY} y2={axisY} />
        <line x1={axisX} x2={axisX} y1={top} y2={bottom} />
      </g>
      <g className="fill-muted-foreground text-xs">
        {xTicks.map((x) => (
          <text key={x} x={px(x)} y={bottom + 16} textAnchor="middle">
            {minus(x)}
          </text>
        ))}
        {yTicks.map((y) => (
          <text key={y} x={left - 8} y={py(y) + 4} textAnchor="end">
            {minus(y)}
          </text>
        ))}
      </g>
      <g className="fill-foreground text-sm font-semibold italic">
        <text x={right + 8} y={axisY + 4}>
          {content.xLabel}
        </text>
        <text x={axisX} y={top - 6} textAnchor="middle">
          {content.yLabel}
        </text>
      </g>
      <clipPath id={clipId}>
        <rect x={left} y={top} width={right - left} height={bottom - top} />
      </clipPath>
      <line
        clipPath={`url(#${clipId})`}
        x1={px(content.xMin)}
        y1={py(lineValue(content, content.xMin))}
        x2={px(content.xMax)}
        y2={py(lineValue(content, content.xMax))}
        className="stroke-ring"
        strokeWidth={3}
      />
      {linePoints(content).map(({ x, y }) => (
        <circle
          key={x}
          cx={px(x)}
          cy={py(y)}
          r={4.5}
          className="fill-lumen stroke-foreground"
          strokeWidth={1.5}
        >
          <title>{`(${minus(x)}, ${minus(y)})`}</title>
        </circle>
      ))}
    </svg>
  );
}
