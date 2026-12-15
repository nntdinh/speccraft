# Plugin

## User story
As a product owner I want the AI to confirm my problem, wait for approval and deliver a feature I can test.
As a reader I want short replies and docs that keep decisions, risks and evidence clear.

As a developer I want one install for multiple projects with independent architecture rules.

## Acceptance criteria
A new plan has ten checks across four groups. Section 5 lists gaps and exceptions only. The detailed plan breaks work into reversible module tasks.

Caveman applies across all three workflows. Keep stories, diagrams, contracts and test results. Expand on request.

| Context | Example |
| --- | --- |
| Chat | Build passed. Preview blocked. Docker is offline. |
| Module docs | Duplicate email → HTTP 409. No account created. |

## Workflow
```mermaid
flowchart LR
    BriefOrCode --> Profile{Stack clear?}
    Profile -->|No| Ask --> BriefOrCode
    Profile -->|Yes| Onboard --> Checklist --> Plan --> Approval --> Code --> Tests --> Docs --> Preview --> Feedback
```

## Contracts and behavior
Onboard creates missing project files. See [profile mapping](../../../README.md#project-profiles). The AI selects the profile. Generate backend or frontend architecture only on explicit request. WebKit requests both. Stack detection alone never adds either file. The helper rejects missing, unknown or conflicting choices and reuses saved profiles on repeat runs. Legacy configs remain unchanged.

For CLI and native apps verify a real command or launch. For HTTP apps verify the feature after readiness.

Plan rejects unsafe slugs and mixed manifest formats, and preserves progress on resume. Implement reads only the active change. The preview helper accepts reviewed build, optional start, health and URL arguments. HTTP failure or timeout blocks handoff. The agent checks the actual screen and records evidence before sign-off.

## Verification
Run the [project checks](../../../README.md#development).
