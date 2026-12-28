import { randomUUID } from "node:crypto";

import type { BackendConfig } from "./config";
import type { AppDatabase } from "./db";
import { ApiError, jsonError } from "./errors";
import { codesMatch, createSignInCode, hashCode, readLocalMailbox, type MailAdapter } from "./mail";

const COOKIE = "lb_session";

type OwnerKind = "guest" | "learner";

interface SessionRow {
  id: string;
  user_id: string | null;
  kind: "guest" | "learner";
  display_name: string | null;
  expires_at: number;
  created_at: number;
  claimed_by: string | null;
  revoked_at: number | null;
}

interface UserRow {
  id: string;
  email: string;
  display_name: string;
}

interface BoardRow {
  id: string;
  owner_id: string;
  owner_kind: OwnerKind;
  course_id: string | null;
  kind: "question" | "blank";
  question: string;
  mode: "learn" | "homework" | "exam";
  sources_json: string;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

interface CourseRow {
  id: string;
  owner_id: string;
  owner_kind: OwnerKind;
  title: string;
  created_at: number;
  deleted_at: number | null;
}

interface Actor {
  session: SessionRow;
  ownerId: string;
  ownerKind: OwnerKind;
  expired: boolean;
}

export interface ApiContext {
  config: BackendConfig;
  db: AppDatabase;
  mail: MailAdapter;
}

function cookieHeader(sessionId: string, maxAgeSec: number, secure: boolean): string {
  const parts = [
    `${COOKIE}=${sessionId}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSec}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

function clearCookie(secure: boolean): string {
  return cookieHeader("", 0, secure);
}

function readCookie(request: Request): string | null {
  const raw = request.headers.get("cookie");
  if (!raw) return null;
  for (const part of raw.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === COOKIE) return rest.join("=") || null;
  }
  return null;
}

function json(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(data, { status, headers });
}

function parseSources(raw: string) {
  try {
    const value = JSON.parse(raw) as unknown;
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function publicBoard(row: BoardRow) {
  return {
    id: row.id,
    kind: row.kind,
    question: row.question,
    mode: row.mode,
    sources: parseSources(row.sources_json),
    createdAt: new Date(row.created_at).toISOString(),
    courseId: row.course_id,
  };
}

function publicCourse(db: AppDatabase, row: CourseRow) {
  const boards = db.all<{ id: string }>(
    "SELECT id FROM boards WHERE course_id = ? AND deleted_at IS NULL ORDER BY created_at DESC",
    [row.id],
  );
  return { id: row.id, title: row.title, boardIds: boards.map((board) => board.id) };
}

function ownerOf(session: SessionRow): { ownerId: string; ownerKind: OwnerKind } {
  if (session.kind === "learner" && session.user_id) {
    return { ownerId: session.user_id, ownerKind: "learner" };
  }
  return { ownerId: session.id, ownerKind: "guest" };
}

function loadSession(db: AppDatabase, id: string | null): SessionRow | null {
  if (!id) return null;
  return db.get<SessionRow>("SELECT * FROM sessions WHERE id = ?", [id]) ?? null;
}

function createGuestSession(db: AppDatabase, config: BackendConfig): SessionRow {
  const now = Date.now();
  const session: SessionRow = {
    id: randomUUID(),
    user_id: null,
    kind: "guest",
    display_name: null,
    expires_at: now + config.guestTtlMs,
    created_at: now,
    claimed_by: null,
    revoked_at: null,
  };
  db.run(
    `INSERT INTO sessions (id, user_id, kind, display_name, expires_at, created_at, claimed_by, revoked_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      session.id,
      session.user_id,
      session.kind,
      session.display_name,
      session.expires_at,
      session.created_at,
      session.claimed_by,
      session.revoked_at,
    ],
  );
  return session;
}

function sessionState(session: SessionRow | null, now: number): "missing" | "expired" | "active" {
  if (!session || session.revoked_at) return "missing";
  if (session.expires_at <= now) return "expired";
  return "active";
}

function requireActor(db: AppDatabase, request: Request, allowExpired = false): Actor {
  const session = loadSession(db, readCookie(request));
  const state = sessionState(session, Date.now());
  if (!session || state === "missing") throw new ApiError("signed-out", "Sign in to continue.");
  if (state === "expired" && !allowExpired) {
    throw new ApiError("signed-out", "Your sign-in expired.");
  }
  return { session, ...ownerOf(session), expired: state === "expired" };
}

function assertSameOrigin(request: Request) {
  if (request.method === "GET" || request.method === "HEAD") return;
  const origin = request.headers.get("origin");
  if (!origin) return;
  const host = request.headers.get("host");
  try {
    if (host && new URL(origin).host !== host) {
      throw new ApiError("forbidden", "This request came from another site.");
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("forbidden", "This request came from another site.");
  }
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const value = (await request.json()) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      throw new ApiError("invalid", "Send a JSON object.");
    }
    return value as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("invalid", "Send a JSON object.");
  }
}

function ownedBoard(db: AppDatabase, actor: Actor, id: string, includeDeleted = false): BoardRow {
  const row = db.get<BoardRow>("SELECT * FROM boards WHERE id = ?", [id]);
  if (!row || (!includeDeleted && row.deleted_at) || row.owner_id !== actor.ownerId) {
    throw new ApiError("not-found", "This board isn’t here.");
  }
  return row;
}

function ownedCourse(db: AppDatabase, actor: Actor, id: string): CourseRow {
  const row = db.get<CourseRow>("SELECT * FROM courses WHERE id = ?", [id]);
  if (!row || row.deleted_at || row.owner_id !== actor.ownerId) {
    throw new ApiError("not-found", "This binder isn’t here.");
  }
  return row;
}

function rememberIdempotency(
  db: AppDatabase,
  ownerId: string,
  key: string | null,
  method: string,
  path: string,
  status: number,
  body: unknown,
) {
  if (!key) return;
  db.run(
    `INSERT OR IGNORE INTO idempotency (owner_id, key, method, path, status, body, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [ownerId, key, method, path, status, JSON.stringify(body), Date.now()],
  );
}

function replayIdempotency(
  db: AppDatabase,
  ownerId: string,
  key: string | null,
  method: string,
  path: string,
): Response | null {
  if (!key) return null;
  const row = db.get<{ method: string; path: string; status: number; body: string }>(
    "SELECT method, path, status, body FROM idempotency WHERE owner_id = ? AND key = ?",
    [ownerId, key],
  );
  if (!row) return null;
  if (row.method !== method || row.path !== path) {
    throw new ApiError("conflict", "This retry key was already used for another write.");
  }
  return new Response(row.body, {
    status: row.status,
    headers: { "content-type": "application/json" },
  });
}

function sessionPayload(db: AppDatabase, session: SessionRow | null) {
  const now = Date.now();
  const state = sessionState(session, now);
  if (!session || state === "missing") {
    return { kind: "guest" as const, storageKey: "guest:anonymous" };
  }
  if (state === "expired") {
    return {
      kind: "expired" as const,
      displayName: session.display_name ?? "Learner",
      storageKey: session.user_id ? `user:${session.user_id}` : `guest:${session.id}`,
    };
  }
  if (session.kind === "learner" && session.user_id) {
    const user = db.get<UserRow>("SELECT * FROM users WHERE id = ?", [session.user_id]);
    return {
      kind: "learner" as const,
      id: session.user_id,
      displayName: user?.display_name ?? session.display_name ?? "Learner",
      storageKey: `user:${session.user_id}`,
      expiresAt: new Date(session.expires_at).toISOString(),
    };
  }
  return {
    kind: "guest" as const,
    storageKey: `guest:${session.id}`,
    expiresAt: new Date(session.expires_at).toISOString(),
  };
}

function displayNameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "Learner";
  return local.slice(0, 40) || "Learner";
}

function normalizeEmail(value: unknown): string {
  if (typeof value !== "string") throw new ApiError("invalid", "Enter an email address.");
  const email = value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError("invalid", "Enter an email address.");
  }
  return email;
}

function logSafe(event: string, requestId: string, extra: Record<string, string | number> = {}) {
  console.info(JSON.stringify({ event, requestId, ...extra }));
}

export async function handleApi(request: Request, ctx: ApiContext): Promise<Response> {
  const requestId = request.headers.get("x-request-id") || randomUUID();
  const url = new URL(request.url);
  const path = url.pathname;
  const secure = ctx.config.env === "production" || ctx.config.env === "staging";

  const withId = (response: Response) => {
    const headers = new Headers(response.headers);
    headers.set("x-request-id", requestId);
    return new Response(response.body, { status: response.status, headers });
  };

  try {
    assertSameOrigin(request);
    const response = await route(request, ctx, path, url, secure);
    return withId(response);
  } catch (error) {
    if (error instanceof ApiError) {
      logSafe("api_error", requestId, { code: error.code, path });
      return withId(jsonError(error, requestId));
    }
    logSafe("api_error", requestId, { code: "storage", path });
    return withId(
      jsonError(new ApiError("storage", "The request could not be completed."), requestId),
    );
  }
}

async function route(
  request: Request,
  ctx: ApiContext,
  path: string,
  url: URL,
  secure: boolean,
): Promise<Response> {
  const { db, config, mail } = ctx;
  const method = request.method.toUpperCase();

  if (method === "POST" && path === "/v1/guest-sessions") {
    const existing = loadSession(db, readCookie(request));
    const session =
      sessionState(existing, Date.now()) === "active" && existing
        ? existing
        : createGuestSession(db, config);
    return json(sessionPayload(db, session), 200, {
      "set-cookie": cookieHeader(session.id, Math.floor(config.guestTtlMs / 1000), secure),
    });
  }

  if (method === "GET" && path === "/v1/session") {
    let session = loadSession(db, readCookie(request));
    const headers: Record<string, string> = {};
    if (!session) {
      session = createGuestSession(db, config);
      headers["set-cookie"] = cookieHeader(
        session.id,
        Math.floor(config.guestTtlMs / 1000),
        secure,
      );
    }
    return json(sessionPayload(db, session), 200, headers);
  }

  if (method === "POST" && path === "/v1/auth/request-code") {
    if (config.mailAdapter !== "local" && config.env === "production") {
      throw new ApiError("unavailable", "Sign-in email is not configured.");
    }
    const body = await readJson(request);
    const email = normalizeEmail(body["email"]);
    const code = createSignInCode();
    db.run(
      `INSERT INTO auth_codes (email, code_hash, expires_at, attempts) VALUES (?, ?, ?, 0)
       ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, expires_at = excluded.expires_at, attempts = 0`,
      [email, hashCode(code, config.sessionSecret), Date.now() + config.authCodeTtlMs],
    );
    await mail.sendSignInCode(email, code);
    return json({ ok: true, delivery: config.mailAdapter === "local" ? "local-mailbox" : "email" });
  }

  if (method === "GET" && path === "/v1/auth/local-mailbox") {
    if (config.env === "production" || config.mailAdapter !== "local") {
      throw new ApiError("not-found", "Not found.");
    }
    const email = normalizeEmail(url.searchParams.get("email"));
    const code = readLocalMailbox(db, email);
    if (!code) throw new ApiError("not-found", "No local code is waiting.");
    return json({ email, code, delivery: "local-mailbox" });
  }

  if (method === "POST" && path === "/v1/auth/verify") {
    const body = await readJson(request);
    const email = normalizeEmail(body["email"]);
    const code = typeof body["code"] === "string" ? body["code"].trim() : "";
    const stored = db.get<{ code_hash: string; expires_at: number; attempts: number }>(
      "SELECT code_hash, expires_at, attempts FROM auth_codes WHERE email = ?",
      [email],
    );
    if (!stored || stored.expires_at <= Date.now()) {
      throw new ApiError("invalid", "That code is no longer valid.");
    }
    if (stored.attempts >= config.authCodeAttempts) {
      throw new ApiError("invalid", "Too many attempts. Request a new code.");
    }
    db.run("UPDATE auth_codes SET attempts = attempts + 1 WHERE email = ?", [email]);
    if (!codesMatch(stored.code_hash, hashCode(code, config.sessionSecret))) {
      throw new ApiError("invalid", "That code does not match.");
    }
    db.run("DELETE FROM auth_codes WHERE email = ?", [email]);

    let user = db.get<UserRow>("SELECT * FROM users WHERE email = ?", [email]);
    if (!user) {
      user = { id: randomUUID(), email, display_name: displayNameFromEmail(email) };
      db.run("INSERT INTO users (id, email, display_name, created_at) VALUES (?, ?, ?, ?)", [
        user.id,
        user.email,
        user.display_name,
        Date.now(),
      ]);
    }

    const previous = loadSession(db, readCookie(request));
    const now = Date.now();
    const learner: SessionRow = {
      id: randomUUID(),
      user_id: user.id,
      kind: "learner",
      display_name: user.display_name,
      expires_at: now + config.learnerTtlMs,
      created_at: now,
      claimed_by: null,
      revoked_at: null,
    };
    db.run(
      `INSERT INTO sessions (id, user_id, kind, display_name, expires_at, created_at, claimed_by, revoked_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        learner.id,
        learner.user_id,
        learner.kind,
        learner.display_name,
        learner.expires_at,
        learner.created_at,
        learner.claimed_by,
        learner.revoked_at,
      ],
    );

    if (previous && previous.kind === "guest" && !previous.claimed_by) {
      claimGuestBoards(db, previous, user.id);
    }

    return json(sessionPayload(db, learner), 200, {
      "set-cookie": cookieHeader(learner.id, Math.floor(config.learnerTtlMs / 1000), secure),
    });
  }

  if (method === "POST" && path === "/v1/auth/sign-out") {
    const session = loadSession(db, readCookie(request));
    if (session)
      db.run("UPDATE sessions SET revoked_at = ? WHERE id = ?", [Date.now(), session.id]);
    const guest = createGuestSession(db, config);
    return json(sessionPayload(db, guest), 200, {
      "set-cookie": cookieHeader(guest.id, Math.floor(config.guestTtlMs / 1000), secure),
    });
  }

  if (method === "GET" && path === "/v1/courses") {
    const actor = requireActor(db, request, true);
    const rows = db.all<CourseRow>(
      "SELECT * FROM courses WHERE owner_id = ? AND deleted_at IS NULL ORDER BY created_at DESC",
      [actor.ownerId],
    );
    return json(rows.map((row) => publicCourse(db, row)));
  }

  if (method === "POST" && path === "/v1/courses") {
    const actor = requireActor(db, request);
    const replay = replayIdempotency(
      db,
      actor.ownerId,
      request.headers.get("idempotency-key"),
      method,
      path,
    );
    if (replay) return replay;
    const body = await readJson(request);
    const title = typeof body["title"] === "string" ? body["title"].trim() : "";
    if (!title) throw new ApiError("invalid", "A binder needs a name.");
    const row: CourseRow = {
      id: randomUUID(),
      owner_id: actor.ownerId,
      owner_kind: actor.ownerKind,
      title,
      created_at: Date.now(),
      deleted_at: null,
    };
    db.run(
      "INSERT INTO courses (id, owner_id, owner_kind, title, created_at, deleted_at) VALUES (?, ?, ?, ?, ?, ?)",
      [row.id, row.owner_id, row.owner_kind, row.title, row.created_at, row.deleted_at],
    );
    const payload = publicCourse(db, row);
    rememberIdempotency(
      db,
      actor.ownerId,
      request.headers.get("idempotency-key"),
      method,
      path,
      201,
      payload,
    );
    return json(payload, 201);
  }

  const courseMatch = path.match(/^\/v1\/courses\/([^/]+)$/);
  if (courseMatch && method === "PATCH") {
    const actor = requireActor(db, request);
    const course = ownedCourse(db, actor, courseMatch[1] ?? "");
    const body = await readJson(request);
    const title = typeof body["title"] === "string" ? body["title"].trim() : "";
    if (!title) throw new ApiError("invalid", "A binder needs a name.");
    db.run("UPDATE courses SET title = ? WHERE id = ?", [title, course.id]);
    return json(publicCourse(db, { ...course, title }));
  }

  if (method === "GET" && path === "/v1/boards") {
    const actor = requireActor(db, request, true);
    const rows = db.all<BoardRow>(
      "SELECT * FROM boards WHERE owner_id = ? AND deleted_at IS NULL ORDER BY created_at DESC",
      [actor.ownerId],
    );
    return json(rows.map(publicBoard));
  }

  if (method === "POST" && path === "/v1/boards") {
    const actor = requireActor(db, request);
    const replay = replayIdempotency(
      db,
      actor.ownerId,
      request.headers.get("idempotency-key"),
      method,
      path,
    );
    if (replay) return replay;
    if (actor.ownerKind === "guest") {
      const count = db.get<{ n: number }>(
        "SELECT COUNT(*) AS n FROM boards WHERE owner_id = ? AND deleted_at IS NULL",
        [actor.ownerId],
      );
      if ((count?.n ?? 0) >= config.guestBoardLimit) {
        throw new ApiError(
          "invalid",
          "This guest session has reached its board limit. Sign in to keep more.",
        );
      }
    }
    const body = await readJson(request);
    const kind = body["kind"] === "blank" ? "blank" : "question";
    const question = typeof body["question"] === "string" ? body["question"].trim() : "";
    const mode = body["mode"] === "homework" || body["mode"] === "exam" ? body["mode"] : "learn";
    if (kind === "question" && !question)
      throw new ApiError("invalid", "A lesson needs a question.");
    const sources = Array.isArray(body["sources"]) ? body["sources"] : [];
    const now = Date.now();
    const row: BoardRow = {
      id: typeof body["id"] === "string" && body["id"] ? body["id"] : randomUUID(),
      owner_id: actor.ownerId,
      owner_kind: actor.ownerKind,
      course_id: typeof body["courseId"] === "string" ? body["courseId"] : null,
      kind,
      question: kind === "blank" ? "" : question,
      mode: kind === "blank" ? "learn" : mode,
      sources_json: JSON.stringify(sources),
      created_at: now,
      updated_at: now,
      deleted_at: null,
    };
    if (row.course_id) ownedCourse(db, actor, row.course_id);
    const existing = db.get<BoardRow>("SELECT * FROM boards WHERE id = ?", [row.id]);
    if (existing) {
      if (existing.owner_id !== actor.ownerId)
        throw new ApiError("forbidden", "This board isn’t yours.");
      return json(publicBoard(existing), 200);
    }
    db.run(
      `INSERT INTO boards (id, owner_id, owner_kind, course_id, kind, question, mode, sources_json, created_at, updated_at, deleted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        row.id,
        row.owner_id,
        row.owner_kind,
        row.course_id,
        row.kind,
        row.question,
        row.mode,
        row.sources_json,
        row.created_at,
        row.updated_at,
        row.deleted_at,
      ],
    );
    const payload = publicBoard(row);
    rememberIdempotency(
      db,
      actor.ownerId,
      request.headers.get("idempotency-key"),
      method,
      path,
      201,
      payload,
    );
    return json(payload, 201);
  }

  const boardMatch = path.match(/^\/v1\/boards\/([^/]+)$/);
  if (boardMatch) {
    const id = boardMatch[1] ?? "";
    if (method === "GET") {
      const actor = requireActor(db, request, true);
      return json(publicBoard(ownedBoard(db, actor, id)));
    }
    if (method === "PATCH") {
      const actor = requireActor(db, request);
      const board = ownedBoard(db, actor, id);
      const body = await readJson(request);
      const question =
        typeof body["question"] === "string" ? body["question"].trim() : board.question;
      const courseId =
        body["courseId"] === null
          ? null
          : typeof body["courseId"] === "string"
            ? body["courseId"]
            : board.course_id;
      if (courseId) ownedCourse(db, actor, courseId);
      db.run("UPDATE boards SET question = ?, course_id = ?, updated_at = ? WHERE id = ?", [
        question,
        courseId,
        Date.now(),
        board.id,
      ]);
      return json(publicBoard({ ...board, question, course_id: courseId }));
    }
    if (method === "DELETE") {
      const actor = requireActor(db, request);
      const board = ownedBoard(db, actor, id);
      db.run("UPDATE boards SET deleted_at = ?, updated_at = ? WHERE id = ?", [
        Date.now(),
        Date.now(),
        board.id,
      ]);
      return json({ ok: true, id: board.id });
    }
  }

  const claimMatch = path.match(/^\/v1\/boards\/([^/]+)\/claim$/);
  if (claimMatch && method === "POST") {
    const actor = requireActor(db, request);
    if (actor.ownerKind !== "learner")
      throw new ApiError("signed-out", "Sign in to keep this board.");
    const replay = replayIdempotency(
      db,
      actor.ownerId,
      request.headers.get("idempotency-key"),
      method,
      path,
    );
    if (replay) return replay;
    const id = claimMatch[1] ?? "";
    const row = db.get<BoardRow>("SELECT * FROM boards WHERE id = ?", [id]);
    if (!row || row.deleted_at) throw new ApiError("not-found", "This board isn’t here.");
    if (row.owner_id === actor.ownerId) {
      const payload = publicBoard(row);
      rememberIdempotency(
        db,
        actor.ownerId,
        request.headers.get("idempotency-key"),
        method,
        path,
        200,
        payload,
      );
      return json(payload);
    }
    if (row.owner_kind !== "guest") throw new ApiError("forbidden", "This board isn’t yours.");
    const guest = db.get<SessionRow>("SELECT * FROM sessions WHERE id = ?", [row.owner_id]);
    if (guest?.claimed_by && guest.claimed_by !== actor.ownerId) {
      throw new ApiError("conflict", "This draft was already claimed.");
    }
    db.run("UPDATE boards SET owner_id = ?, owner_kind = ?, updated_at = ? WHERE id = ?", [
      actor.ownerId,
      "learner",
      Date.now(),
      row.id,
    ]);
    if (guest) db.run("UPDATE sessions SET claimed_by = ? WHERE id = ?", [actor.ownerId, guest.id]);
    const payload = publicBoard({ ...row, owner_id: actor.ownerId, owner_kind: "learner" });
    rememberIdempotency(
      db,
      actor.ownerId,
      request.headers.get("idempotency-key"),
      method,
      path,
      200,
      payload,
    );
    return json(payload);
  }

  const exportMatch = path.match(/^\/v1\/boards\/([^/]+)\/export$/);
  if (exportMatch && method === "GET") {
    const actor = requireActor(db, request, true);
    ownedBoard(db, actor, exportMatch[1] ?? "");
    throw new ApiError("unavailable", "Server export is not part of this release.");
  }

  const sourceMatch = path.match(/^\/v1\/sources\/([^/]+)$/);
  if (sourceMatch && method === "GET") {
    const actor = requireActor(db, request, true);
    const sourceId = sourceMatch[1] ?? "";
    const boards = db.all<BoardRow>(
      "SELECT * FROM boards WHERE owner_id = ? AND deleted_at IS NULL",
      [actor.ownerId],
    );
    const found = boards
      .flatMap((board) => parseSources(board.sources_json) as { id?: string }[])
      .find((source) => source.id === sourceId);
    if (!found) throw new ApiError("not-found", "This file isn’t here.");
    return json(found);
  }

  const eventsMatch = path.match(/^\/v1\/lessons\/([^/]+)\/events$/);
  if (eventsMatch && method === "GET") {
    const actor = requireActor(db, request, true);
    ownedBoard(db, actor, eventsMatch[1] ?? "");
    throw new ApiError("unavailable", "Lesson events are not part of this release.");
  }

  throw new ApiError("not-found", "Not found.");
}

function claimGuestBoards(db: AppDatabase, guest: SessionRow, userId: string) {
  if (guest.claimed_by && guest.claimed_by !== userId) return;
  db.run(
    "UPDATE boards SET owner_id = ?, owner_kind = ?, updated_at = ? WHERE owner_id = ? AND deleted_at IS NULL",
    [userId, "learner", Date.now(), guest.id],
  );
  db.run(
    "UPDATE courses SET owner_id = ?, owner_kind = ? WHERE owner_id = ? AND deleted_at IS NULL",
    [userId, "learner", guest.id],
  );
  db.run("UPDATE sessions SET claimed_by = ? WHERE id = ?", [userId, guest.id]);
}

export function expireSession(db: AppDatabase, sessionId: string) {
  db.run("UPDATE sessions SET expires_at = ? WHERE id = ?", [Date.now() - 1000, sessionId]);
}
