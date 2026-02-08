import type { CommandContext } from '../context';
import { getTaskById, insertTaskEvent } from '../../db/queries';
import { NotFoundError, ValidationError } from '../../lib/errors';
import { printJson, printText } from '../../lib/output';

export function taskComment(ctx: CommandContext, id: number, text: string) {
  const existing = getTaskById(ctx.db, id);
  if (!existing) throw new NotFoundError(`Task ${id} not found`);
  if (!text?.trim()) throw new ValidationError('Comment text is required');

  const event = insertTaskEvent(ctx.db, id, 'comment', { text });

  if (ctx.json) return printJson({ event: { ...event, payload: JSON.parse(event.payload) } });
  return printText(`Commented on task ${id}`, ctx);
}
