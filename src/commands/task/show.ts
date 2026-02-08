import type { CommandContext } from '../context';
import { getTaskById, listTasksByProject, listTaskEvents } from '../../db/queries';
import { NotFoundError } from '../../lib/errors';
import { printJson, printText } from '../../lib/output';
import { buildTaskTree, findNode } from '../../domain/tree';
import { renderTaskTree, renderTaskLine } from '../../lib/render';

export function taskShow(ctx: CommandContext, id: number) {
  const task = getTaskById(ctx.db, id);
  if (!task) throw new NotFoundError(`Task ${id} not found`);

  const all = listTasksByProject(ctx.db, task.project_id);
  const roots = buildTaskTree(all);
  const node = findNode(roots, id);

  const events = listTaskEvents(ctx.db, id).map(e => ({
    id: e.id,
    taskId: e.task_id,
    type: e.type,
    payload: JSON.parse(e.payload),
    createdAt: e.created_at
  }));

  if (ctx.json) {
    return printJson({
      task: node ? { ...node } : task,
      events
    });
  }

  let out = renderTaskLine(task) + '\n';
  if (node && node.children.length) {
    out += '\nSubtasks:\n';
    out += renderTaskTree(node.children, 2);
  }
  if (events.length) {
    out += '\nEvents:\n';
    for (const e of events) {
      out += `- (${e.type}) ${JSON.stringify(e.payload)} @ ${e.createdAt}\n`;
    }
  }
  return printText(out.trimEnd(), ctx);
}
