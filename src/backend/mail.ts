import { createHash, randomInt, timingSafeEqual } from "node:crypto";

import type { BackendConfig } from "./config";
import type { AppDatabase } from "./db";
import { ApiError } from "./errors";

export interface MailAdapter {
  sendSignInCode(email: string, code: string): Promise<void>;
}

export function hashCode(code: string, secret: string): string {
  return createHash("sha256").update(`${secret}:${code}`).digest("hex");
}

export function codesMatch(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createSignInCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** Local test double. It never sends a real message. */
export function createLocalMailAdapter(db: AppDatabase): MailAdapter {
  return {
    async sendSignInCode(email, code) {
      db.run(
        `INSERT INTO local_mailbox (email, code, created_at) VALUES (?, ?, ?)
         ON CONFLICT(email) DO UPDATE SET code = excluded.code, created_at = excluded.created_at`,
        [email, code, Date.now()],
      );
    },
  };
}

export function createUnavailableMailAdapter(): MailAdapter {
  return {
    async sendSignInCode() {
      throw new ApiError("unavailable", "Sign-in email is not configured.");
    },
  };
}

export function createMailAdapter(config: BackendConfig, db: AppDatabase): MailAdapter {
  if (config.mailAdapter === "local") return createLocalMailAdapter(db);
  return createUnavailableMailAdapter();
}

export function readLocalMailbox(db: AppDatabase, email: string): string | null {
  return (
    db.get<{ code: string }>("SELECT code FROM local_mailbox WHERE email = ?", [email])?.code ??
    null
  );
}
