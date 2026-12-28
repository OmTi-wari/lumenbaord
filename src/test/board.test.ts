import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";

import { ALGEBRA_BOARD_ID } from "@/fixtures/board-docs";
import { scenarios } from "@/fixtures/scenarios";
import {
  addObject,
  addTutorMark,
  createBoardDoc,
  createEditor,
  createLearnerObject,
  createStroke,
  removeObject,
  undo,
  updateObject,
} from "@/lib/board/editor";
import { boardToScreen, screenToBoard, zoomAt } from "@/lib/board/geometry";
import { linePoints, sampleGraph } from "@/lib/board/graph";
import { boardSteps, latexToText } from "@/lib/board/steps";
import { resetDemo, setScenario } from "@/lib/demo-store";
import { services, type Board } from "@/services";

const board: Board = {
  id: "test-board",
  kind: "blank",
  question: "",
  mode: "learn",
  sources: [],
  createdAt: "2026-12-28T00:00:00.000Z",
};

const withStrokes = (count: number) => {
  let state = createEditor(createBoardDoc(board.id, []));
  for (let index = 0; index < count; index += 1) {
    const stroke = createStroke(
      state.doc,
      [
        [index * 10, 0, 0.5],
        [index * 10, 20, 0.5],
      ],
      true,
    );
    state = addObject(state, stroke);
  }
  return state;
};

describe("board rules", () => {
  beforeEach(async () => {
    resetDemo();
    await services.documents.takeAll();
  });

  it("keeps nine of ten strokes after erasing two, undoing once and reloading", async () => {
    let state = withStrokes(10);
    for (const object of state.doc.objects.slice(0, 2)) state = removeObject(state, object.id);
    state = undo(state);
    await services.documents.save(state.doc, null);
    expect((await services.documents.load(board)).doc.objects).toHaveLength(9);
  });

  it("undoes the learner's work without removing or changing tutor marks", () => {
    let state = withStrokes(1);
    const mark = createLearnerObject(
      state.doc,
      { kind: "math", content: { latex: "x = 3" } },
      { x: 5, y: 5 },
    );
    state = addTutorMark(state, mark);
    state = updateObject(state, mark.id, (object) => ({ ...object, x: 99 }));
    state = removeObject(state, mark.id);
    state = undo(undo(state));
    expect(state.doc.objects).toMatchObject([{ id: mark.id, author: "tutor", x: 5 }]);
  });

  it("gives a changed object a newer revision and leaves the others alone", () => {
    const state = withStrokes(2);
    const [first, second] = state.doc.objects;
    const moved = updateObject(state, first?.id ?? "", (object) => ({ ...object, x: 50 })).doc;
    expect(moved.objects[0]?.revision).toBe(moved.revision);
    expect(moved.objects[1]).toEqual(second);
  });

  it("refuses to overwrite a board that changed in another tab", async () => {
    const { doc } = withStrokes(1);
    await services.documents.save(doc, null);
    await expect(
      services.documents.save({ ...doc, revision: doc.revision + 1 }, null),
    ).rejects.toMatchObject({ code: "conflict" });
  });

  it("reports a failed local save", async () => {
    setScenario("save-failure");
    await expect(services.documents.save(withStrokes(1).doc, null)).rejects.toMatchObject({
      code: "storage",
    });
  });

  it("keeps the point under the cursor in place while zooming", () => {
    const size = { width: 900, height: 600 };
    const anchor = { x: 120, y: 480 };
    const before = { cx: 40, cy: -10, zoom: 0.8 };
    const fixed = screenToBoard(anchor, before, size);
    const after = boardToScreen(fixed, zoomAt(before, size, anchor, 2.5), size);
    expect(after.x).toBeCloseTo(anchor.x);
    expect(after.y).toBeCloseTo(anchor.y);
  });

  it("computes the points of y = 2x + 1", () => {
    expect(linePoints(sampleGraph).map(({ x, y }) => [x, y])).toEqual([
      [-3, -5],
      [-2, -3],
      [-1, -1],
      [0, 1],
      [1, 3],
      [2, 5],
      [3, 7],
    ]);
  });

  it("opens the algebra board with tutor marks and no graph", async () => {
    const algebra = scenarios.returning.boards.find((item) => item.id === ALGEBRA_BOARD_ID);
    if (!algebra) throw new Error("The algebra board is missing.");
    const { doc } = await services.documents.load(algebra);
    expect(doc.objects.some((object) => object.author === "tutor")).toBe(true);
    expect(doc.objects.some((object) => object.kind === "graph")).toBe(false);
  });

  it("describes the board in words", () => {
    expect(boardSteps(withStrokes(3).doc).map((step) => step.text)).toEqual(["3 pen strokes"]);
    expect(latexToText("\\sqrt{x^{2} + 1}")).toBe("square root of (x squared + 1)");
    expect(latexToText("\\frac{x+1}{2} = f(x)^2")).toBe("(x+1) over 2 = f(x) squared");
  });
});
