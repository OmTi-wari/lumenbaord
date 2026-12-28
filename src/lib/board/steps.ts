import { formatLine, linePoints } from "./graph";
import type { BoardDoc, BoardObject } from "./schema";

const NAMED: Record<string, string> = {
  times: "times",
  cdot: "times",
  div: "divided by",
  pm: "plus or minus",
  leq: "is at most",
  le: "is at most",
  geq: "is at least",
  ge: "is at least",
  neq: "is not equal to",
  approx: "is about",
  pi: "pi",
  theta: "theta",
  infty: "infinity",
  square: "blank",
};

const group = (part: string) => (/^\w+$/.test(part) ? part : `(${part})`);

/** Readable words for the equations people usually write; anything else keeps its source. */
export function latexToText(latex: string): string {
  let text = latex.replace(/\^\s*\{(\w)\}/g, "^$1");
  let previous = "";
  while (previous !== text) {
    previous = text;
    text = text
      .replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, (_, top: string, bottom: string) => {
        return ` ${group(top)} over ${group(bottom)} `;
      })
      .replace(/\\sqrt\s*\{([^{}]*)\}/g, (_, part: string) => ` square root of ${group(part)} `)
      .replace(/\^\s*\{([^{}]*)\}/g, (_, part: string) => ` to the power of ${group(part)} `);
  }
  return text
    .replace(/\\([a-zA-Z]+)/g, (source, name: string) => ` ${NAMED[name] ?? source} `)
    .replace(/\^2/g, " squared")
    .replace(/\^3/g, " cubed")
    .replace(/\^(\w)/g, " to the power of $1")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function describeObject(object: BoardObject): string {
  switch (object.kind) {
    case "stroke":
      return object.content.label ?? "Pen stroke";
    case "math":
      return `Equation: ${latexToText(object.content.latex)}`;
    case "annotation":
      return `Note: ${object.content.text}`;
    case "clip":
      return `Pinned from ${object.content.label}: ${object.content.quote}`;
    case "graph": {
      const points = linePoints(object.content)
        .map(({ x, y }) => `(${x}, ${y})`)
        .join(", ");
      return `Graph of ${formatLine(object.content)}, through ${points}`.replaceAll("-", "−");
    }
  }
}

export interface BoardStep {
  id: string;
  author: BoardObject["author"];
  text: string;
  /** The object to select for this step. */
  targetId: string;
}

const isPlainStroke = (object: BoardObject) =>
  object.kind === "stroke" && object.content.label === undefined;

/** The board in words, in the order it was made. Strokes in a row share one step. */
export function boardSteps(doc: BoardDoc): BoardStep[] {
  const steps: (BoardStep & { strokes: number })[] = [];
  for (const object of doc.objects) {
    const last = steps.at(-1);
    if (isPlainStroke(object) && last?.strokes && last.author === object.author) {
      last.strokes += 1;
      last.text = `${last.strokes} pen strokes`;
      last.targetId = object.id;
      continue;
    }
    steps.push({
      id: object.id,
      author: object.author,
      text: describeObject(object),
      targetId: object.id,
      strokes: isPlainStroke(object) ? 1 : 0,
    });
  }
  return steps.map(({ strokes: _strokes, ...step }) => step);
}
