import { ValidationError } from '../../lib/errors';
import { printJson, printText } from '../../lib/output';
import type { CommandContext } from '../context';
import { insertProject } from '../../db/queries';

const KEY_RE = /^[a-z0-9][a-z0-9-_]{1,48}$/;

export function projectAdd(ctx: CommandContext, key: string, name: string) {
  if (!KEY_RE.test(key)) throw new ValidationError(`Invalid project key: ${key}`);
  if (!name?.trim()) throw new ValidationError('Project name is required');

  try {
    const project = insertProject(ctx.db, key, name);
    if (ctx.json) return printJson({ project });
    return printText(`Created project ${project.key} (${project.id})`, ctx);
  } catch (e) {
    // unique constraint
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('UNIQUE') || msg.includes('unique')) {
      throw new ValidationError(`Project key already exists: ${key}`);
    }
    throw e;
  }
}
