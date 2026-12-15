# Cli

## User story
As a developer I want one command to install four skills and retire older versions.

## Acceptance criteria
Help shows only install-plugin. Output includes the backup folder when files change. Unknown commands and invalid targets return a nonzero exit code.

## Workflow
```mermaid
flowchart LR
    Arguments --> Commander --> Installer --> Result
```

## Contracts and behavior
Use --target codex, antigravity or all. --dest selects one home. Install all presets. Choose the stack at onboarding. Repo-only Git CI uses scripts/git-flow.mjs for check, commit-push and release. Mutating Git operations require --apply.

## Verification
Run the [project checks](../../../README.md#development).
