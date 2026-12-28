import { join } from "node:path";

import { loadConfig, type BackendConfig } from "./config";
import { openDatabase, type AppDatabase } from "./db";
import { createMailAdapter, type MailAdapter } from "./mail";

export interface Runtime {
  config: BackendConfig;
  db: AppDatabase;
  mail: MailAdapter;
}

let runtime: Runtime | null = null;

export function createRuntime(config: BackendConfig, dbPath?: string): Runtime {
  const db = openDatabase(dbPath ?? join(config.dataDir, "lumenboard.sqlite"));
  return { config, db, mail: createMailAdapter(config, db) };
}

export function getRuntime(): Runtime {
  runtime ??= createRuntime(loadConfig());
  return runtime;
}

export function setRuntime(next: Runtime | null) {
  runtime = next;
}
