import { copyFileSync } from "node:fs";
import { join } from "node:path";

import { loadConfig } from "../src/backend/config";

const backup = process.argv[2];
if (!backup) {
  console.error("Usage: npx tsx scripts/restore-store.ts <backup.sqlite>");
  process.exit(1);
}

const config = loadConfig();
const target = join(config.dataDir, "lumenboard.sqlite");
copyFileSync(backup, target);
console.log(target);
