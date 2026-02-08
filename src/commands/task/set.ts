import type { CommandContext } from '../context';
import { getTaskById, getTaskById as getTask, insertTaskEvent, updateTaskFields } from '../../db/queries';
import { NotFoundError, ValidationError } from '../../lib/errors';
import { printJson, printText } from '../../lib/output';
import { assertPriority, assertStatus } from '../../domain/enums';
import { normalizeDue } from '../../lib/dates';
import { assertNoCycle } from '../../domain/validation';

export function taskSet(
  ctx: CommandContext,
  id: number,
  opts: { status?: string; priority?: string; due?: string | null; parent?: number | null }
) {
  const existing = getTaskById(ctx.db, id);
  if (!existing) throw new NotFoundError(`Task ${id} not found`);

  const patch: any = {};
  let statusChanged = false;

  if (opts.status != null) {
    const st = assertStatus(opts.status);
    patch.status = st;
    statusChanged = st !== existing.status;
  }
  if (opts.priority != null) {
    patch.priority = assertPriority(opts.priority);
  }
  if (opts.due !== undefined) {
    patch.due_at = normalizeDue(opts.due);
  }
  if (opts.parent !== undefined) {
    if (opts.parent === null) {
      patch.parent_id = null;
    } else {
      const parent = getTask(ctx.db, opts.parent);
      if (!parent) throw new NotFoundError(`Parent task ${opts.parent} not found`);
      if (parent.project_id !== existing.project_id) {
        throw new ValidationError(`Parent task ${opts.parent} must be in the same project`);
      }
      assertNoCycle(ctx.db, id, opts.parent);
      patch.parent_id = opts.parent;
    }
  }

  if (!Object.keys(patch).length) throw new ValidationError('No fields to update');

  ctx.db.exec('begin');
  try {
    // completion timestamps
    if (patch.status) {
      if (patch.status === 'done') {
        patch.completed_at = existing.completed_at ?? new Date().toISOString();
      } else {
        patch.completed_at = null;
      }
    }

    const updated = updateTaskFields(ctx.db, id, patch);

    if (statusChanged) {
      insertTaskEvent(ctx.db, id, 'status_change', { from: existing.status, to: updated.status });
    } else {
      insertTaskEvent(ctx.db, id, 'meta', { action: 'update', patch: Object.keys(patch) });
    }

    ctx.db.exec('commit');

    if (ctx.json) return printJson({ task: updated });
    return printText(`Updated task ${id}`, ctx);
  } catch (e) {
    try { ctx.db.exec('rollback'); } catch {}
    throw e;
  }
}
