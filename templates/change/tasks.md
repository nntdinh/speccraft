# Implementation Plan: {{TITLE}}

> Replace the examples with ordered, atomic steps. Remove irrelevant work.
> Each checkbox needs an action, exact file, prerequisite, verification with expected result and rollback where relevant.
> Check only after execution and verification.

## Workstream: Backend / Tech
<!-- owns: src/api/**, src/core/** -->
- [ ] [TDD] Write failing unit/contract tests for core logic (`REQ-01`)
- [ ] Implement core modules & contracts per `tech-design.md`

## Workstream: Frontend / UI
<!-- owns: src/ui/**, src/components/** -->
- [ ] Implement screen layout & states (`Loading`, `Empty`, `Error`, `Success`) per `ui-spec.md`
- [ ] Verify UI against `docs/design/tokens.json` & run smoke check

## Workstream: Verification, Docker Preview & Living Docs Sync
<!-- owns: docs/**, tests/** -->
- [ ] Run enabled tiers from `tech-design.md` Verification Matrix
- [ ] Build Docker preview (`docker compose up -d --build`) and verify preview URL
- [ ] Run `drift_check` and sync module User Stories & API contracts back into `docs/modules/`
