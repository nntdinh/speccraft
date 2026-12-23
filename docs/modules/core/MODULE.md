# Core

## User story
As a maintainer I want to update the plugin without losing local instructions.

## Acceptance criteria
Reinstall produces one managed block. Invalid markers stop the update. Unrelated files remain intact.

## Workflow
```mermaid
flowchart LR
    Target --> Validate --> Backup --> Install
    Install -->|Write fails| Restore
```

## Contracts and behavior
Codex uses AGENTS.md in its home. Antigravity uses rules/AGENTS.md and plugin.json. Both targets install onboard, plan, fixbug, implement and caveman. The implement skill includes preview.mjs and archive.mjs. Each skill receives its own assets. Bundled template files are refreshed during install. Project files are created separately.

## Upgrade
- Match retired skill folder and frontmatter name. Never delete by prefix.
- Antigravity only. Match four known workflow manifests by name and entry. Keep unrecognized files.
- Back up replaced files and retired entries under `.speccraft-backups/install-*`. Skip identical files.
- Refuse linked paths or malformed managed blocks. On write failure, attempt to restore the affected target.
- With `--target all`, each agent upgrades independently.

## Verification
Run the [project checks](../../../README.md#development).
