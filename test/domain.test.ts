import { describe, it, expect } from 'vitest';
import { buildTaskTree } from '../src/domain/tree';

// minimal TaskRow shape
function t(id: number, parent_id: number | null) {
  return {
    id,
    project_id: 1,
    parent_id,
    title: `t${id}`,
    status: 'todo',
    priority: 'med',
    due_at: null,
    created_at: '',
    updated_at: '',
    completed_at: null
  };
}

describe('domain', () => {
  it('buildTaskTree builds arbitrary depth', () => {
    const tasks = [t(1, null), t(2, 1), t(3, 2), t(4, 1)];
    const roots = buildTaskTree(tasks);
    expect(roots.length).toBe(1);
    expect(roots[0].id).toBe(1);
    expect(roots[0].children.map(c => c.id)).toEqual([2, 4]);
    expect(roots[0].children[0].children[0].id).toBe(3);
  });
});
