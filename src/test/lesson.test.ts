import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LESSON_ID, REVIEW_ID } from "@/fixtures/lesson";
import {
  addObject,
  addTutorMark,
  createBoardDoc,
  createEditor,
  createLearnerObject,
  updateObject,
  visibleDoc,
} from "@/lib/board/editor";
import { resetDemo, setScenario } from "@/lib/demo-store";
import { findUnclear, replaceUnclear } from "@/lib/lesson/math";
import { settleChecks } from "@/lib/lesson/progress";
import type { HelpLevel, TutorMark } from "@/lib/lesson/schema";
import { playTurn } from "@/lib/lesson/turn-player";
import { services } from "@/services";

const QUESTION = "What does the 2 multiply inside the brackets?";

const check = (latex: string, verified: string[] = []) =>
  services.checks.checkStep({ lessonId: LESSON_ID, latex, verified });

const turnAfterMistake = (help: HelpLevel) =>
  services.tutoring.respond({
    lessonId: LESSON_ID,
    help,
    lineId: "partial",
    reason: { type: "checked" },
  });

describe("lesson rules", () => {
  beforeEach(() => {
    resetDemo();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("finds the distribution error", async () => {
    expect((await check("2x + 3 = 14")).status).toBe("needs-correction");
  });

  it.each(["2x + 6 = 14", "14 = 2x+6", "x + 3 = 7"])(
    "accepts %s as the next step",
    async (line) => {
      expect((await check(line)).status).toBe("verified");
    },
  );

  it("points anything it does not know back to the example", async () => {
    const result = await check("y = mx + c");
    expect(result.status).toBe("unverified");
    expect(result.message).toContain("2(x + 3) = 14");
  });

  it("never verifies a step when the check times out", async () => {
    setScenario("timeout");
    await expect(check("2x + 6 = 14")).rejects.toMatchObject({ code: "timeout" });
  });

  it("underlines only +3, then asks the question", async () => {
    const { cues } = await turnAfterMistake("strict");
    const marks = cues.flatMap((cue) => (cue.kind === "mark" ? [cue.mark] : []));
    expect(marks).toEqual([
      { type: "underline", tokens: ["+", "3"] },
      { type: "note", text: QUESTION },
    ]);
    expect(cues.flatMap((cue) => (cue.kind === "say" ? [cue.text] : []))).toEqual([QUESTION]);
  });

  it("gives part of a step in Co-Pilot and the whole sequence in Worked Demo", async () => {
    const lines = async (help: HelpLevel) =>
      (await turnAfterMistake(help)).cues.flatMap((cue) =>
        cue.kind === "mark" && cue.mark.type === "math" ? [cue.mark.latex] : [],
      );
    expect(await lines("copilot")).toEqual(["2x + \\square = 14"]);
    expect(await lines("worked")).toEqual(["2x + 6 = 14", "2x = 8", "x = 4"]);
  });

  it("draws nothing after a turn is stopped", async () => {
    const turn = await turnAfterMistake("worked");
    vi.useFakeTimers();
    const drawn: TutorMark[] = [];
    const onEnd = vi.fn();
    const stop = playTurn(turn, { onSay: () => {}, onMark: (mark) => drawn.push(mark), onEnd });
    vi.advanceTimersByTime(800);
    expect(drawn).toHaveLength(1);
    stop();
    vi.advanceTimersByTime(60_000);
    expect(drawn).toHaveLength(1);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("invalidates a check and hides its marks when the line is edited", async () => {
    const latex = "2x + 6 = 14";
    let state = createEditor(createBoardDoc("board", []));
    const math = (value: string) => ({ kind: "math" as const, content: { latex: value } });
    const line = createLearnerObject(state.doc, math(latex), { x: 0, y: 0 });
    state = addObject(state, line);
    const mark = createLearnerObject(state.doc, math("x"), { x: 10, y: 20 });
    state = addTutorMark(state, { ...mark, anchor: { id: line.id, latex, dx: 10, dy: 20 } });
    const checks = [{ objectId: line.id, latex, result: await check(latex) }];

    state = updateObject(state, line.id, (object) => ({ ...object, x: 100 }));
    expect(settleChecks(checks, state.doc)[0]?.result.status).toBe("verified");
    expect(visibleDoc(state.doc).objects.find((object) => object.anchor)?.x).toBe(110);

    state = updateObject(state, line.id, (object) => ({ ...object, ...math("2x + 5 = 14") }));
    expect(settleChecks(checks, state.doc)[0]?.result.status).toBe("unverified");
    expect(visibleDoc(state.doc).objects).toHaveLength(1);
  });

  it("offers a digit for a letter that could be one", () => {
    const unclear = findUnclear("2x + b = 14");
    expect(unclear).toMatchObject({ symbol: "b", digit: "6" });
    expect(unclear && replaceUnclear("2x + b = 14", unclear)).toBe("2x + 6 = 14");
    expect(findUnclear("\\frac{x}{2} = 4")).toBeNull();
  });

  it("checks x = 5 for 3(x + 2) = 21", async () => {
    expect((await services.review.get(REVIEW_ID))?.latex).toBe("3(x + 2) = 21");
    expect((await services.review.submit(REVIEW_ID, "x = 5")).status).toBe("verified");
    expect((await services.review.submit(REVIEW_ID, "4")).status).toBe("needs-correction");
    expect((await services.review.submit(REVIEW_ID, "five")).status).toBe("unverified");
  });
});
