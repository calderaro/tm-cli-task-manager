import type { Db } from '../db';
import { NotFoundError, ValidationError } from '../lib/errors';
import { getTaskById } from '../db/queries';

export function assertTaskExists(db: Db, id: number) {
  const task = getTaskById(db, id);
  if (!task) throw new NotFoundError(`Task ${id} not found`);
  return task;
}

export function assertParentSameProject(db: Db, childId: number, parentId: number) {
  const child = assertTaskExists(db, childId);
  const parent = assertTaskExists(db, parentId);
  if (parent.project_id !== child.project_id) {
    throw new ValidationError(`Parent task ${parentId} must be in the same project as task ${childId}`);
  }
  return { child, parent };
}

export function assertNoCycle(db: Db, childId: number, newParentId: number) {
  if (childId === newParentId) throw new ValidationError('Cycle detected: parent cannot be self');
  let cur: number | null = newParentId;
  while (cur != null) {
    if (cur === childId) throw new ValidationError('Cycle detected');
    const row = db.prepare(`select parent_id from tasks where id = ?`).get(cur) as { parent_id: number | null } | undefined;
    if (!row) throw new NotFoundError(`Parent task ${cur} not found`);
    cur = row.parent_id;
  }
}
