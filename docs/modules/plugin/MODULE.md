# Plugin

## User story
As a product owner I want the AI to confirm my problem, wait for approval and deliver a feature I can test.
As a developer I want to approve a reproducible diagnosis before a fix and accept the running change before commits.
As a reader I want short replies and docs that keep decisions, risks and evidence clear.

As a developer I want one install for multiple projects with independent architecture rules.

## Acceptance criteria
A new plan has ten checks across four groups. Section 5 lists gaps and exceptions only. The detailed plan breaks work into reversible module tasks.

Caveman applies across all four workflows. Keep stories, diagrams, contracts and test results. Expand on request.

| Context | Example |
| --- | --- |
| Chat | Build passed. Preview blocked. Docker is offline. |
| Module docs | Duplicate email → HTTP 409. No account created. |

## Workflow
```mermaid
flowchart LR
    BriefOrCode --> Profile{Stack clear?}
    Profile -->|No| Ask --> BriefOrCode
    Profile -->|Yes| Onboard --> Route
    Route --> Quick & Plan & Diagnosis
    Diagnosis --> Reproduce --> Solution
    Quick & Plan & Solution --> Approval --> Code --> Tests --> Build --> Preview
    Preview -->|Feedback| Code
    Preview -->|Accepted| Commits --> Archive
```

## Contracts and behavior
Onboard creates missing project files. See [profile mapping](../../../README.md#project-profiles). The AI selects the profile. Generate backend or frontend architecture only on explicit request. WebKit requests both. Stack detection alone never adds either file. The helper rejects missing, unknown or conflicting choices and reuses saved profiles on repeat runs. Legacy configs remain unchanged.

For CLI and native apps verify a real command or launch. For HTTP apps verify the feature after readiness.

Plan rejects unsafe slugs and mixed manifest formats, and preserves progress on resume. Implement reads only the active change. The preview helper accepts reviewed build, optional start, health and URL arguments. HTTP failure or timeout blocks handoff. The agent checks the actual screen and records evidence before sign-off.

## Routing and acceptance

- Use Quick for local reversible presentation edits. Ask once unless immediate action was explicit. Skip planning files. Use a standard plan for wider changes or explicit requests.
- Bugs take priority. Verify the suspected cause with a minimal reproduction and a control. Report evidence, reproduction and solution. If uncertain, request missing evidence. Wait for approval before editing. For severe defects or likely recurrence, explain how to prevent the same mistake. Get approval for each optional measure before applying it. Verify any new test fails before the fix and passes after.
  - Missed step → propose a rule with its file and wording. For example, when adding a skill, check both the installer list and package contents.
  - Isolated logic → propose a unit test, e.g. quantity zero yields a zero total.
  - Cross-component failure → propose an integration test, e.g. retrying the same order request creates one database record.
- Suggest a branch for large tasks and difficult bugs. Switch only with consent.
- After acceptance, compare the tested version and commit only each task's changes. Preserve unrelated staged work. Keep the active record on failure. Record task SHAs and acceptance in PLAN.md or a short SUMMARY.md for quick edits and bugs.

## Archive contract

Run the internal implement helper from the project root with a kebab-case slug, full final task SHA and --accepted. The agent confirms user approval. The helper verifies the flag, HEAD and real directories. It renames .speccraft/changes/<slug> to .speccraft/archive/<slug> once. Exit 0 reports the destination. Exit 1 reports invalid input, a collision or an I/O failure. Retry only the failed step. Keep ignored records local and commit versioned moves separately.

## Verification
Run the [project checks](../../../README.md#development).
