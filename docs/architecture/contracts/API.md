# API & Cross-Module Contracts Index

> **Modular Monolith Rule:** Document module-specific HTTP endpoints, events, and DTOs inside `docs/modules/<module>/MODULE.md` — keep this file as a thin gateway/cross-module index only.

## Shared / Gateway Endpoints

| Method / Event | Path / Name | Request | Response | Auth | Module |
| --- | --- | --- | --- | --- | --- |
| `GET`, `HEAD` | `/`, `/index.html` | Local preview | HTML page or headers, 404 for other paths | Loopback only | [Component preview](../../design/DESIGN.md) |

## Module Contracts Directory
- [CLI and Git operations](../../modules/cli/MODULE.md) and [component data formats](../../modules/schemas/MODULE.md) are local interfaces.
- See [docs/modules/README.md](../../modules/README.md) for the full list of per-module `MODULE.md` contracts.
