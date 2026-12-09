# Backend System Architecture Rules — {{PROJECT_NAME}}

> **Mandatory Read:** Backend workers (`tech-worker`) and QA workers (`qa-worker`) MUST read this before designing or writing backend code. Swarm Coordinator does NOT need to load this file.
> Edit via `/speccraft-arch-backend` or `speccraft rule backend --add "..."`.

## 1. Modular Monolith & Layer Boundaries
- Organize backend code by domain module (e.g., `src/modules/<module>/{api,application,domain,infra}`).
- Cross-module communication MUST go through each module's public facade/service or domain events — never import another module's internal repository/DB tables directly.
- Document every module's endpoints, schemas, and events in `docs/modules/<module>/MODULE.md`.

## 2. API, Data & Error Contracts
- Validate all external inputs at the API boundary (e.g., Zod / DTO schema validation).
- Return consistent structured error responses (HTTP status, error code, message) without leaking stack traces.
- Keep DB migrations reversible and backwards-compatible.

## 3. Custom Backend Rules
- (Add stack-specific backend rules below: framework, ORM, auth/RBAC, caching, logging, etc.)
