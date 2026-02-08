import type { CommandContext } from '../context';
import { getProjectByKey, getTaskById, insertTask, insertTaskEvent } from '../../db/queries';
import { normalizeDue } from '../../lib/dates';
import { NotFoundError, ValidationError } from '../../lib/errors';
import { printJson, printText } from '../../lib/output';
import { assertPriority, assertStatus } from '../../domain/enums';
// (cycle prevention not needed on insert; enforced on re-parent)

export function taskAdd(
  ctx: CommandContext,
  opts: { projectKey: string; title: string; parent?: number; priority?: string; status?: string; due?: string }
) {
  const project = getProjectByKey(ctx.db, opts.projectKey);
  if (!project || project.archived_at) throw new NotFoundError(`Project ${opts.projectKey} not found`);
  if (!opts.title?.trim()) throw new ValidationError('Task title is required');

  const status = assertStatus(opts.status) ?? 'todo';
  const priority = assertPriority(opts.priority) ?? 'med';
  const parentId = opts.parent ?? null;

  if (parentId != null) {
    const parent = getTaskById(ctx.db, parentId);
    if (!parent) throw new NotFoundError(`Parent task ${parentId} not found`);
    if (parent.project_id !== project.id) throw new ValidationError(`Parent task ${parentId} must be in the same project`);
    // No cycle possible on insert unless parent chain includes an existing id; still safe check
    // (child has no id yet, so we skip assertNoCycle)
  }

  ctx.db.exec('begin');
  try {
    const task = insertTask(ctx.db, {
      project_id: project.id,
      parent_id: parentId,
      title: opts.title,
      status,
      priority,
      due_at: normalizeDue(opts.due) ?? null
    });

    insertTaskEvent(ctx.db, task.id, 'meta', { action: 'create' });

    ctx.db.exec('commit');

    if (ctx.json) return printJson({ task });
    return printText(`Created task ${task.id}`, ctx);
  } catch (e) {
    try { ctx.db.exec('rollback'); } catch {}
    throw e;
  }
}
