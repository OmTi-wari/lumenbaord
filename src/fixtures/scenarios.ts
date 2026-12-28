import { ALGEBRA_BOARD_ID } from "./board-docs";
import { LESSON_QUESTION, REVIEW_ID } from "./lesson";
import type { ScenarioId } from "@/lib/demo-scenarios";
import type {
  Board,
  Check,
  Course,
  Plan,
  ReviewItem,
  Session,
  SuggestedProblem,
  Usage,
} from "@/services/types";

export interface Scenario {
  label: string;
  connection: "online" | "offline" | "timeout";
  /** "full" makes every local save fail. */
  storage: "ok" | "full";
  session: Session;
  usage: Usage;
  boards: Board[];
  courses: Course[];
  checks: Check[];
  reviews: ReviewItem[];
}

const guest: Scenario = {
  label: "Guest",
  connection: "online",
  storage: "ok",
  session: { kind: "guest" },
  usage: { minutesRemaining: null, isLow: false },
  boards: [],
  courses: [],
  checks: [],
  reviews: [],
};

const returningBoard: Board = {
  id: "demo-sample-size",
  kind: "question",
  question: "Why does a larger sample make a survey’s margin of error smaller?",
  mode: "learn",
  sources: [],
  createdAt: "2026-12-20T18:30:00.000Z",
};

const algebraBoard: Board = {
  id: ALGEBRA_BOARD_ID,
  kind: "question",
  question: "Solve 2x + 1 = 7. What does each step do?",
  mode: "learn",
  sources: [
    {
      id: "demo-balancing",
      name: "Balancing equations.pdf",
      sizeBytes: 48_200,
      excerpt: "Doing the same thing to both sides of an equation keeps it true.",
    },
  ],
  createdAt: "2026-12-26T18:30:00.000Z",
};

export const scenarios: Record<ScenarioId, Scenario> = {
  guest,
  new: {
    ...guest,
    label: "New learner",
    session: { kind: "learner", id: "demo-new", displayName: "Priya" },
  },
  returning: {
    ...guest,
    label: "Returning learner",
    session: { kind: "learner", id: "demo-returning", displayName: "Marcus" },
    boards: [algebraBoard, returningBoard],
    courses: [
      { id: "demo-algebra", title: "Algebra refresher", boardIds: [algebraBoard.id] },
      { id: "demo-statistics", title: "Everyday statistics", boardIds: [returningBoard.id] },
    ],
    checks: [
      {
        id: "demo-check",
        boardId: returningBoard.id,
        prompt: "What happens to the margin of error when the sample is four times larger?",
        status: "open",
      },
    ],
    reviews: [
      {
        id: REVIEW_ID,
        boardId: algebraBoard.id,
        prompt: "Solve 3(x + 2) = 21.",
        dueAt: "2026-12-28T09:00:00.000Z",
      },
    ],
  },
  expired: {
    ...guest,
    label: "Expired sign-in",
    session: { kind: "expired", displayName: "Marcus" },
  },
  offline: { ...guest, label: "Offline", connection: "offline" },
  timeout: { ...guest, label: "Timeout", connection: "timeout" },
  "low-minutes": {
    ...guest,
    label: "Low minutes",
    session: { kind: "learner", id: "demo-low", displayName: "Elena" },
    usage: { minutesRemaining: 3, isLow: true },
  },
  "no-minutes": {
    ...guest,
    label: "No minutes",
    session: { kind: "learner", id: "demo-none", displayName: "Elena" },
    usage: { minutesRemaining: 0, isLow: true },
  },
  "save-failure": { ...guest, label: "Save failure", storage: "full" },
};

export const suggestedProblem: SuggestedProblem = {
  id: "ticket-fees",
  mode: "learn",
  topic: "Prices and fees",
  question: LESSON_QUESTION,
  picture: { groups: 2, parts: ["x", "$3"], total: "$14" },
};

export const plans: Plan[] = [
  {
    id: "guest",
    name: "Guest",
    summary: "Start a board without an account. Drafts stay in this browser.",
    priceLabel: null,
  },
  {
    id: "learner",
    name: "Learner",
    summary: "Keep your boards with an account and come back to them later.",
    priceLabel: null,
  },
];
