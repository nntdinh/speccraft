# Swarm Dashboard: {{TITLE}} (`{{ID}}`)

## Implementation Plan

<!-- Replace examples with all planned steps by role. Include exact paths, dependencies, expected checks and rollback.
Mirror verified progress from role reports. Only task shards count toward CLI progress. -->
- [ ] Backend — Confirm the contract with a failing test, implement the change and verify the expected response.
- [ ] Frontend — Use the agreed contract and verify success, empty and failure states.
- [ ] QA — After both handoffs, verify acceptance scenarios and enabled preview checks.

> **Persistent Swarm Tracker (Thin Coordinator Protocol):** Saved inside `.speccraft/changes/{{ID}}/` so you can pause, inspect progress, or resume in a later session.
> - **Coordinator** reads ONLY `constitution.md`, `proposal.md`, this dashboard, and `results/*.md` (never FE/BE architecture rules or detailed design specs).
> - **Workers** self-load their own rules/docs/skills and write a concise report (<= 40 lines) to their assigned `results/<role>.md` upon completion.
> - To resume later: start `/swarm` and run `/speccraft implement {{ID}}` — the coordinator spawns only unfinished workers.

## 1. Session Metadata
- **Change Slug:** `{{ID}}`
- **Modules Affected:** `{{MODULES}}`
- **Swarm Status:** `planned` (`planned` | `running` | `paused` | `completed`)
- **Last Updated:** `{{DATE}}`
- **Docker Preview URL:** _(filled from `results/qa.md` before Gate 2)_

## 2. Worker Roster & Ownership

| Worker | Shard File | Result File | Owned Globs | Mandatory Rules | Status | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `tech-worker` | `tasks/backend.md` | `results/backend.md` | `src/modules/**, src/api/**, src/core/**` | `constitution.md`, `backend-architecture.md` | `pending` | — |
| `ui-worker` | `tasks/frontend.md` | `results/frontend.md` | `src/ui/**, src/components/**` | `constitution.md`, `frontend-architecture.md` | `pending` | — |
| `qa-worker` | `tasks/qa.md` | `results/qa.md` | `docs/**, tests/**` | `constitution.md`, `backend-architecture.md`, `frontend-architecture.md` | `pending` | — |

## 3. Handoff & Resume Checkpoint
- **Completed Milestones:** _(none yet)_
- **Remaining / Deferred Work:** All shards pending Gate 1 approval.
- **Key Decisions / Blockers:** _(none)_
- **Next Action on Resume:** Run `speccraft context {{ID}} --role <role>` to get each pending worker's path allowlist (do not read worker docs in coordinator), spawn with `workspace:"share"`, and aggregate `results/*.md` when done.
