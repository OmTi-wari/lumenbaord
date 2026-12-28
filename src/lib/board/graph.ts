import type { LineGraph } from "./schema";

export const GRAPH_SIZE = { width: 360, height: 340 };
const PLOT = { left: 44, top: 44, right: 24, bottom: 36 };

type GraphContent = LineGraph["content"];

export const sampleGraph: GraphContent = {
  slope: 2,
  intercept: 1,
  xMin: -3,
  xMax: 3,
  xLabel: "x",
  yLabel: "y",
};

const tidy = (value: number) => Number(value.toFixed(4));

export const lineValue = ({ slope, intercept }: GraphContent, x: number) =>
  tidy(slope * x + intercept);

/** One computed point for every whole number of x in range. */
export function linePoints(graph: GraphContent): { x: number; y: number }[] {
  const points = [];
  for (let x = Math.ceil(graph.xMin); x <= Math.floor(graph.xMax); x += 1) {
    points.push({ x, y: lineValue(graph, x) });
  }
  return points;
}

export function formatLine({ slope, intercept }: GraphContent): string {
  const x = slope === 0 ? "" : slope === 1 ? "x" : slope === -1 ? "−x" : `${slope}x`;
  if (!x) return `y = ${intercept}`.replace("-", "−");
  if (intercept === 0) return `y = ${x}`.replace("-", "−");
  return `y = ${x} ${intercept < 0 ? "−" : "+"} ${Math.abs(intercept)}`.replace("-", "−");
}

function niceStep(span: number, target: number) {
  const rough = span / target;
  const power = 10 ** Math.floor(Math.log10(rough));
  const factor = [1, 2, 5, 10].find((option) => option * power >= rough) ?? 10;
  return factor * power;
}

export function graphLayout(graph: GraphContent) {
  const ends = [lineValue(graph, graph.xMin), lineValue(graph, graph.xMax)];
  const low = Math.min(0, ...ends);
  const high = Math.max(0, ...ends);
  const step = niceStep(Math.max(high - low, 1), 7);
  const yMin = Math.floor(low / step) * step;
  const yMax = Math.max(Math.ceil(high / step) * step, yMin + step);
  const right = GRAPH_SIZE.width - PLOT.right;
  const bottom = GRAPH_SIZE.height - PLOT.bottom;
  const px = (x: number) =>
    PLOT.left + ((x - graph.xMin) / (graph.xMax - graph.xMin)) * (right - PLOT.left);
  const py = (y: number) => bottom - ((y - yMin) / (yMax - yMin)) * (bottom - PLOT.top);
  const xTicks = linePoints(graph).map((point) => point.x);
  const yTicks = Array.from({ length: Math.round((yMax - yMin) / step) + 1 }, (_, index) =>
    tidy(yMin + index * step),
  );
  return { px, py, xTicks, yTicks, left: PLOT.left, top: PLOT.top, right, bottom };
}
