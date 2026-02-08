import type { CommandContext } from '../context';
import { archiveProject } from '../../db/queries';
import { NotFoundError } from '../../lib/errors';
import { printJson, printText } from '../../lib/output';

export function projectArchive(ctx: CommandContext, key: string) {
  const proj = archiveProject(ctx.db, key);
  if (!proj) throw new NotFoundError(`Project ${key} not found`);
  if (ctx.json) return printJson({ project: proj });
  return printText(`Archived project ${key}`, ctx);
}
