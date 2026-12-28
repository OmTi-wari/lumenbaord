import { transcripts } from "@/fixtures/board-docs";
import { plans, scenarios, suggestedProblem } from "@/fixtures/scenarios";
import { SCENARIO_IDS } from "@/lib/demo-scenarios";
import { getDemoState, setDemoState, setScenario } from "@/lib/demo-store";

import { localDocuments } from "./local-documents";
import {
  checkAnswer,
  checkLine,
  findReview,
  lessonFor,
  reviewHint,
  scriptTurn,
} from "./scripted-tutor";
import { ServiceError, type Board, type Services } from "./types";

const TIMEOUT_MS = 1200;
/** Long enough to see that something is being checked. */
const REPLY_MS = 500;

const currentScenario = () => scenarios[getDemoState().scenarioId];

interface RemoteNeeds {
  delay?: number;
  /** Fails once a sign-in has expired. Guests may still call it. */
  session?: boolean;
  /** Fails when no tutoring minutes are left. */
  minutes?: boolean;
}

/** Calls that would need the network fail the way the selected fixture says. */
async function remote<T>(read: () => T, needs: RemoteNeeds = {}): Promise<T> {
  const { connection, session, usage } = currentScenario();
  if (connection === "offline") throw new ServiceError("offline", "You are offline.");
  if (connection === "timeout") {
    await new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS));
    throw new ServiceError("timeout", "The request took too long.");
  }
  if (needs.delay) await new Promise((resolve) => setTimeout(resolve, needs.delay));
  if (needs.session && session.kind === "expired") {
    throw new ServiceError("signed-out", "The demo sign-in has expired.");
  }
  if (needs.minutes && usage.minutesRemaining === 0) {
    throw new ServiceError("no-minutes", "No tutoring minutes are left.");
  }
  return read();
}

const TUTOR = { delay: REPLY_MS, session: true, minutes: true };
const CHECK = { delay: REPLY_MS, session: true };

const listBoards = () =>
  [...getDemoState().boards, ...currentScenario().boards].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

const findBoard = (id: string) => listBoards().find((board) => board.id === id) ?? null;

function saveBoard(input: Omit<Board, "id" | "createdAt">): Board {
  const board: Board = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  const state = getDemoState();
  setDemoState({ ...state, boards: [board, ...state.boards] });
  return board;
}

export const mockServices: Services = {
  identity: {
    getSession: async () => currentScenario().session,
    signInDemo: async (profile) => {
      setScenario(profile);
      return scenarios[profile].session;
    },
    signOut: async () => setScenario("guest"),
  },
  courses: {
    getSuggestedProblem: async () => suggestedProblem,
    list: () => remote(() => currentScenario().courses),
  },
  boards: {
    createFromQuestion: async (input) => {
      const question = input.question.trim();
      if (!question) throw new ServiceError("invalid", "A lesson needs a question.");
      return saveBoard({ ...input, question, kind: "question" });
    },
    createBlank: async () => saveBoard({ kind: "blank", question: "", mode: "learn", sources: [] }),
    get: async (id) => findBoard(id),
    list: async () => listBoards(),
    getResumable: async () => listBoards()[0] ?? null,
  },
  documents: {
    ...localDocuments,
    save: async (doc, storedRevision) => {
      if (currentScenario().storage === "full") {
        throw new ServiceError("storage", "This device is out of space.");
      }
      return localDocuments.save(doc, storedRevision);
    },
  },
  sources: {
    attach: async (file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      sizeBytes: file.size,
    }),
  },
  tutoring: {
    open: async (boardId) => {
      const lesson = lessonFor(findBoard(boardId)?.question);
      // The script ships with the app, so it opens without a connection.
      if (lesson) return { boardId, lesson, transcript: [] };
      return remote(() => ({ boardId, lesson, transcript: transcripts[boardId] ?? [] }));
    },
    respond: (request) => remote(() => scriptTurn(request), TUTOR),
  },
  checks: {
    checkStep: (request) => remote(() => checkLine(request), CHECK),
    listForBoard: (boardId) =>
      remote(() => currentScenario().checks.filter((check) => check.boardId === boardId)),
  },
  review: {
    get: async (id) => findReview(id),
    getHint: (id) => remote(() => reviewHint(id), TUTOR),
    submit: (id, answer) => remote(() => checkAnswer(id, answer), CHECK),
    listDue: () => remote(() => currentScenario().reviews),
  },
  usage: {
    get: () => remote(() => currentScenario().usage),
  },
  billing: {
    listPlans: () => remote(() => plans),
  },
  connection: {
    get: async () => (currentScenario().connection === "offline" ? "offline" : "online"),
  },
  demo: {
    listStates: () => SCENARIO_IDS.map((id) => ({ id, label: scenarios[id].label })),
    select: (id) => {
      const known = SCENARIO_IDS.find((candidate) => candidate === id);
      if (known) setScenario(known);
    },
  },
};
