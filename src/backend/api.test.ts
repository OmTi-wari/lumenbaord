/** @vitest-environment node */
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { expireSession, handleApi } from "./api";
import { loadConfig } from "./config";
import { createRuntime, type Runtime } from "./runtime";

const temps: string[] = [];

function makeRuntime(env: "development" | "staging" | "production" | "test" = "test"): Runtime {
  const dir = mkdtempSync(join(tmpdir(), "lumenboard-"));
  temps.push(dir);
  return createRuntime(
    loadConfig({
      env,
      dataDir: dir,
      sessionSecret: "test-secret",
      mailAdapter: env === "production" ? "none" : "local",
      guestBoardLimit: 2,
    }),
    join(dir, "lumenboard.sqlite"),
  );
}

afterEach(() => {
  temps.length = 0;
});

class Client {
  cookie = "";
  constructor(private runtime: Runtime) {}

  async call(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    if (this.cookie) headers.set("cookie", this.cookie);
    if (init.body && !headers.has("content-type")) headers.set("content-type", "application/json");
    const response = await handleApi(
      new Request(`http://localhost${path}`, { ...init, headers }),
      this.runtime,
    );
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) this.cookie = setCookie.split(";")[0] ?? this.cookie;
    const text = await response.text();
    return {
      status: response.status,
      body: text ? (JSON.parse(text) as Record<string, unknown>) : null,
      response,
    };
  }
}

async function signIn(client: Client, email: string) {
  await client.call("/v1/session");
  await client.call("/v1/auth/request-code", { method: "POST", body: JSON.stringify({ email }) });
  const mailbox = await client.call(`/v1/auth/local-mailbox?email=${encodeURIComponent(email)}`);
  const verified = await client.call("/v1/auth/verify", {
    method: "POST",
    body: JSON.stringify({ email, code: mailbox.body?.["code"] }),
  });
  expect(verified.status).toBe(200);
  return verified.body;
}

describe("B5 accounts, binders and drafts", () => {
  it("creates one board when the same write is retried", async () => {
    const client = new Client(makeRuntime());
    await client.call("/v1/session");
    const first = await client.call("/v1/boards", {
      method: "POST",
      headers: { "idempotency-key": "save-1" },
      body: JSON.stringify({ kind: "question", question: "Fractions", mode: "learn", sources: [] }),
    });
    const second = await client.call("/v1/boards", {
      method: "POST",
      headers: { "idempotency-key": "save-1" },
      body: JSON.stringify({ kind: "question", question: "Fractions", mode: "learn", sources: [] }),
    });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body?.["id"]).toBe(first.body?.["id"]);
    const list = await client.call("/v1/boards");
    expect(list.body).toHaveLength(1);
  });

  it("claims a guest draft once and keeps it after a repeated claim", async () => {
    const runtime = makeRuntime();
    const guest = new Client(runtime);
    await guest.call("/v1/session");
    const board = await guest.call("/v1/boards", {
      method: "POST",
      body: JSON.stringify({
        kind: "question",
        question: "2(x + 3) = 14",
        mode: "homework",
        sources: [],
      }),
    });
    const learner = new Client(runtime);
    learner.cookie = guest.cookie;
    await signIn(learner, "maya@example.com");
    const claimed = await learner.call("/v1/boards");
    expect((claimed.body as unknown as { id: string }[]).map((item) => item.id)).toContain(
      board.body?.["id"],
    );
    const again = await learner.call(`/v1/boards/${board.body?.["id"]}/claim`, { method: "POST" });
    expect(again.status).toBe(200);
    const guestAgain = new Client(runtime);
    guestAgain.cookie = guest.cookie;
    const stolen = await guestAgain.call(`/v1/boards/${board.body?.["id"]}`);
    expect(stolen.status).toBe(404);
  });

  it("stops a second account from reading or changing the first account's board, file, events or export", async () => {
    const runtime = makeRuntime();
    const owner = new Client(runtime);
    await signIn(owner, "owner@example.com");
    const board = await owner.call("/v1/boards", {
      method: "POST",
      body: JSON.stringify({
        kind: "question",
        question: "Private",
        mode: "learn",
        sources: [{ id: "src-1", name: "notes.pdf", sizeBytes: 12 }],
      }),
    });
    const other = new Client(runtime);
    await signIn(other, "other@example.com");
    const id = String(board.body?.["id"]);
    expect((await other.call(`/v1/boards/${id}`)).status).toBe(404);
    expect(
      (
        await other.call(`/v1/boards/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ question: "Hacked" }),
        })
      ).status,
    ).toBe(404);
    expect((await other.call(`/v1/boards/${id}`, { method: "DELETE" })).status).toBe(404);
    expect((await other.call(`/v1/sources/src-1`)).status).toBe(404);
    expect((await other.call(`/v1/lessons/${id}/events`)).status).toBe(404);
    expect((await other.call(`/v1/boards/${id}/export?fmt=pdf&revision=1`)).status).toBe(404);
    expect((await owner.call(`/v1/sources/src-1`)).status).toBe(200);
  });

  it("does not give a second account on the same browser the first account's boards", async () => {
    const runtime = makeRuntime();
    const browser = new Client(runtime);
    await signIn(browser, "first@example.com");
    await browser.call("/v1/boards", {
      method: "POST",
      body: JSON.stringify({ kind: "blank", question: "", mode: "learn", sources: [] }),
    });
    await browser.call("/v1/auth/sign-out", { method: "POST" });
    await signIn(browser, "second@example.com");
    const list = await browser.call("/v1/boards");
    expect(list.body).toEqual([]);
  });

  it("returns expired sign-in and still lets the owner read the draft", async () => {
    const runtime = makeRuntime();
    const client = new Client(runtime);
    await signIn(client, "maya@example.com");
    const board = await client.call("/v1/boards", {
      method: "POST",
      body: JSON.stringify({ kind: "question", question: "Draft", mode: "learn", sources: [] }),
    });
    const sessionId = client.cookie.split("=")[1] ?? "";
    expireSession(runtime.db, sessionId);
    const session = await client.call("/v1/session");
    expect(session.body?.["kind"]).toBe("expired");
    expect((await client.call(`/v1/boards/${board.body?.["id"]}`)).status).toBe(200);
    const write = await client.call("/v1/boards", {
      method: "POST",
      body: JSON.stringify({ kind: "blank" }),
    });
    expect(write.status).toBe(401);
    expect(write.body).toMatchObject({ code: "signed-out", retryable: false });
    expect(write.body?.["requestId"]).toEqual(expect.any(String));
  });

  it("keeps a deleted board deleted after a stale reconnect", async () => {
    const runtime = makeRuntime();
    const client = new Client(runtime);
    await client.call("/v1/session");
    const board = await client.call("/v1/boards", {
      method: "POST",
      body: JSON.stringify({ kind: "blank" }),
    });
    const id = String(board.body?.["id"]);
    expect((await client.call(`/v1/boards/${id}`, { method: "DELETE" })).status).toBe(200);
    expect((await client.call(`/v1/boards/${id}`)).status).toBe(404);
    const stale = new Client(runtime);
    stale.cookie = client.cookie;
    expect((await stale.call(`/v1/boards/${id}`)).status).toBe(404);
    expect((await stale.call("/v1/boards")).body).toEqual([]);
  });

  it("creates, renames and lists binders for the owner only", async () => {
    const runtime = makeRuntime();
    const owner = new Client(runtime);
    await signIn(owner, "maya@example.com");
    const created = await owner.call("/v1/courses", {
      method: "POST",
      body: JSON.stringify({ title: "Algebra" }),
    });
    expect(created.status).toBe(201);
    const renamed = await owner.call(`/v1/courses/${created.body?.["id"]}`, {
      method: "PATCH",
      body: JSON.stringify({ title: "Algebra refresher" }),
    });
    expect(renamed.body?.["title"]).toBe("Algebra refresher");
    const other = new Client(runtime);
    await signIn(other, "other@example.com");
    expect(
      (
        await other.call(`/v1/courses/${created.body?.["id"]}`, {
          method: "PATCH",
          body: JSON.stringify({ title: "Nope" }),
        })
      ).status,
    ).toBe(404);
  });

  it("rejects a wrong code and a guest over the board limit", async () => {
    const runtime = makeRuntime();
    const client = new Client(runtime);
    await client.call("/v1/session");
    await client.call("/v1/auth/request-code", {
      method: "POST",
      body: JSON.stringify({ email: "maya@example.com" }),
    });
    const bad = await client.call("/v1/auth/verify", {
      method: "POST",
      body: JSON.stringify({ email: "maya@example.com", code: "000000" }),
    });
    expect(bad.status).toBe(400);
    await client.call("/v1/boards", { method: "POST", body: JSON.stringify({ kind: "blank" }) });
    await client.call("/v1/boards", { method: "POST", body: JSON.stringify({ kind: "blank" }) });
    const limited = await client.call("/v1/boards", {
      method: "POST",
      body: JSON.stringify({ kind: "blank" }),
    });
    expect(limited.status).toBe(400);
  });

  it("restores boards from a backup after a failed store", async () => {
    const dir = mkdtempSync(join(tmpdir(), "lumenboard-bak-"));
    const dbPath = join(dir, "lumenboard.sqlite");
    const runtime = createRuntime(
      loadConfig({ env: "test", dataDir: dir, sessionSecret: "test-secret", mailAdapter: "local" }),
      dbPath,
    );
    const client = new Client(runtime);
    await client.call("/v1/session");
    const board = await client.call("/v1/boards", {
      method: "POST",
      body: JSON.stringify({ kind: "question", question: "Keep me", mode: "learn", sources: [] }),
    });
    runtime.db.close();
    const backup = join(dir, "backup.sqlite");
    writeFileSync(backup, readFileSync(dbPath));
    writeFileSync(dbPath, "not a database");
    writeFileSync(dbPath, readFileSync(backup));
    const restored = createRuntime(
      loadConfig({ env: "test", dataDir: dir, sessionSecret: "test-secret", mailAdapter: "local" }),
      dbPath,
    );
    const again = new Client(restored);
    again.cookie = client.cookie;
    expect((await again.call(`/v1/boards/${board.body?.["id"]}`)).status).toBe(200);
  });

  it("refuses the local mailbox in production", async () => {
    expect(() =>
      loadConfig({ env: "production", mailAdapter: "local", sessionSecret: "prod-secret" }),
    ).toThrow(/local mail adapter/);
    const runtime = makeRuntime("production");
    const client = new Client(runtime);
    const mailbox = await client.call("/v1/auth/local-mailbox?email=maya@example.com");
    expect(mailbox.status).toBe(404);
    const request = await client.call("/v1/auth/request-code", {
      method: "POST",
      body: JSON.stringify({ email: "maya@example.com" }),
    });
    expect(request.status).toBe(503);
  });
});
