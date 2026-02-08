import type { CommandContext } from '../context';
import { getTaskById, insertTaskEvent } from '../../db/queries';
import { NotFoundError } from '../../lib/errors';
import { printJson, printText } from '../../lib/output';
import { getDescendantIds } from '../../domain/descendants';

export function taskDone(ctx: CommandContext, id: number, opts: { cascade?: boolean }) {
  const existing = getTaskById(ctx.db, id);
  if (!existing) throw new NotFoundError(`Task ${id} not found`);

  ctx.db.exec('begin');
  try {
    const now = new Date().toISOString();
    if (opts.cascade) {
      const ids = getDescendantIds(ctx.db, id);
      const placeholders = ids.map(() => '?').join(',');
      ctx.db.prepare(
        `update tasks set status='done', completed_at=?, updated_at=datetime('now') where id in (${placeholders})`
      ).run(now, ...ids);
      insertTaskEvent(ctx.db, id, 'status_change', { to: 'done', cascade: true, count: ids.length });
    } else {
      ctx.db.prepare(
        `update tasks set status='done', completed_at=?, updated_at=datetime('now') where id = ?`
      ).run(now, id);
      insertTaskEvent(ctx.db, id, 'status_change', { to: 'done', cascade: false });
    }

    ctx.db.exec('commit');

    if (ctx.json) return printJson({ ok: true });
    return printText(`Done: task ${id}${opts.cascade ? ' (cascade)' : ''}`, ctx);
  } catch (e) {
    try { ctx.db.exec('rollback'); } catch {}
    throw e;
  }
}
