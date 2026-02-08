import type { TaskRow } from '../db/queries';

export type TaskNode = TaskRow & { children: TaskNode[] };

export function buildTaskTree(tasks: TaskRow[]): TaskNode[] {
  const byId = new Map<number, TaskNode>();
  for (const t of tasks) byId.set(t.id, { ...t, children: [] });

  const roots: TaskNode[] = [];
  // stable iteration order: tasks already sorted (by id)
  for (const t of tasks) {
    const node = byId.get(t.id)!;
    if (t.parent_id == null) {
      roots.push(node);
    } else {
      const parent = byId.get(t.parent_id);
      if (parent) parent.children.push(node);
      else roots.push(node); // orphan fallback
    }
  }
  return roots;
}

export function findNode(rootNodes: TaskNode[], id: number): TaskNode | undefined {
  const stack: TaskNode[] = [...rootNodes];
  while (stack.length) {
    const n = stack.pop()!;
    if (n.id === id) return n;
    for (const c of n.children) stack.push(c);
  }
  return undefined;
}
