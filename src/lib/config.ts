import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

export function resolveDbPath(cliDbPath?: string): string {
  const fromEnv = process.env.TM_DB_PATH;
  const dbPath = cliDbPath || fromEnv || path.join(os.homedir(), '.tm', 'tasks.db');
  const dir = path.dirname(dbPath);
  fs.mkdirSync(dir, { recursive: true });
  return dbPath;
}
