# Engineering Rules

## Principles
- KISS: Use the simplest correct solution.
- DRY: Reuse shared knowledge, not merely similar code.
- YAGNI: Build only what is needed now.
- SOLID:
  - S: One clear responsibility and reason to change.
  - O: Use composition when behavior varies. No speculative extension points.
  - L: Implementations must honor their contracts.
  - I: Small interfaces. No unused methods.
  - D: Business logic must not depend on infrastructure implementations.
- Keep related code close. Keep unrelated code independent.
- Prefer explicit dependencies and clear control flow.

## Code Hygiene
- Prefer one main type per file. Group small related types if clearer.
- Aim for functions <50 lines and files <250 lines. Split by responsibility, not line count.
- Use clear business names. Avoid vague Helper, Manager, Utils classes.
- Name meaningful constants. Put configurable values in configuration.
- Prefer guard clauses, early returns, shallow nesting, strong types.
- Comments explain why, not what. Remove dead code.
- Never swallow errors, leak secrets, or log sensitive data.

## Changes & Context
- Start with target module, feature, direct dependencies, and tests.
- Expand scope when correctness, security, or integration requires it.
- Reuse existing code. Make the smallest complete change.
- Follow existing conventions. No unrelated refactors or speculative abstractions.
- Do not add dependencies without a clear need.
- Keep public contracts stable unless change is required.
- Update relevant tests. Run checks. Report checks not run.
- Keep output concise. Do not duplicate documentation.

## Priority
- Correctness and security first. Simplicity over cleverness.
- Architecture boundaries are mandatory. Size limits are guidelines.
