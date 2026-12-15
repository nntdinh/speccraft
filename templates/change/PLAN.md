{{SUMMARY}}

## 1. Foundation (prep first)
- none | <or: db/auth/shared/config -> why needed -> rollback>

## 2. User stories
- US-1: <who> wants <action> -> done when: <check>
- US-2: <who> wants <action> -> done when: <check>

## 3. Build / Edit
| Step | For | File | Change | After |
| --- | --- | --- | --- | --- |
| 1 | Prep / US-1 | `path/file` | <what change> | - |
| 2 | US-1 | `path/file` | <what change> | 1 |

## 4. Edge & Check
- Edge: <null/empty | dup/race | timeout/fail> -> <behavior / error / stop>
- Check: `<real input>` -> `<expect output>` (`<test or manual check>`)

## 5. Unknowns / Ask
- `<unclear req or risk>` -> ask user before code