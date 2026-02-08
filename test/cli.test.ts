import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function run(args: string[], env?: Record<string, string>) {
  const bin = path.join(process.cwd(), 'node_modules', '.bin', 'tsx');
  const res = spawnSync(bin, ['src/cli.ts', ...args], {
    env: { ...process.env, ...env },
    encoding: 'utf8'
  });
  return { code: res.status ?? 0, stdout: res.stdout, stderr: res.stderr };
}

describe('tm cli', () => {
  it('project/task happy path + json output', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-test-'));
    const dbPath = path.join(tmpDir, 'test.db');

    let r = run(['--json', '--db', dbPath, 'project', 'add', 'demo', 'Demo']);
    expect(r.code).toBe(0);
    const proj = JSON.parse(r.stdout);
    expect(proj.project.key).toBe('demo');

    r = run(['--json', '--db', dbPath, 'task', 'add', '-p', 'demo', 'Parent']);
    expect(r.code).toBe(0);
    const parent = JSON.parse(r.stdout).task;

    r = run(['--json', '--db', dbPath, 'task', 'add', '-p', 'demo', '--parent', String(parent.id), 'Child']);
    expect(r.code).toBe(0);

    r = run(['--db', dbPath, 'task', 'ls', '-p', 'demo']);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('Parent');
    expect(r.stdout).toContain('Child');

    // done parent without cascade should not error
    r = run(['--json', '--db', dbPath, 'task', 'done', String(parent.id)]);
    expect(r.code).toBe(0);
    expect(JSON.parse(r.stdout).ok).toBe(true);

    // show should include events
    r = run(['--json', '--db', dbPath, 'task', 'show', String(parent.id)]);
    expect(r.code).toBe(0);
    const show = JSON.parse(r.stdout);
    expect(show.events.length).toBeGreaterThan(0);
  });

  it('json errors are valid json + exit codes', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tm-test-'));
    const dbPath = path.join(tmpDir, 'test.db');

    const r = run(['--json', '--db', dbPath, 'task', 'show', '99999']);
    expect(r.code).toBe(3);
    const err = JSON.parse(r.stdout);
    expect(err.error).toBeTruthy();
    expect(err.error.code).toBe('NOT_FOUND');
  });
});
