# Core

## User story
As a maintainer I want to update the plugin without losing local instructions.

## Acceptance criteria
Reinstall produces one managed block. Invalid markers stop the update. Unrelated files remain intact.

## Workflow
```mermaid
flowchart LR
    Target --> Rules --> Skills --> Templates
```

## Contracts and behavior
Codex uses AGENTS.md in its home. Antigravity uses rules/AGENTS.md and plugin.json. Each skill receives its own assets. Bundled template files are refreshed during install. Project files are created separately.

## Verification
Run the [project checks](../../../README.md#development).
