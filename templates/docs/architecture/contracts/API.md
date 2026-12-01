# API & Cross-Module Contracts Index

> **Modular Monolith Rule:** Document module-specific HTTP endpoints, events, and DTOs inside `docs/modules/<module>/MODULE.md` — keep this file as a thin gateway/cross-module index only.

## Shared / Gateway Endpoints

| Method / Event | Path / Name | Request | Response | Auth | Module |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/health` | — | `{ status: "ok" }` | Public | `core` |

## Module Contracts Directory
- See [docs/modules/README.md](../../modules/README.md) for the full list of per-module `MODULE.md` contracts.
