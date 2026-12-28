import { suggestedProblem } from "@/fixtures/scenarios";

import { api } from "./http";
import { copyDocumentsForOwner, localDocuments, setDocumentOwner } from "./local-documents";
import { mockServices } from "./mock";
import {
  ServiceError,
  type Board,
  type BoardService,
  type Course,
  type CourseService,
  type IdentityService,
  type QuestionInput,
  type Services,
  type Session,
} from "./types";

type SessionPayload = Session & { storageKey?: string; expiresAt?: string };

let lastStorageKey = "guest:anonymous";

export function currentStorageKey() {
  return lastStorageKey;
}

function remember(session: SessionPayload): Session {
  if (session.storageKey) lastStorageKey = session.storageKey;
  if (session.kind === "learner") {
    return { kind: "learner", id: session.id, displayName: session.displayName };
  }
  if (session.kind === "expired") {
    return { kind: "expired", displayName: session.displayName };
  }
  return { kind: "guest" };
}

async function ensureSession(): Promise<SessionPayload> {
  const session = await api<SessionPayload>("/v1/session");
  remember(session);
  setDocumentOwner(lastStorageKey);
  return session;
}

const identity: IdentityService = {
  getSession: async () => remember(await ensureSession()),
  signInDemo: async () => {
    throw new ServiceError("unavailable", "Demo sign-in is disabled.");
  },
  requestSignInCode: async (email) => {
    await ensureSession();
    return api<{ ok: true; delivery: string }>("/v1/auth/request-code", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },
  readLocalSignInCode: async (email) => {
    const result = await api<{ code: string }>(
      `/v1/auth/local-mailbox?email=${encodeURIComponent(email)}`,
    );
    return result.code;
  },
  verifySignIn: async (email, code) => {
    const previousKey = lastStorageKey;
    const session = await api<SessionPayload>("/v1/auth/verify", {
      method: "POST",
      body: JSON.stringify({ email, code }),
    });
    const remembered = remember(session);
    try {
      await copyDocumentsForOwner(previousKey, lastStorageKey);
    } catch {
      throw new ServiceError(
        "storage",
        "Signed in, but the board copy on this device could not be moved. It is still here.",
      );
    }
    return { session: remembered, previousKey, nextKey: lastStorageKey };
  },
  signOut: async () => {
    const session = await api<SessionPayload>("/v1/auth/sign-out", { method: "POST" });
    remember(session);
  },
};

const courses: CourseService = {
  getSuggestedProblem: async () => suggestedProblem,
  list: async () => {
    await ensureSession();
    return api<Course[]>("/v1/courses");
  },
  create: async (title) => {
    await ensureSession();
    return api<Course>("/v1/courses", {
      method: "POST",
      headers: { "idempotency-key": crypto.randomUUID() },
      body: JSON.stringify({ title }),
    });
  },
  rename: async (id, title) =>
    api<Course>(`/v1/courses/${id}`, { method: "PATCH", body: JSON.stringify({ title }) }),
};

const boards: BoardService = {
  createFromQuestion: async (input: QuestionInput) => {
    await ensureSession();
    const question = input.question.trim();
    if (!question) throw new ServiceError("invalid", "A lesson needs a question.");
    return api<Board>("/v1/boards", {
      method: "POST",
      headers: { "idempotency-key": crypto.randomUUID() },
      body: JSON.stringify({ ...input, question, kind: "question" }),
    });
  },
  createBlank: async () => {
    await ensureSession();
    return api<Board>("/v1/boards", {
      method: "POST",
      headers: { "idempotency-key": crypto.randomUUID() },
      body: JSON.stringify({ kind: "blank", question: "", mode: "learn", sources: [] }),
    });
  },
  get: async (id) => {
    await ensureSession();
    try {
      return await api<Board>(`/v1/boards/${id}`);
    } catch (error) {
      if (error instanceof ServiceError && error.code === "not-found") return null;
      throw error;
    }
  },
  list: async () => {
    await ensureSession();
    return api<Board[]>("/v1/boards");
  },
  getResumable: async () => {
    const list = await boards.list();
    return list[0] ?? null;
  },
  rename: async (id, question) =>
    api<Board>(`/v1/boards/${id}`, { method: "PATCH", body: JSON.stringify({ question }) }),
  remove: async (id) => {
    await api(`/v1/boards/${id}`, { method: "DELETE" });
  },
  assignCourse: async (id, courseId) =>
    api<Board>(`/v1/boards/${id}`, { method: "PATCH", body: JSON.stringify({ courseId }) }),
  claim: async (id) =>
    api<Board>(`/v1/boards/${id}/claim`, {
      method: "POST",
      headers: { "idempotency-key": `claim:${id}` },
    }),
};

const productionLocked: Pick<Services, "tutoring" | "checks" | "review" | "billing" | "usage"> = {
  tutoring: {
    open: async () => {
      throw new ServiceError("unavailable", "Tutoring is not available in this build.");
    },
    respond: async () => {
      throw new ServiceError("unavailable", "Tutoring is not available in this build.");
    },
  },
  checks: {
    listForBoard: async () => [],
    checkStep: async () => {
      throw new ServiceError("unavailable", "Step checking is not available in this build.");
    },
  },
  review: {
    listDue: async () => [],
    get: async () => null,
    getHint: async () => {
      throw new ServiceError("unavailable", "Review is not available in this build.");
    },
    submit: async () => {
      throw new ServiceError("unavailable", "Review is not available in this build.");
    },
  },
  billing: {
    listPlans: async () => mockServices.billing.listPlans(),
  },
  usage: {
    get: async () => ({ minutesRemaining: null, isLow: false }),
  },
};

export function createConnectedServices(options: { production: boolean }): Services {
  const rest = options.production ? productionLocked : mockServices;
  return {
    identity,
    courses,
    boards,
    documents: {
      load: async (board) => {
        await ensureSession();
        return localDocuments.load(board);
      },
      save: async (doc, storedRevision) => {
        await ensureSession();
        return localDocuments.save(doc, storedRevision);
      },
      saveViewport: async (boardId, viewport) => {
        await ensureSession();
        return localDocuments.saveViewport(boardId, viewport);
      },
      takeAll: async () => {
        await ensureSession();
        return localDocuments.takeAll();
      },
      restoreAll: async (snapshot) => {
        await ensureSession();
        return localDocuments.restoreAll(snapshot);
      },
    },
    sources: mockServices.sources,
    tutoring: rest.tutoring,
    checks: rest.checks,
    review: rest.review,
    usage: rest.usage,
    billing: rest.billing,
    connection: mockServices.connection,
    demo: mockServices.demo,
  };
}
