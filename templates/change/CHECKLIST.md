# {{SUMMARY}}

## 1. Requirement & Assumptions
- [ ] **Match spec 1-to-1** — Map each requirement to an action and acceptance check. No invented behavior.
- [ ] **No hidden assumptions** — Resolve unclear requirements. Validate missing data and invalid input.

## 2. Scope & Blast Radius
- [ ] **Touch right files only** — Name exact modules and file paths. Explain each change.
- [ ] **No over-engineering** — Reuse existing code. Get approval before adding dependencies.
- [ ] **Backward compatibility** — Preserve APIs, signatures and data. Plan safe migrations and rollback.

## 3. Logic, Edge Cases & Failure
- [ ] **Clear input/output** — Trace inputs through business rules to outputs.
- [ ] **Cover edge cases** — Address null, empty, partial failure, double submission, concurrency and unavailable services.
- [ ] **Safe stop** — Bound retries and dangerous operations. Define stop conditions and clear errors.

## 4. Execution & Verification
- [ ] **Small atomic steps** — Split work into independently verifiable, reversible steps.
- [ ] **Real verification** — Specify real input, expected output and automated or manual proof.

## 5. Issues & Unverified Items
| Item | Gap or reason | Impact | Fix or question |
| --- | --- | --- | --- |
