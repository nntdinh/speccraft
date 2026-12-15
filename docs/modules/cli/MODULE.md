# Cli

## User story
As a developer I want one command to install all three skills.

## Acceptance criteria
Help shows only install-plugin. Unknown commands and invalid targets return a nonzero exit code.

## Workflow
```mermaid
flowchart LR
    Arguments --> Commander --> Installer --> Result
```

## Contracts and behavior
Use --target codex, antigravity or all. --dest selects one home. --webkit switches architecture templates. Repo-only Git CI uses scripts/git-flow.mjs for check, commit-push and release. Mutating Git operations require --apply.

## Verification
Run the [project checks](../../../README.md#development).
