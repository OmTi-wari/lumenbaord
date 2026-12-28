import { beforeEach, describe, expect, it } from "vitest";

import { getDemoState, resetDemo, setScenario, updateComposer } from "@/lib/demo-store";
import { services } from "@/services";

const input = { question: "Why is the sky blue?", mode: "learn" as const, sources: [] };

describe("guest start rules", () => {
  beforeEach(() => {
    resetDemo();
  });

  it("starts a lesson as a guest and finds the board by its id", async () => {
    const board = await services.boards.createFromQuestion(input);
    expect((await services.boards.get(board.id))?.question).toBe(input.question);
  });

  it("refuses a lesson without a question but allows a blank board", async () => {
    await expect(
      services.boards.createFromQuestion({ ...input, question: "  " }),
    ).rejects.toMatchObject({ code: "invalid" });
    expect((await services.boards.createBlank()).kind).toBe("blank");
  });

  it("keeps the typed question after a board is created", async () => {
    updateComposer(input);
    await services.boards.createFromQuestion(getDemoState().composer);
    expect(getDemoState().composer.question).toBe(input.question);
  });

  it("still creates a local draft when offline or timing out", async () => {
    for (const scenario of ["offline", "timeout"] as const) {
      setScenario(scenario);
      const board = await services.boards.createFromQuestion(input);
      await expect(services.tutoring.open(board.id)).rejects.toMatchObject({ code: scenario });
    }
  });

  it("clears the draft, boards and fixture on reset", async () => {
    updateComposer(input);
    setScenario("returning");
    const board = await services.boards.createFromQuestion(input);
    resetDemo();
    expect(getDemoState()).toMatchObject({ scenarioId: "guest", composer: { question: "" } });
    expect(await services.boards.get(board.id)).toBeNull();
  });
});
