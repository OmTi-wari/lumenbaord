import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { dataDirFor, loadConfig } from "../src/backend/config";

const config = loadConfig();
const source = join(config.dataDir || dataDirFor(config.env), "lumenboard.sqlite");
const stamp = new Date().toISOString().replaceAll(":", "-");
const targetDir = join(config.dataDir, "backups");
mkdirSync(targetDir, { recursive: true });
const target = join(targetDir, `lumenboard-${stamp}.sqlite`);
copyFileSync(source, target);
console.log(target);
