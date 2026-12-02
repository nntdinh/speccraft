# Module: `cli`

## Executive Summary

The `cli` module (`src/cli/index.ts`) provides the `speccraft` Commander-based executable entrypoint.
It resolves the CLI version from `package.json` via `getPackageRoot()`, defines subcommands, parses flags and comma-separated arguments, and delegates domain work to `../core/*` services against `process.cwd()`.
Results are rendered with `picocolors` (or `--json` where supported), and operational or validation failures set `process.exitCode = 1`.
Note: the provided `src/cli/index.ts` excerpt is truncated inside the `rule` command, so the command definitions for `context`, `preview`, `scan`, `devops`, and `install-plugin` are not visible beyond their top-level imports.

## Primary Workflow

```mermaid
flowchart TD
    A["CLI Invocation (speccraft)"] --> B["getCliVersion() via package.json"]
    B --> C["Commander program.name('speccraft')"]
    C --> D["Parse subcommand, args, and options"]
    D --> E{"Normalize inputs"}
    E -->|"--target all or csv"| F["Expand TargetAgent[]"]
    E -->|"--modules csv"| G["Split and trim module list"]
    E -->|"scope = all | general | backend | frontend"| H["Resolve RuleScope[]"]
    F --> I["Delegate to ../core/* service with process.cwd()"]
    G --> I
    H --> I
    D --> I
    I --> J{"Success / valid?"}
    J -->|Yes| K["Print picocolors summary or JSON"]
    J -->|No| L["Log error / issues and set process.exitCode = 1"]
```

## Contracts & Interfaces

| CLI Command | Arguments & Options | Delegated Core Service(s) | Output / Exit Behavior |
| --- | --- | --- | --- |
| `init` | `--name <name>`, `--ui <mode>` (`design-as-code`), `--target <agents>` (`antigravity`), `--force` | `initProject` (`../core/scaffold.js`) | Prints created/skipped file counts and config path |
| `new <slug>` | `-t, --title`, `-m, --mode` (`standard`), `--modules`, `--shard-tasks` | `createChange` (`../core/scaffold.js`) | Prints manifest ID, mode, created files; `exitCode = 1` on error |
| `quick <slug> [summary]` | `-t, --title`, `--modules` | `createChange` (`mode: "quick"`, `shardTasks: false`) | Prints created quick spec files; `exitCode = 1` on error |
| `validate [slug]` | `--json` (`false`) | `validateWorkspace` (`../core/validator.js`) | Prints JSON or error/warning list; `exitCode = 1` if `!result.valid` |
| `status` | `--json` (`false`) | `getWorkspaceStatus` (`../core/status.js`) | Prints JSON or active change progress; `exitCode = 1` on error |
| `archive <slug>` | `--force` (`false`) | `archiveChange` (`../core/archive.js`) | Prints archive path and task counts; `exitCode = 1` on error |
| `rule [scope]` (alias `constitution`) | `--add <rule>`, `--list`, `--force`; scopes: `general`, `backend`, `frontend`, `all` | `listRules`, `appendRule`, `ensureRuleFile` (`../core/rules.js`) | Lists rule files, appends bullet, or ensures template |
| `context`, `preview`, `scan`, `devops`, `install-plugin` | *Truncated in source excerpt* | Imported: `buildScopedContext`, `loadConfig`, `scanRepository`, `auditDevopsReadiness`, `initOpsRunbook`, `writeDevopsPlan`, `getPluginDir` | *Implementation omitted in truncated excerpt* |

## Key Files & Responsibilities

| File | Responsibility |
| --- | --- |
| `src/cli/index.ts` | Defines the `speccraft` Commander `program`, resolves CLI version (`getCliVersion`), parses options, delegates to `../core/*` modules, formats console/`--json` output, and maps errors/invalid validation to `process.exitCode = 1`. |
