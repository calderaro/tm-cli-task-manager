import type { Db } from './index';

export type ProjectRow = {
  id: number;
  key: string;
  name: string;
  created_at: string;
  archived_at: string | null;
};

export type TaskRow = {
  id: number;
  project_id: number;
  parent_id: number | null;
  title: string;
  status: string;
  priority: string;
  due_at: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
};

export type TaskEventRow = {
  id: number;
  task_id: number;
  type: string;
  payload: string;
  created_at: string;
};

export function getProjectByKey(db: Db, key: string): ProjectRow | undefined {
  const stmt = db.prepare(`select id, key, name, created_at, archived_at from projects where key = ?`);
  return stmt.get(key) as ProjectRow | undefined;
}

export function insertProject(db: Db, key: string, name: string): ProjectRow {
  const stmt = db.prepare(`insert into projects(key, name) values(?, ?)`);
  stmt.run(key, name);
  return getProjectByKey(db, key)!;
}

export function listProjects(db: Db, includeArchived = false): ProjectRow[] {
  const sql = includeArchived
    ? `select id, key, name, created_at, archived_at from projects order by id`
    : `select id, key, name, created_at, archived_at from projects where archived_at is null order by id`;
  return db.prepare(sql).all() as ProjectRow[];
}

export function archiveProject(db: Db, key: string): ProjectRow | undefined {
  db.prepare(`update projects set archived_at = datetime('now') where key = ? and archived_at is null`).run(key);
  return getProjectByKey(db, key);
}

export function getTaskById(db: Db, id: number): TaskRow | undefined {
  return db.prepare(`select * from tasks where id = ?`).get(id) as TaskRow | undefined;
}

export function insertTask(
  db: Db,
  row: { project_id: number; parent_id: number | null; title: string; status?: string; priority?: string; due_at?: string | null }
): TaskRow {
  const stmt = db.prepare(
    `insert into tasks(project_id, parent_id, title, status, priority, due_at, updated_at)
     values(?, ?, ?, ?, ?, ?, datetime('now'))`
  );
  stmt.run(
    row.project_id,
    row.parent_id,
    row.title,
    row.status ?? 'todo',
    row.priority ?? 'med',
    row.due_at ?? null
  );
  const rowid = db.prepare(`select last_insert_rowid() as id`).get() as any;
  const id = Number(rowid?.id);
  return getTaskById(db, id)!;
}

export function listTasksByProject(db: Db, projectId: number, status?: string): TaskRow[] {
  const base = `select * from tasks where project_id = ?`;
  const sql = status ? `${base} and status = ? order by id` : `${base} order by id`;
  const stmt = db.prepare(sql);
  return (status ? stmt.all(projectId, status) : stmt.all(projectId)) as TaskRow[];
}

export function updateTaskFields(
  db: Db,
  id: number,
  patch: Partial<Pick<TaskRow, 'parent_id' | 'title' | 'status' | 'priority' | 'due_at' | 'completed_at'>>
): TaskRow {
  const fields: string[] = [];
  const params: any[] = [];

  for (const [k, v] of Object.entries(patch)) {
    fields.push(`${k} = ?`);
    params.push(v);
  }
  fields.push(`updated_at = datetime('now')`);

  db.prepare(`update tasks set ${fields.join(', ')} where id = ?`).run(...params, id);
  return getTaskById(db, id)!;
}

export function insertTaskEvent(db: Db, taskId: number, type: string, payloadObj: any): TaskEventRow {
  const payload = JSON.stringify(payloadObj ?? {});
  db.prepare(`insert into task_events(task_id, type, payload) values(?, ?, ?)`)
    .run(taskId, type, payload);
  const rowid = db.prepare(`select last_insert_rowid() as id`).get() as any;
  const id = Number(rowid?.id);
  return db.prepare(`select * from task_events where id = ?`).get(id) as TaskEventRow;
}

export function listTaskEvents(db: Db, taskId: number): TaskEventRow[] {
  return db.prepare(`select * from task_events where task_id = ? order by id`).all(taskId) as TaskEventRow[];
}
