import { DatabaseSync } from 'node:sqlite';
import { DbError } from '../lib/errors';

export type Db = DatabaseSync;

export function openDb(dbPath: string): Db {
  try {
    const db = new DatabaseSync(dbPath);
    // Pragmas
    db.exec(`pragma foreign_keys = on;`);
    db.exec(`pragma busy_timeout = 5000;`);
    // WAL can improve concurrency; safe default.
    try {
      db.exec(`pragma journal_mode = wal;`);
    } catch {
      // ignore if not supported
    }
    return db;
  } catch (e) {
    throw new DbError(`Failed to open database at ${dbPath}: ${e instanceof Error ? e.message : String(e)}`);
  }
}
