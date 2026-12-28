import {
  LESSON_ID,
  LESSON_QUESTION,
  LESSON_START,
  lessonLines,
  mockSource,
  REVIEW_ID,
  reviewProblems,
  tutorHelp,
  UNCLEAR_SAMPLE,
} from "@/fixtures/lesson";
import { matchLine, normalizeMath } from "@/lib/lesson/math";
import {
  unverified,
  type CheckResult,
  type TutorCue,
  type TutorMark,
  type TutorTurn,
} from "@/lib/lesson/schema";

import type { LessonScript, StepCheckRequest, TutorRequest } from "./types";

const lesson: LessonScript = {
  id: LESSON_ID,
  start: LESSON_START,
  lines: lessonLines,
  unclearSample: UNCLEAR_SAMPLE,
  source: mockSource,
  reviewId: REVIEW_ID,
};

const plainSpaces = (text: string) => text.replace(/\s+/g, " ").trim();

/** Only the example question has a script. */
export const lessonFor = (question: string | undefined): LessonScript | null =>
  question && plainSpaces(question) === plainSpaces(LESSON_QUESTION) ? lesson : null;

export function checkLine({ latex, verified }: StepCheckRequest): CheckResult {
  const line = matchLine(latex, lessonLines);
  if (!line) {
    return unverified(
      `This demo only knows the steps for ${LESSON_START}. Look at that line again, or pick a sample step.`,
    );
  }
  if (line.requires.length > 0 && !line.requires.some((id) => verified.includes(id))) {
    return unverified(`That line comes later. First check a step that follows ${LESSON_START}.`);
  }
  const { detail } = line.result;
  return {
    ...line.result,
    lineId: line.id,
    detail: detail && { ...detail, yours: latex },
  };
}

const say = (text: string): TutorCue => ({
  kind: "say",
  text,
  ms: Math.max(1600, text.length * 55),
});
const mark = (content: TutorMark): TutorCue => ({ kind: "mark", mark: content, ms: 500 });
const pause: TutorCue = { kind: "pause", ms: 700 };

const UNDERSTOOD = /both|everything|each|all|x and (the )?(3|three)|(3|three) (too|as well)/i;

export function scriptTurn({ help, lineId, reason }: TutorRequest): TutorTurn {
  const lines = tutorHelp[lineId ?? "start"] ?? tutorHelp["start"];
  if (!lines) return { cues: [] };
  const ask = [say(lines.question), mark({ type: "note", text: lines.question })];

  if (reason.type === "reply") {
    const opening = lineId === null || lineId === "partial";
    const understood = opening && UNDERSTOOD.test(reason.text);
    if (help === "strict") {
      return {
        cues: [pause, say(understood ? "So what do 2 × x and 2 × 3 give?" : lines.question)],
      };
    }
    return {
      cues: [
        pause,
        say(
          understood
            ? "Yes, the 2 multiplies x and it multiplies 3. Write that as your next line."
            : `This demo only follows the example. Look at ${LESSON_START} again, or pick a sample step.`,
        ),
      ],
    };
  }

  const hint = [say(lines.hint.say), mark({ type: "math", latex: lines.hint.partial })];
  const worked = lines.worked.flatMap((step) => [
    say(step.say),
    mark({ type: "math", latex: step.latex }),
  ]);
  const support = { strict: ask, copilot: hint, worked }[help];

  if (reason.type === "checked" && lineId === "partial") {
    return {
      cues: [
        pause,
        mark({ type: "underline", tokens: ["+", "3"] }),
        ...ask,
        ...(help === "strict" ? [] : support),
      ],
    };
  }
  return { cues: [pause, ...support] };
}

export function findReview(id: string) {
  const problem = reviewProblems.find((item) => item.id === id);
  return problem ? { id: problem.id, title: problem.title, latex: problem.latex } : null;
}

export const reviewHint = (id: string) =>
  reviewProblems.find((item) => item.id === id)?.hint ?? "Look at the first line again.";

export function checkAnswer(id: string, answer: string): CheckResult {
  const problem = reviewProblems.find((item) => item.id === id);
  const written = normalizeMath(answer);
  const value = /^(?:x=)?(-?\d+(?:\.\d+)?)(?:=x)?$/.exec(written)?.[1];
  if (!problem || value === undefined) {
    return unverified(`Write your answer as a number, such as x = 10, for ${problem?.latex}.`);
  }
  const x = Number(value);
  const left = Number((3 * (x + 2)).toFixed(4));
  const correct = x === problem.answer;
  return {
    status: correct ? "verified" : "needs-correction",
    lineId: problem.id,
    message: correct
      ? "Your answer fits the equation."
      : "Your answer doesn’t fit the equation yet.",
    detail: {
      before: problem.latex,
      yours: `x = ${value}`,
      evidence: `Put ${value} back in: 3(${value} + 2) = ${left}${correct ? "" : ", not 21"}.`,
      rule: "A solution makes the first equation true.",
      ruleMath: problem.latex,
    },
  };
}
