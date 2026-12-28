/** Writes the handoff samples from the real code: `bun scripts/generate-samples.ts`. */
import { mkdirSync, writeFileSync } from "node:fs";
import { z } from "zod";

import { scenarios } from "@/fixtures/scenarios";
import { boardDocSchema, viewportSchema, type BoardDoc } from "@/lib/board/schema";
import { lessonRecordSchema, reviewRecordSchema } from "@/lib/lesson/schema";
import { problemOf } from "@/lib/service-problem";
import { ServiceError, type ServiceErrorCode } from "@/services/types";
import { checkAnswer, checkLine, scriptTurn } from "@/services/scripted-tutor";

const folder = "docs/handoff/samples";
mkdirSync(folder, { recursive: true });
const write = (name: string, value: unknown) =>
  writeFileSync(`${folder}/${name}.json`, `${JSON.stringify(value, null, 2)}\n`);

const createdAt = 1_798_000_000_000;
const board: BoardDoc = {
  schemaVersion: 1,
  id: "sample-board",
  revision: 8,
  updatedAt: createdAt + 9_000,
  objects: [
    {
      id: "note-1",
      author: "learner",
      kind: "annotation",
      x: 0,
      y: 0,
      revision: 1,
      z: 1,
      createdAt,
      content: { text: "Solve 2(x + 3) = 14", width: 460 },
    },
    {
      id: "line-1",
      author: "learner",
      kind: "math",
      x: 0,
      y: 104,
      revision: 2,
      z: 2,
      createdAt: createdAt + 1_000,
      content: { latex: "2x + 3 = 14" },
    },
    {
      id: "underline-1",
      author: "tutor",
      kind: "stroke",
      x: 28,
      y: 140,
      revision: 3,
      z: 3,
      createdAt: createdAt + 2_000,
      anchor: { id: "line-1", latex: "2x + 3 = 14", dx: 28, dy: 36 },
      content: {
        points: [
          [0, 1, 0.5],
          [26, 0, 0.5],
          [52, 1, 0.5],
        ],
        size: 5,
        simulatePressure: false,
        tone: "amber",
        label: "Amber underline under +3",
      },
    },
    {
      id: "stroke-1",
      author: "learner",
      kind: "stroke",
      x: 300,
      y: 100,
      revision: 5,
      z: 4,
      createdAt: createdAt + 3_000,
      content: {
        points: [
          [0, 0, 0.2],
          [12, 18, 0.6],
          [30, 40, 0.9],
        ],
        size: 4,
        simulatePressure: false,
      },
    },
    {
      id: "graph-1",
      author: "learner",
      kind: "graph",
      x: 0,
      y: 220,
      revision: 6,
      z: 5,
      createdAt: createdAt + 4_000,
      content: { slope: 2, intercept: 1, xMin: -3, xMax: 3, xLabel: "x", yLabel: "y" },
    },
    {
      id: "clip-1",
      author: "learner",
      kind: "clip",
      x: 400,
      y: 220,
      revision: 8,
      z: 6,
      createdAt: createdAt + 5_000,
      content: {
        origin: "source",
        label: "Algebra basics.pdf, page 2",
        quote: "To open brackets, multiply every term inside by the number in front.",
      },
    },
  ],
};
write("board-doc-v1", boardDocSchema.parse(board));
write("board-doc-v1.schema", z.toJSONSchema(boardDocSchema));
write("viewport", viewportSchema.parse({ cx: 230, cy: 200, zoom: 0.8 }));

const ask = (help: "strict" | "copilot" | "worked") =>
  scriptTurn({
    lessonId: "distribution",
    help,
    lineId: "partial",
    reason: { type: "checked" },
  });
const check = (latex: string, verified: string[] = []) =>
  checkLine({ lessonId: "distribution", latex, verified });

write("events", {
  tutorTurns: { strict: ask("strict"), copilot: ask("copilot"), worked: ask("worked") },
  stepChecks: {
    needsCorrection: check("2x + 3 = 14"),
    verified: check("x + 3 = 7"),
    unrecognized: check("y = 9k"),
    outOfOrder: check("x = 4"),
  },
  lessonRecord: lessonRecordSchema.parse({
    help: "strict",
    clockMs: 3_475,
    transcript: [
      { id: "t1", speaker: "learner", text: "I wrote 2x + 3 = 14", atMs: 0, stopped: false },
      {
        id: "t2",
        speaker: "tutor",
        text: "What does the 2 multiply inside the brackets?",
        atMs: 1_000,
        stopped: true,
      },
    ],
    checks: [{ objectId: "line-1", latex: "2x + 3 = 14", result: check("2x + 3 = 14") }],
  }),
  reviewRecord: reviewRecordSchema.parse({
    answer: "x = 5",
    guided: true,
    hint: null,
    result: checkAnswer("brackets-practice", "x = 5"),
  }),
});

const codes: ServiceErrorCode[] = [
  "offline",
  "timeout",
  "signed-out",
  "no-minutes",
  "invalid",
  "storage",
  "conflict",
];
write(
  "errors",
  codes.map((code) => ({
    name: "ServiceError",
    code,
    shownToLearner: ["storage", "conflict", "invalid"].includes(code)
      ? "Handled by its own message; see service-contracts.md"
      : problemOf(new ServiceError(code, "")),
  })),
);
write("demo-states", scenarios);
