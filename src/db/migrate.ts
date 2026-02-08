import fs from 'node:fs';
import path from 'node:path';
import { DbError } from '../lib/errors';
import type { Db } from './index';

export function migrate(db: Db): void {
  const migrationsDir = path.join(__dirname, 'migrations');
  let files: string[];
  try {
    files = fs.readdirSync(migrationsDir)
      .filter(f => /^\d+_.*\.sql$/.test(f))
      .sort();
  } catch (e) {
    throw new DbError(`Failed to read migrations dir: ${e instanceof Error ? e.message : String(e)}`);
  }

  // Minimal versioning: keep only a single schema_version row.
  // We apply migrations in order, but they are written idempotently (IF NOT EXISTS).
  try {
    db.exec('begin');
    for (const f of files) {
      const sql = fs.readFileSync(path.join(migrationsDir, f), 'utf8');
      db.exec(sql);
    }
    db.exec('commit');
  } catch (e) {
    try { db.exec('rollback'); } catch {}
    throw new DbError(`Migration failed: ${e instanceof Error ? e.message : String(e)}`);
  }
}
