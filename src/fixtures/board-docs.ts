import type { BoardObject } from "@/lib/board/schema";
import type { TranscriptLine } from "@/services/types";

export const ALGEBRA_BOARD_ID = "demo-linear-equation";

const at = (order: number) => ({ revision: 1, z: order, createdAt: 1_798_000_000_000 + order });

/** What a board already holds the first time it is opened on a device. */
export const seededObjects: Record<string, BoardObject[]> = {
  [ALGEBRA_BOARD_ID]: [
    {
      ...at(1),
      id: "algebra-question",
      author: "learner",
      kind: "annotation",
      x: 0,
      y: 0,
      content: { text: "Solve 2x + 1 = 7. What does each step do?", width: 460 },
    },
    {
      ...at(2),
      id: "algebra-equation",
      author: "tutor",
      kind: "math",
      x: 0,
      y: 104,
      content: { latex: "2x + 1 = 7" },
    },
    {
      ...at(3),
      id: "algebra-subtract",
      author: "tutor",
      kind: "annotation",
      x: 220,
      y: 104,
      content: { text: "Take 1 away from both sides", width: 240 },
    },
    {
      ...at(4),
      id: "algebra-simplified",
      author: "tutor",
      kind: "math",
      x: 0,
      y: 208,
      content: { latex: "2x = 6" },
    },
    {
      ...at(5),
      id: "algebra-underline",
      author: "tutor",
      kind: "stroke",
      x: 2,
      y: 256,
      content: {
        points: [
          [0, 3, 0.5],
          [24, 1, 0.5],
          [48, 3, 0.5],
          [72, 0, 0.5],
          [96, 2, 0.5],
        ],
        size: 4,
        simulatePressure: false,
      },
    },
    {
      ...at(6),
      id: "algebra-turn",
      author: "tutor",
      kind: "annotation",
      x: 220,
      y: 208,
      content: { text: "Your turn: what do you do to both sides next?", width: 240 },
    },
  ],
};

export const transcripts: Record<string, TranscriptLine[]> = {
  [ALGEBRA_BOARD_ID]: [
    {
      id: "algebra-line-1",
      speaker: "learner",
      text: "I can get the answer by guessing, but I don’t see why the steps work.",
    },
    {
      id: "algebra-line-2",
      speaker: "tutor",
      text: "An equation says both sides are equal. Change both sides the same way and they stay equal.",
    },
    {
      id: "algebra-line-3",
      speaker: "tutor",
      text: "Taking 1 from each side leaves 2x on its own, so 2x = 6.",
    },
  ],
};
