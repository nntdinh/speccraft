---
name: speccraft-propose
description: Scaffold and populate a coherent SpecCraft Change Proposal covering Product Spec, Technical Design, UI/UX + User Stories, Modular Docs mapping, and Swarm Dashboard.
---

# SpecCraft Propose

Create a concise, reviewable Change Proposal that keeps humans out of review bottlenecks.

## Procedure
1. **Read Rules & Living Truth (Strict Scope)**:
   - Read `.speccraft/rules/constitution.md`, `backend-architecture.md`, and `frontend-architecture.md`.
   - Read `docs/INDEX.md`, `docs/modules/README.md`, and affected `docs/modules/<module>/MODULE.md`.
   - **NEVER** scan `.speccraft/archive/` or unrelated `.speccraft/changes/` folders.
2. **Pick Mode & Modules**:
   - `quick`: small task (`speccraft new <slug> --mode quick --modules <mod>`)
   - `standard`: normal feature (`speccraft new <slug> --mode standard --modules <mod>`)
   - `swarm`: large multi-workstream feature (`speccraft new <slug> --mode swarm --modules <mod1,mod2> --shard-tasks`)
3. **Fill Change Artifacts Concisely** (respect the 250-line budget per file):
   - `proposal.md`: 5-line executive summary + decisions needing human sign-off.
   - `tech-design.md`: Mermaid delta diagram, Module/Contract table, **Tiered Verification Matrix** (Unit TDD / UI Smoke / Integration / Load / Docker Preview), and ADR trigger.
   - `ui-spec.md`: Mermaid user flow, Screen states (`Loading`/`Empty`/`Error`/`Success`), token impact, and **co-located User Stories + Acceptance Criteria** right below the screen spec.
   - `spec-delta.md`: Strictly testable `Given / When / Then` rules & edge cases.
   - `tasks.md` (or `tasks/*.md` shards): Group by workstream with disjoint `<!-- owns: ... -->` file globs and `<!-- rules: ... -->` headers.
   - `swarm-dashboard.md` (if `swarm` mode): Fill Worker Roster, module scope, and Resume Checkpoint so this change can be tracked and implemented later.
4. **Update `change.yaml`**:
   - Set `modulesAffected`, `pillarsAffected` (including `modules: ["docs/modules/<mod>/MODULE.md"]` or `new:...`), `verification`, and `status: "in-review"`.
5. **Validate**:
   - Run `speccraft validate <slug>` and fix any schema/link errors before Gate 1 or `speccraft-review`.
