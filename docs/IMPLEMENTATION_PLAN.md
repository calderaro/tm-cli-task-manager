# Task Manager CLI (tm) — Implementation Plan (v1)

This document is the **source of truth** for the v1 build plan.
It contains:
1) an **ordered TODO list with status**, and
2) detailed notes/acceptance criteria per task.

Status legend:
- **TODO** = not started
- **DOING** = in progress
- **BLOCKED** = cannot proceed
- **DONE** = completed

---

## 1) Ordered TODO list (v1)

> Note: IDs are stable so you can reference them in PRs/commits.

| ID | Status | Area | Task |
|---:|:------:|------|------|
| 1.1 | DONE | Repo | Create folder structure (`src/`, `docs/`, `test/`, db dirs) |
| 1.2 | DONE | Repo | Add `.gitignore` (node_modules, dist, *.db, .env) |
| 1.3 | DONE | Repo | Create `package.json` + scripts (`build`, `dev`, `test`) + `bin` entry for `tm` |
| 1.4 | DONE | Repo | Add `tsconfig.json` and confirm `npm run build` outputs `dist/` |
| 1.5 | DONE | Repo | Add `README.md` (quickstart + examples) |

| 2.1 | DONE | Core | Implement error classes + exit code mapping (2/3/4) |
| 2.2 | DONE | Core | Implement output helper enforcing `--json` purity |
| 2.3 | DONE | Core | Implement config/db-path resolution (`--db` > `TM_DB_PATH` > `~/.tm/tasks.db`) |
| 2.4 | DONE | Core | Implement date helpers (parse due date, normalize) (optional) |

| 3.1 | DONE | DB | Implement DB open + pragmas (WAL optional, `foreign_keys=ON`, busy_timeout) |
| 3.2 | DONE | DB | Add migrations folder + `001_init.sql` (schema from DESIGN.md) |
| 3.3 | DONE | DB | Implement migration runner (idempotent; run on startup) |
| 3.4 | DONE | DB | Implement query helpers (projects/tasks/events CRUD used by commands) |

| 4.1 | DONE | Domain | Implement task tree builder (flat rows → tree; stable ordering) |
| 4.2 | DONE | Domain | Implement validation: parent exists + same-project constraint |
| 4.3 | DONE | Domain | Implement cycle prevention (ancestor walk) |
| 4.4 | DONE | Domain | Implement descendants retrieval (recursive CTE) for cascade |

| 5.1 | DONE | CLI | Implement `src/cli.ts` with global options (`--db`, `--json`, `--quiet`) |
| 5.2 | DONE | CLI | Implement command context injection (db + opts) |
| 5.3 | DONE | CLI | Implement global error handler (maps errors → exit codes; JSON errors when `--json`) |

| 6.1 | DONE | Cmd:project | `tm project add <key> "<name>"` |
| 6.2 | DONE | Cmd:project | `tm project ls` |
| 6.3 | DONE | Cmd:project | `tm project archive <key>` (optional for v1; can defer) |

| 7.1 | DONE | Cmd:task | `tm task add -p <projectKey> "<title>" [--parent ...] ...` |
| 7.2 | DONE | Cmd:task | `tm task ls -p <projectKey> [--status ...] [--flat]` |
| 7.3 | DONE | Cmd:task | Human tree renderer (indentation + consistent line format) |
| 7.4 | DONE | Cmd:task | `tm task show <id>` (includes subtree + events) |
| 7.5 | DONE | Cmd:task | `tm task set <id> ...` (incl re-parent + cycle checks) |
| 7.6 | DONE | Cmd:task | `tm task done <id> [--cascade]` (parent can be done with open children by default) |
| 7.7 | DONE | Cmd:task | `tm task comment <id> "<text>"` |

| 8.1 | DONE | Tests | Unit tests: tree builder |
| 8.2 | DONE | Tests | Unit tests: cycle prevention + same-project validation |
| 8.3 | DONE | Tests | Integration tests: CLI happy path on temp DB |
| 8.4 | DONE | Tests | Integration tests: `--json` purity + correct exit codes |

| 9.1 | DONE | Polish | Help text/examples for each command (`--help`) |
| 9.2 | DONE | Polish | Final README examples for agent usage (`--json`) |
| 9.3 | DONE | Release | Smoke test on clean machine/user (fresh DB) |

---

## 2) Detailed task notes & acceptance criteria

### 1. Repo scaffolding & tooling
#### 1.1 Create folder structure
**Notes**
- Suggested structure:
  - `src/cli.ts`
  - `src/commands/project/*.ts`
  - `src/commands/task/*.ts`
  - `src/db/index.ts`, `src/db/migrate.ts`, `src/db/migrations/001_init.sql`
  - `src/domain/*`
  - `src/lib/*`
  - `test/*`

**Acceptance criteria**
- Structure matches the design document; easy to navigate.

#### 1.3 Package + scripts + bin
**Acceptance criteria**
- `npm run build` creates `dist/`
- `node dist/cli.js --help` runs
- `npm link` (optional) provides `tm` command locally

---

### 2. Core libraries
#### 2.1 Errors + exit codes
**Acceptance criteria**
- `ValidationError` → exit 2
- `NotFoundError` → exit 3
- unexpected/db → exit 4

#### 2.2 Output helper
**Acceptance criteria**
- In `--json` mode: stdout is *only* JSON.
- Errors in `--json` mode: emit `{ "error": { "message": "...", "code": "..." } }`

#### 2.3 DB path resolution
**Acceptance criteria**
- Precedence: `--db` > `TM_DB_PATH` > `~/.tm/tasks.db`
- Creates parent directory if missing.

---

### 3. Database layer
#### 3.1 DB open + pragmas
**Acceptance criteria**
- `foreign_keys=ON` is set
- Busy timeout prevents common "database is locked" pain

#### 3.3 Migration runner
**Acceptance criteria**
- Safe to run on each CLI invocation
- Creates schema on first run

---

### 4. Domain logic
#### 4.1 Tree builder
**Acceptance criteria**
- Handles arbitrary depth
- Stable ordering (recommend: by `id` for v1)

#### 4.3 Cycle prevention
**Acceptance criteria**
- Cannot set parent to self
- Cannot create cycles by re-parenting

#### 4.4 Descendants CTE
**Acceptance criteria**
- `--cascade` updates all descendants in a transaction

---

### 5–7. CLI + commands
(Implementation should follow `docs/DESIGN.md` command specs exactly.)

Key behavioral acceptance:
- Completing a parent **does not** auto-complete children unless `--cascade`.
- `--json` is strict JSON for all commands.

---

### 8. Tests
**Acceptance criteria**
- Running tests uses a temporary DB path and does not touch user home.
- Exit codes and JSON shapes are asserted.

---

## 3) Definition of Done (v1)
- `tm project add demo "Demo"` works
- `tm task add -p demo "Parent"` works
- `tm task add -p demo --parent <id> "Child"` works (arbitrary depth supported)
- `tm task ls -p demo` shows tree
- `tm task done <parent>` marks parent done without changing child
- `tm task done <parent> --cascade` marks all descendants done
- `tm task comment <id> "..."` appears in `tm task show <id>`
- `--json` emits strict JSON for success and error cases
- Exit codes match: 0/2/3/4
