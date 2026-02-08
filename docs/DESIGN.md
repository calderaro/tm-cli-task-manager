# Task Manager CLI (tm) — Design Document (v1)

**Status:** Draft (design locked for initial implementation)

## 0. Goal
Build a simple, agent-friendly CLI task manager that persists projects and tasks in a local SQLite database. It must support projects, tasks, arbitrary-depth subtasks, and event/comment logging.

Primary user: **AI agents** (and humans) needing a scriptable place to document work.

Non-goals (v1):
- Multi-user sync / server mode
- Collaboration, permissions
- Rich UI (TUI)
- Attachments/blob storage

## 1. Guiding Principles
- **SQLite-first:** single-file DB, zero ops.
- **Agent-friendly I/O:** deterministic, parseable output (`--json`), stable exit codes.
- **Append-only history:** comments/events stored as immutable records.
- **Arbitrary depth subtasks:** via adjacency list (`parent_id`) with cycle prevention.
- **Safe defaults:** no destructive deletes by default; prefer archival.

## 2. Terminology
- **Project**: container for tasks; addressed by stable `key` (slug).
- **Task**: work item. May be a root task or subtask.
- **Subtask**: a task with `parent_id` set.
- **Event**: an append-only record associated with a task (comment, status change, metadata change).

## 3. Data Model
### 3.1 Projects
Fields:
- `id` (integer PK)
- `key` (text, unique, required) — stable slug, e.g. `openclaw`
- `name` (text, required)
- `created_at` (text, default now)
- `archived_at` (text, nullable)

### 3.2 Tasks (Adjacency List)
Fields:
- `id` (integer PK)
- `project_id` (FK → projects.id, required)
- `parent_id` (FK → tasks.id, nullable)
- `title` (text, required)
- `status` (text, required, default `todo`)
- `priority` (text, required, default `med`)
- `due_at` (text, nullable)
- `created_at` (text, default now)
- `updated_at` (text, default now)
- `completed_at` (text, nullable)

Enums (v1):
- status: `todo | doing | blocked | done | canceled`
- priority: `low | med | high`

### 3.3 Task Events
Fields:
- `id` (integer PK)
- `task_id` (FK → tasks.id, required)
- `type` (text, required): `comment | status_change | meta`
- `payload` (text, required): JSON string
- `created_at` (text, default now)

Notes:
- Events are **append-only**.
- The canonical task state lives in `tasks` row; `task_events` is history/audit.

## 4. SQLite Schema (v1)
Migration file: `migrations/001_init.sql`

```sql
create table projects (
  id integer primary key,
  key text not null unique,
  name text not null,
  created_at text not null default (datetime('now')),
  archived_at text
);

create table tasks (
  id integer primary key,
  project_id integer not null references projects(id),
  parent_id integer references tasks(id),

  title text not null,
  status text not null default 'todo',
  priority text not null default 'med',
  due_at text,

  created_at text not null default (datetime('now')),
  updated_at text not null default (datetime('now')),
  completed_at text
);

create index idx_tasks_project on tasks(project_id);
create index idx_tasks_parent on tasks(parent_id);
create index idx_tasks_status on tasks(status);

create table task_events (
  id integer primary key,
  task_id integer not null references tasks(id),
  type text not null,
  payload text not null,
  created_at text not null default (datetime('now'))
);

create index idx_task_events_task on task_events(task_id);

-- Schema versioning
create table schema_version (
  version integer not null
);
insert into schema_version(version) values (1);
```

## 5. Invariants & Validation Rules
These are enforced in application logic:

### 5.1 Parent/Project consistency
If `parent_id` is set:
- parent task must exist
- parent task must belong to the **same project** as the child

### 5.2 Cycle prevention
When setting `tasks.parent_id` to `P` for task `T`:
- reject if `P == T.id`
- walk ancestors from `P` upward; reject if any ancestor id equals `T.id`

Complexity: O(depth) per parent change.

### 5.3 Completing parents with open children
**Allowed.**
- `tm task done <id>` marks only that task as `done` (unless `--cascade`).
- Children remain unchanged.

## 6. Query Patterns
### 6.1 Descendants via recursive CTE (for `--cascade`)
```sql
with recursive tree(id) as (
  select id from tasks where id = ?
  union all
  select t.id
  from tasks t
  join tree on t.parent_id = tree.id
)
select id from tree;
```

### 6.2 Cascade completion (single transaction)
Update all ids returned by the CTE (either inline in SQL or via parameterized list).

## 7. CLI Specification
Binary name: **`tm`** (working name).

### 7.1 Global options
- `--db <path>`: override DB path
- `--json`: machine-readable output only
- `--quiet`: suppress non-essential output (ignored when `--json` is set)

Environment:
- `TM_DB_PATH`: default DB path override

Default DB path:
- `~/.tm/tasks.db`

### 7.2 Exit codes
- `0` success
- `2` invalid arguments / validation error
- `3` not found
- `4` database / unexpected error

### 7.3 Commands
#### Projects
- `tm project add <key> "<name>" [--json]`
- `tm project ls [--json]`
- (v1 optional) `tm project archive <key> [--json]`

#### Tasks
- `tm task add -p <projectKey> "<title>" [--parent <taskId>] [--priority low|med|high] [--due YYYY-MM-DD] [--json]`
- `tm task ls -p <projectKey> [--status <status>] [--flat] [--json]`
- `tm task show <id> [--json]`
- `tm task set <id> [--status <status>] [--priority <priority>] [--due <date|null>] [--parent <id|null>] [--json]`
- `tm task done <id> [--cascade] [--json]`
- `tm task comment <id> "<text>" [--json]`

### 7.4 Output formats
When `--json` is set:
- Output must be **valid JSON only** (no banners, no progress text).

Recommended JSON shapes:
- `project add`: `{ "project": { ... } }`
- `project ls`: `{ "projects": [ ... ] }`
- `task add`: `{ "task": { ... } }`
- `task ls --flat --json`: `{ "tasks": [ {id,parentId,...}, ... ] }`
- `task ls --json` (tree): `{ "project": {...}, "tasks": [ {id, children:[...]}, ... ] }`
- `task show --json`: `{ "task": {..., "children": [...], "events": [...] } }`

When `--json` is not set:
- Human-readable.
- `task ls` default: tree view (indentation).

## 8. Transactions & Concurrency
- All write operations run inside transactions.
- DB access is local; concurrency assumed low.
- Prefer `better-sqlite3` (synchronous) for simplicity in a CLI.

## 9. Implementation Plan (Repository Layout)
Suggested structure:

- `src/cli.ts` — entrypoint
- `src/commands/` — command handlers
- `src/db/`
  - `src/db/index.ts` — open DB, pragmas, helpers
  - `src/db/migrate.ts` — migration runner
  - `src/db/migrations/001_init.sql`
- `src/domain/` — validation (cycle checks), tree building
- `docs/DESIGN.md` — this document

Dependencies (proposed):
- `commander`
- `better-sqlite3`
- `zod` (optional) for input validation

## 10. Future Enhancements (Post-v1)
- FTS search (SQLite FTS5) for titles/comments
- Tagging/labels
- Task links (dependencies)
- Import/export (JSON)
- `--ndjson` streaming for logs
- Postgres adapter for shared mode
