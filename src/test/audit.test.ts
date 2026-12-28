import { beforeEach, describe, expect, it } from "vitest";

import { LESSON_ID } from "@/fixtures/lesson";
import { resetDemo, setScenario } from "@/lib/demo-store";
import { services } from "@/services";

const question = (text: string) => ({ question: text, mode: "learn" as const, sources: [] });
const step = { lessonId: LESSON_ID, latex: "2x + 6 = 14", verified: [] };
const help = {
  lessonId: LESSON_ID,
  help: "strict" as const,
  lineId: null,
  reason: { type: "help" as const },
};

describe("saved boards and account limits", () => {
  beforeEach(() => {
    resetDemo();
  });

  it("lists a guest's boards so they can be found and reopened", async () => {
    const first = await services.boards.createFromQuestion(question("Fractions"));
    const second = await services.boards.createBlank();
    const ids = (await services.boards.list()).map((board) => board.id);
    expect(ids).toHaveLength(2);
    expect(ids).toEqual(expect.arrayContaining([first.id, second.id]));
  });

  it("keeps boards after a sign-in expires but does not tutor or check", async () => {
    const board = await services.boards.createFromQuestion(question("Fractions"));
    setScenario("expired");
    expect(await services.boards.get(board.id)).toEqual(board);
    await expect(services.tutoring.respond(help)).rejects.toMatchObject({ code: "signed-out" });
    await expect(services.checks.checkStep(step)).rejects.toMatchObject({ code: "signed-out" });
  });

  it("stops tutoring at zero minutes and still checks steps", async () => {
    setScenario("no-minutes");
    await expect(services.tutoring.respond(help)).rejects.toMatchObject({ code: "no-minutes" });
    expect((await services.checks.checkStep(step)).status).toBe("verified");
  });
});
