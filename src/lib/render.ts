import type { TaskNode } from '../domain/tree';

function fmtDue(due: string | null): string {
  return due ? ` due:${due}` : '';
}

export function renderTaskLine(t: { id: number; status: string; title: string; priority: string; due_at: string | null }): string {
  return `[${t.id}] ${t.status.padEnd(7)} ${t.title} (prio:${t.priority}${fmtDue(t.due_at)})`;
}

export function renderTaskTree(nodes: TaskNode[], indent = 0): string {
  let out = '';
  const pad = ' '.repeat(indent);
  for (const n of nodes) {
    out += `${pad}${renderTaskLine(n)}\n`;
    if (n.children.length) out += renderTaskTree(n.children, indent + 2);
  }
  return out;
}
