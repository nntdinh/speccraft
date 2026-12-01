# Swarm Dashboard: {{TITLE}} (`{{ID}}`)

> **Persistent Swarm Tracker:** Saved directly inside `.speccraft/changes/{{ID}}/` so you can pause, inspect progress, or resume implementation in a later session.
> To resume later: start `/swarm` and run `/speccraft implement {{ID}}` — the coordinator reads this file first and spawns only unfinished workers.

## 1. Session Metadata
- **Change Slug:** `{{ID}}`
- **Modules Affected:** `{{MODULES}}`
- **Swarm Status:** `planned` (`planned` | `running` | `paused` | `completed`)
- **Last Updated:** `{{DATE}}`
- **Docker Preview URL:** _(filled before Gate 2)_

## 2. Worker Roster & Ownership

| Worker | Shard File | Owned Globs | Mandatory Rules | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| `tech-worker` | `tasks/backend.md` | `src/modules/**, src/api/**, src/core/**` | `constitution.md`, `backend-architecture.md` | `pending` | — |
| `ui-worker` | `tasks/frontend.md` | `src/ui/**, src/components/**` | `constitution.md`, `frontend-architecture.md` | `pending` | — |
| `qa-worker` | `tasks/qa.md` | `docs/**, tests/**` | `constitution.md`, `backend-architecture.md`, `frontend-architecture.md` | `pending` | — |

## 3. Handoff & Resume Checkpoint
- **Completed Milestones:** _(none yet)_
- **Remaining / Deferred Work:** All shards pending Gate 1 approval.
- **Key Decisions / Blockers:** _(none)_
- **Next Action on Resume:** Run `speccraft context {{ID}} --role <role>` for each pending worker, spawn with `workspace:"share"`, and continue unchecked `- [ ]` tasks.
