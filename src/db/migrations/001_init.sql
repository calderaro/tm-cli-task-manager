create table if not exists projects (
  id integer primary key,
  key text not null unique,
  name text not null,
  created_at text not null default (datetime('now')),
  archived_at text
);

create table if not exists tasks (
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

create index if not exists idx_tasks_project on tasks(project_id);
create index if not exists idx_tasks_parent on tasks(parent_id);
create index if not exists idx_tasks_status on tasks(status);

create table if not exists task_events (
  id integer primary key,
  task_id integer not null references tasks(id),
  type text not null,
  payload text not null,
  created_at text not null default (datetime('now'))
);

create index if not exists idx_task_events_task on task_events(task_id);

create table if not exists schema_version (
  version integer not null
);

-- initialize schema_version if empty
insert into schema_version(version)
select 1
where not exists (select 1 from schema_version);
