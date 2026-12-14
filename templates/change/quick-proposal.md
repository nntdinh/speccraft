# Plan Review: {{TITLE}}

> `{{ID}}` · {{MODE}} · {{MODULES}}
> - Requested outcome: {{SUMMARY}}
> - Scope and exclusions: {{TODO: exact changes and boundaries}}
> - Acceptance: {{TODO: observable outcomes}}
> - Decisions: {{TODO: approvals or unresolved questions}}
> - Living Docs to Update (`./docs`): {{TODO: affected paths}}

<!-- Assess the plan. Replace each prompt with concise evidence or a finding reference. -->
### 1. Requirement & Assumptions (No guessing)
- [ ] **Match spec 1-to-1** — Map each request to steps and exclude invented behavior.
- [ ] **No hidden assume** — Identify missing data, invalid inputs and decisions to clarify before coding.

### 2. Scope & Blast Radius (No extra bloat)
- [ ] **Touch right files only** — Name the exact modules and files affected.
- [ ] **No over-engineer & no rogue packages** — Justify abstractions and obtain approval before adding dependencies.
- [ ] **No break old stuff** — Preserve API signatures and existing data through migrations and rollback.

### 3. Logic, Edge Cases & Failure (Handle bad days)
- [ ] **Clear Input / Output** — Trace real inputs through business rules to expected outputs.
- [ ] **Cover edge cases** — Address null or empty values, partial failures, duplicate actions, concurrency and outages.
- [ ] **Safe stop** — Give stop conditions, retry bounds and error messages for risky operations.

### 4. Execution & Verify (Small steps, real proof)
- [ ] **Small atomic steps** — Split work into independently verifiable, reversible steps.
- [ ] **Real verify plan** — Specify real inputs, expected results and meaningful tests or manual checks.

<!-- Only if boxes remain open, replace this comment with the following section, one entry per open box.
### 5. Violations & Unverified Items
- Violation OR Unverified — criterion number and name, exact step/file and offending action or missing evidence.
  - Explanation — why it matters.
  - Proposed fix or Question — smallest correction or decision needed.
-->
