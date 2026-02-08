import type { CommandContext } from '../context';
import { getProjectByKey, listTasksByProject } from '../../db/queries';
import { NotFoundError } from '../../lib/errors';
import { printJson, printText } from '../../lib/output';
import { buildTaskTree } from '../../domain/tree';
import { renderTaskTree } from '../../lib/render';

export function taskLs(ctx: CommandContext, opts: { projectKey: string; status?: string; flat?: boolean }) {
  const project = getProjectByKey(ctx.db, opts.projectKey);
  if (!project || project.archived_at) throw new NotFoundError(`Project ${opts.projectKey} not found`);

  const tasks = listTasksByProject(ctx.db, project.id, opts.status);

  if (ctx.json) {
    if (opts.flat) {
      return printJson({ tasks: tasks.map(t => ({
        id: t.id,
        parentId: t.parent_id,
        projectId: t.project_id,
        title: t.title,
        status: t.status,
        priority: t.priority,
        dueAt: t.due_at,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
        completedAt: t.completed_at
      })) });
    }
    const tree = buildTaskTree(tasks);
    return printJson({ project, tasks: tree });
  }

  if (!tasks.length) return printText('No tasks', ctx);
  if (opts.flat) {
    const lines = tasks.map(t => `[${t.id}] ${t.status} ${t.title}`);
    return printText(lines.join('\n'), ctx);
  }
  const tree = buildTaskTree(tasks);
  return printText(renderTaskTree(tree).trimEnd(), ctx);
}
