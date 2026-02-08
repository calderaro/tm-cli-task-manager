import { printJson, printText } from '../../lib/output';
import type { CommandContext } from '../context';
import { listProjects } from '../../db/queries';

export function projectLs(ctx: CommandContext) {
  const projects = listProjects(ctx.db, false);
  if (ctx.json) return printJson({ projects });
  if (!projects.length) return printText('No projects', ctx);
  const lines = projects.map(p => `${p.id.toString().padStart(3)}  ${p.key.padEnd(16)}  ${p.name}`);
  return printText(lines.join('\n'), ctx);
}
