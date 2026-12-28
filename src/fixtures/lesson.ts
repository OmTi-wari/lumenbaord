import type { LessonLine } from "@/lib/lesson/schema";
import type { ReviewProblem, Source } from "@/services/types";

export const LESSON_ID = "distribution";
export const LESSON_START = "2(x + 3) = 14";
/** Non-breaking spaces keep the equation on one line. */
export const LESSON_QUESTION =
  "Two tickets cost $14 in total. Each one includes a $3 booking fee. Solve 2(x\u00a0+\u00a03)\u00a0=\u00a014 to find the price before the fee.";

const DISTRIBUTE = {
  rule: "A number in front of brackets multiplies every term inside them.",
  ruleMath: "a(b + c) = ab + ac",
};

export const lessonLines: LessonLine[] = [
  {
    id: "partial",
    latex: "2x + 3 = 14",
    left: ["2x+3", "2*x+3", "3+2x", "3+2*x"],
    right: ["14"],
    requires: [],
    result: {
      status: "needs-correction",
      message: "The two lines aren’t equal. Look at how the brackets were opened.",
      detail: {
        before: LESSON_START,
        yours: "2x + 3 = 14",
        evidence: "Try x = 1. The left side was 2(1 + 3) = 8, but yours gives 2 × 1 + 3 = 5.",
        ...DISTRIBUTE,
      },
    },
  },
  {
    id: "expanded",
    latex: "2x + 6 = 14",
    left: ["2x+6", "2*x+6", "6+2x", "6+2*x", "2x+2*3", "2*x+2*3", "2(x)+2(3)"],
    right: ["14"],
    requires: [],
    result: {
      status: "verified",
      message: "The 2 multiplies x and 3.",
      detail: {
        before: LESSON_START,
        yours: "2x + 6 = 14",
        evidence: "2 × x is 2x and 2 × 3 is 6. With x = 1, both left sides are 8.",
        ...DISTRIBUTE,
      },
    },
  },
  {
    id: "divided",
    latex: "x + 3 = 7",
    left: ["x+3", "3+x", "(x+3)"],
    right: ["7", "14/2"],
    requires: [],
    result: {
      status: "verified",
      message: "Both sides were divided by 2.",
      detail: {
        before: LESSON_START,
        yours: "x + 3 = 7",
        evidence: "2(x + 3) ÷ 2 is x + 3, and 14 ÷ 2 is 7.",
        rule: "Dividing both sides by the same number, other than zero, keeps them equal.",
        ruleMath: "ab = c \\;\\Rightarrow\\; b = \\frac{c}{a}",
      },
    },
  },
  {
    id: "isolated",
    latex: "2x = 8",
    left: ["2x", "2*x"],
    right: ["8", "14-6"],
    requires: ["expanded"],
    result: {
      status: "verified",
      message: "6 was taken away from both sides.",
      detail: {
        before: "2x + 6 = 14",
        yours: "2x = 8",
        evidence: "2x + 6 − 6 is 2x, and 14 − 6 is 8.",
        rule: "Taking the same number from both sides keeps them equal.",
        ruleMath: "a + b = c \\;\\Rightarrow\\; a = c - b",
      },
    },
  },
  {
    id: "solved",
    latex: "x = 4",
    left: ["x"],
    right: ["4", "7-3", "8/2"],
    requires: ["divided", "isolated"],
    result: {
      status: "verified",
      message: "x is on its own, and it fits the first line.",
      detail: {
        before: LESSON_START,
        yours: "x = 4",
        evidence: "Put 4 back in: 2(4 + 3) = 2 × 7 = 14.",
        rule: "A solution makes the first equation true.",
        ruleMath: "2(4 + 3) = 14",
      },
    },
  },
];

/** Reads like a scan where the 6 could be a letter. */
export const UNCLEAR_SAMPLE = "2x + b = 14";

interface TutorHelp {
  question: string;
  hint: { say: string; partial: string };
  worked: { say: string; latex: string }[];
}

const SOLVE_LAST = { say: "Divide both sides by 2. That gives x = 4.", latex: "x = 4" };

const opening: TutorHelp = {
  question: "What does the 2 multiply inside the brackets?",
  hint: {
    say: "The 2 is outside the brackets, so it multiplies both parts inside. Fill in the gap.",
    partial: "2x + \\square = 14",
  },
  worked: [
    { say: "Multiply both parts in the brackets by 2.", latex: "2x + 6 = 14" },
    { say: "Take 6 away from both sides.", latex: "2x = 8" },
    SOLVE_LAST,
  ],
};

/** What the tutor can say, by the last line that was checked. */
export const tutorHelp: Record<string, TutorHelp> = {
  start: opening,
  partial: opening,
  expanded: {
    question: "What can you take away from both sides to leave 2x?",
    hint: { say: "The 6 is added to 2x. Take it from both sides.", partial: "2x = 14 - \\square" },
    worked: [{ say: "Take 6 away from both sides.", latex: "2x = 8" }, SOLVE_LAST],
  },
  divided: {
    question: "What can you take away from both sides to leave x?",
    hint: { say: "The 3 is added to x. Take it from both sides.", partial: "x = 7 - \\square" },
    worked: [{ say: "Take 3 away from both sides.", latex: "x = 4" }],
  },
  isolated: {
    question: "What can you divide both sides by to leave x?",
    hint: { say: "2x means 2 times x. Undo the multiplying.", partial: "x = 8 \\div \\square" },
    worked: [SOLVE_LAST],
  },
  solved: {
    question: "What do you get when you put 4 back into the first line?",
    hint: { say: "Put 4 where x was and work out the left side.", partial: "2(4 + 3) = \\square" },
    worked: [{ say: "Put 4 back in to test it.", latex: "2(4 + 3) = 14" }],
  },
};

export const mockSource: Source = {
  id: "demo-algebra-basics",
  name: "Algebra basics.pdf",
  sizeBytes: 61_400,
  pages: [
    "An equation says two amounts are equal. Doing the same thing to both sides keeps them equal.",
    "To open brackets, multiply every term inside by the number in front: 4(x + 2) = 4x + 8.",
    "To test an answer, put it back into the first equation. Both sides should give the same number.",
  ],
};

export const REVIEW_ID = "brackets-practice";

export const reviewProblems: (ReviewProblem & { answer: number; hint: string })[] = [
  {
    id: REVIEW_ID,
    title: "Try another",
    latex: "3(x + 2) = 21",
    answer: 5,
    hint: "The 3 multiplies both x and 2. You could also start by dividing both sides by 3.",
  },
];
