import { z } from "zod";

export const helpLevelSchema = z.enum(["strict", "copilot", "worked"]);

export const checkResultSchema = z.object({
  status: z.enum(["verified", "needs-correction", "unverified"]),
  /** The known line this matched, or null when nothing was compared. */
  lineId: z.string().nullable(),
  message: z.string(),
  detail: z
    .object({
      before: z.string(),
      yours: z.string(),
      evidence: z.string(),
      rule: z.string(),
      ruleMath: z.string(),
    })
    .nullable(),
});

export const stepCheckSchema = z.object({
  objectId: z.string(),
  /** The exact line that was checked. A different line on the board makes this out of date. */
  latex: z.string(),
  result: checkResultSchema,
});

export const transcriptEntrySchema = z.object({
  id: z.string(),
  speaker: z.enum(["learner", "tutor"]),
  text: z.string(),
  /** Position on the demo clock, which only runs while someone is talking. */
  atMs: z.number(),
  stopped: z.boolean(),
});

export const lessonRecordSchema = z.object({
  help: helpLevelSchema,
  clockMs: z.number(),
  transcript: z.array(transcriptEntrySchema),
  checks: z.array(stepCheckSchema),
});

export const reviewRecordSchema = z.object({
  answer: z.string(),
  guided: z.boolean(),
  hint: z.string().nullable(),
  result: checkResultSchema.nullable(),
});

export type HelpLevel = z.infer<typeof helpLevelSchema>;
export type CheckResult = z.infer<typeof checkResultSchema>;
export type StepCheck = z.infer<typeof stepCheckSchema>;
export type StepStatus = CheckResult["status"] | "checking";
export type TranscriptEntry = z.infer<typeof transcriptEntrySchema>;
export type LessonRecord = z.infer<typeof lessonRecordSchema>;
export type ReviewRecord = z.infer<typeof reviewRecordSchema>;

export const emptyLesson: LessonRecord = { help: "strict", clockMs: 0, transcript: [], checks: [] };
export const emptyReview: ReviewRecord = { answer: "", guided: false, hint: null, result: null };

export const unverified = (message: string): CheckResult => ({
  status: "unverified",
  lineId: null,
  message,
  detail: null,
});

/** One line the demo knows, with every way of writing each side. */
export interface LessonLine {
  id: string;
  latex: string;
  left: string[];
  right: string[];
  /** Lines of which one must be verified first. Empty for a first step. */
  requires: string[];
  result: Omit<CheckResult, "lineId">;
}

export type TutorMark =
  | { type: "underline"; tokens: string[] }
  | { type: "note"; text: string }
  | { type: "math"; latex: string };

export type TutorCue =
  | { kind: "pause"; ms: number }
  | { kind: "say"; text: string; ms: number }
  | { kind: "mark"; mark: TutorMark; ms: number };

export interface TutorTurn {
  cues: TutorCue[];
}
