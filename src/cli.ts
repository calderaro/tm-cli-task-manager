#!/usr/bin/env node

import { Command } from 'commander';
import { resolveDbPath } from './lib/config';
import { openDb } from './db';
import { migrate } from './db/migrate';
import { printJson, printText } from './lib/output';
import { toErrorObject, toExitCode } from './lib/errors';

import { projectAdd } from './commands/project/add';
import { projectLs } from './commands/project/ls';
import { projectArchive } from './commands/project/archive';

import { taskAdd } from './commands/task/add';
import { taskLs } from './commands/task/ls';
import { taskShow } from './commands/task/show';
import { taskSet } from './commands/task/set';
import { taskDone } from './commands/task/done';
import { taskComment } from './commands/task/comment';

function parseId(s: string): number {
  const n = Number(s);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`Invalid id: ${s}`);
  return n;
}

function parseNullableId(s: string): number | null {
  if (s === 'null' || s === 'none') return null;
  return parseId(s);
}

function parseNullableText(s: string): string | null {
  if (s === 'null' || s === 'none') return null;
  return s;
}

async function main() {
  const program = new Command();
  program
    .name('tm')
    .description('SQLite CLI task manager')
    .option('--db <path>', 'database path')
    .option('--json', 'JSON output', false)
    .option('--quiet', 'suppress non-essential output', false);

  const project = program.command('project').description('Project commands');
  project
    .command('add')
    .argument('<key>')
    .argument('<name>')
    .action((key, name) => withCtx(program, (ctx) => projectAdd(ctx, key, name)));

  project
    .command('ls')
    .action(() => withCtx(program, (ctx) => projectLs(ctx)));

  project
    .command('archive')
    .argument('<key>')
    .action((key) => withCtx(program, (ctx) => projectArchive(ctx, key)));

  const task = program.command('task').description('Task commands');

  task
    .command('add')
    .requiredOption('-p, --project <projectKey>')
    .option('--parent <taskId>', 'parent task id')
    .option('--priority <priority>', 'low|med|high')
    .option('--status <status>', 'todo|doing|blocked|done|canceled')
    .option('--due <date>', 'YYYY-MM-DD or any string')
    .argument('<title>')
    .action((title, options) => withCtx(program, (ctx) =>
      taskAdd(ctx, {
        projectKey: options.project,
        title,
        parent: options.parent ? parseId(options.parent) : undefined,
        priority: options.priority,
        status: options.status,
        due: options.due
      })
    ));

  task
    .command('ls')
    .requiredOption('-p, --project <projectKey>')
    .option('--status <status>')
    .option('--flat', 'flat list instead of tree', false)
    .action((options) => withCtx(program, (ctx) =>
      taskLs(ctx, { projectKey: options.project, status: options.status, flat: options.flat })
    ));

  task
    .command('show')
    .argument('<id>')
    .action((id) => withCtx(program, (ctx) => taskShow(ctx, parseId(id))));

  task
    .command('set')
    .argument('<id>')
    .option('--status <status>')
    .option('--priority <priority>')
    .option('--due <dateOrNull>', 'pass "null" to clear')
    .option('--parent <idOrNull>', 'pass "null" to clear')
    .action((id, options) => withCtx(program, (ctx) =>
      taskSet(ctx, parseId(id), {
        status: options.status,
        priority: options.priority,
        due: options.due !== undefined ? parseNullableText(options.due) : undefined,
        parent: options.parent !== undefined ? parseNullableId(options.parent) : undefined
      })
    ));

  task
    .command('done')
    .argument('<id>')
    .option('--cascade', 'mark all descendants done', false)
    .action((id, options) => withCtx(program, (ctx) => taskDone(ctx, parseId(id), { cascade: options.cascade })));

  task
    .command('comment')
    .argument('<id>')
    .argument('<text>')
    .action((id, text) => withCtx(program, (ctx) => taskComment(ctx, parseId(id), text)));

  await program.parseAsync(process.argv);
}

function withCtx(program: Command, fn: (ctx: { db: any; json: boolean; quiet: boolean }) => any) {
  const opts = program.opts<{ db?: string; json: boolean; quiet: boolean }>();
  const dbPath = resolveDbPath(opts.db);
  const db = openDb(dbPath);
  migrate(db);
  return fn({ db, json: !!opts.json, quiet: !!opts.quiet });
}

main().catch((err) => {
  // Attempt to detect --json flag even on early errors
  const json = process.argv.includes('--json');
  const exitCode = toExitCode(err);
  if (json) {
    printJson(toErrorObject(err));
  } else {
    const msg = err instanceof Error ? err.message : String(err);
    printText(`Error: ${msg}`, { json: false, quiet: false });
  }
  process.exit(exitCode);
});
