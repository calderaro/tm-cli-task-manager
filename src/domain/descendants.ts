import type { Db } from '../db';

export function getDescendantIds(db: Db, rootId: number): number[] {
  const stmt = db.prepare(`
    with recursive tree(id) as (
      select id from tasks where id = ?
      union all
      select t.id
      from tasks t
      join tree on t.parent_id = tree.id
    )
    select id from tree
  `);
  const rows = stmt.all(rootId) as Array<{ id: number }>;
  return rows.map(r => Number(r.id));
}
