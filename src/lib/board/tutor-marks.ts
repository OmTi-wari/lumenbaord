import type { TutorMark } from "@/lib/lesson/schema";

import { createLearnerObject } from "./editor";
import { moveClear, type MeasureObject, type Point, type Rect } from "./geometry";
import type { BoardDoc, BoardObject, MathNode, NewObject } from "./schema";

const LINE_GAP = 52;
/** A line is not on the board yet when its place is chosen, so its width is an estimate. */
const lineSize = (latex: string) => ({
  width: Math.max(200, latex.replace(/\\[a-zA-Z]+/g, "m").length * 15),
  height: 48,
});
const NOTE_SIZE = { width: 260, height: 100 };

const rectsOf = (doc: BoardDoc, measure: MeasureObject): Rect[] =>
  doc.objects.map((object) => ({ x: object.x, y: object.y, ...measure(object) }));

/** Where the next line of working goes: under the last one, clear of everything drawn. */
export function nextLinePosition(doc: BoardDoc, latex: string, measure: MeasureObject): Point {
  const column = doc.objects.filter((object) => object.kind === "math" && Math.abs(object.x) < 60);
  const bottom = Math.max(0, ...column.map((object) => object.y + measure(object).height));
  return moveClear({ x: 0, y: bottom + LINE_GAP }, lineSize(latex), rectsOf(doc, measure));
}

/** Finds typeset characters inside a line and returns their box in board units. */
export function locateTokens(element: HTMLElement, tokens: string[]): Rect | null {
  const glyphs: { text: string; rect: DOMRect }[] = [];
  const root = element.querySelector(".katex-html");
  if (!root) return null;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent ?? "";
    for (let index = 0; index < text.length; index += 1) {
      const character = text.charAt(index);
      if (!character.trim() || character === "\u200b") continue;
      const range = document.createRange();
      range.setStart(walker.currentNode, index);
      range.setEnd(walker.currentNode, index + 1);
      glyphs.push({ text: character, rect: range.getBoundingClientRect() });
    }
  }
  const start = glyphs.findIndex((_, index) =>
    tokens.every((token, offset) => glyphs[index + offset]?.text === token),
  );
  const first = glyphs[start]?.rect;
  const last = glyphs[start + tokens.length - 1]?.rect;
  if (!first || !last) return null;
  const outer = element.getBoundingClientRect();
  const scale = outer.width / element.offsetWidth;
  return {
    x: (first.left - outer.left) / scale,
    y: (last.top - outer.top) / scale,
    width: (last.right - first.left) / scale,
    height: last.height / scale,
  };
}

/**
 * Turns a cue into a board object, or null when there is nothing to draw: the mark is already
 * there, or its line is not.
 */
export function createTutorMark(
  doc: BoardDoc,
  mark: TutorMark,
  line: MathNode | null,
  measure: MeasureObject,
  elementOf: (id: string) => HTMLElement | null,
): BoardObject | null {
  const create = (added: NewObject, position: Point, anchored: MathNode | null): BoardObject => ({
    ...createLearnerObject(doc, added, position),
    author: "tutor",
    ...(anchored && {
      anchor: {
        id: anchored.id,
        latex: anchored.content.latex,
        dx: position.x - anchored.x,
        dy: position.y - anchored.y,
      },
    }),
  });
  const tutorHas = (matches: (object: BoardObject) => boolean) =>
    doc.objects.some((object) => object.author === "tutor" && matches(object));

  if (mark.type === "math") {
    if (tutorHas((item) => item.kind === "math" && item.content.latex === mark.latex)) return null;
    return create(
      { kind: "math", content: { latex: mark.latex } },
      nextLinePosition(doc, mark.latex, measure),
      null,
    );
  }
  if (!line) return null;
  const sameLine = (object: BoardObject) => object.anchor?.id === line.id;

  if (mark.type === "note") {
    const isSame = (item: BoardObject) =>
      sameLine(item) && item.kind === "annotation" && item.content.text === mark.text;
    if (tutorHas(isSame)) return null;
    const { width, height } = measure(line);
    // Beside a long line the note would be far off to the right, so it goes underneath.
    const beside =
      width > 320
        ? { x: line.x, y: line.y + height + LINE_GAP }
        : { x: line.x + Math.max(width, 180) + 32, y: line.y };
    return create(
      { kind: "annotation", content: { text: mark.text, width: NOTE_SIZE.width } },
      moveClear(beside, NOTE_SIZE, rectsOf(doc, measure)),
      line,
    );
  }

  const label = `Amber underline under ${mark.tokens.join("")}`;
  if (
    tutorHas((item) => sameLine(item) && item.kind === "stroke" && item.content.label === label)
  ) {
    return null;
  }
  const element = elementOf(line.id);
  const box = element && locateTokens(element, mark.tokens);
  if (!box) return null;
  return create(
    {
      kind: "stroke",
      content: {
        points: [
          [0, 1, 0.5],
          [box.width / 2, 0, 0.5],
          [box.width, 1, 0.5],
        ],
        size: 5,
        simulatePressure: false,
        tone: "amber",
        label,
      },
    },
    { x: line.x + box.x, y: line.y + box.y + box.height },
    line,
  );
}
