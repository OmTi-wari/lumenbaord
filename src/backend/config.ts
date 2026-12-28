export type AppEnv = "development" | "staging" | "production" | "test";

export interface BackendConfig {
  env: AppEnv;
  dataDir: string;
  sessionSecret: string;
  mailAdapter: "local" | "none";
  guestTtlMs: number;
  learnerTtlMs: number;
  guestBoardLimit: number;
  authCodeTtlMs: number;
  authCodeAttempts: number;
}

const HOUR = 60 * 60 * 1000;

function readEnv(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim() ? value.trim() : undefined;
}

function parseEnv(value: string | undefined): AppEnv {
  if (value === "staging" || value === "production" || value === "test") return value;
  return "development";
}

/** Server-only configuration. Secrets never use a VITE_ prefix. */
export function loadConfig(overrides: Partial<BackendConfig> = {}): BackendConfig {
  const env = overrides.env ?? parseEnv(readEnv("LUMENBOARD_ENV"));
  const mailAdapter =
    overrides.mailAdapter ??
    (readEnv("LUMENBOARD_MAIL_ADAPTER") === "none"
      ? "none"
      : env === "production"
        ? "none"
        : "local");

  if (env === "production" && mailAdapter === "local") {
    throw new Error("Production cannot use the local mail adapter.");
  }
  if (env === "production" && readEnv("LUMENBOARD_DEMO") === "1") {
    throw new Error("Production cannot enable demo adapters.");
  }

  const sessionSecret =
    overrides.sessionSecret ??
    readEnv("LUMENBOARD_SESSION_SECRET") ??
    (env === "production" ? "" : "dev-only-session-secret");

  if (!sessionSecret) {
    throw new Error("LUMENBOARD_SESSION_SECRET is required.");
  }

  return {
    env,
    dataDir: overrides.dataDir ?? readEnv("LUMENBOARD_DATA_DIR") ?? ".data/development",
    sessionSecret,
    mailAdapter,
    guestTtlMs: overrides.guestTtlMs ?? Number(readEnv("LUMENBOARD_GUEST_TTL_HOURS") ?? 24) * HOUR,
    learnerTtlMs:
      overrides.learnerTtlMs ?? Number(readEnv("LUMENBOARD_LEARNER_TTL_HOURS") ?? 24 * 14) * HOUR,
    guestBoardLimit:
      overrides.guestBoardLimit ?? Number(readEnv("LUMENBOARD_GUEST_BOARD_LIMIT") ?? 20),
    authCodeTtlMs: overrides.authCodeTtlMs ?? 10 * 60 * 1000,
    authCodeAttempts: overrides.authCodeAttempts ?? 5,
  };
}

export function dataDirFor(env: AppEnv): string {
  if (env === "staging") return ".data/staging";
  if (env === "production") return ".data/production";
  if (env === "test") return ".data/test";
  return ".data/development";
}
