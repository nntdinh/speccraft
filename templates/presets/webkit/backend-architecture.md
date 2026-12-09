# Backend System Architecture Rules (WebKit) — {{PROJECT_NAME}}

> **Mandatory Read:** Backend workers (`tech-worker`) and QA workers (`qa-worker`) MUST read this before designing or writing backend code. Swarm Coordinator does NOT need to load this file.
> Edit via `/speccraft-arch-backend` or `speccraft rule backend --add "..."`.

## 1. Modular Monolith + Clean Architecture
- Organize backend code by domain module: `src/modules/<module>/{api,application,domain,infra}` (cross-cutting concerns live in `src/shared/`).
- **Strict Inward Dependency Rule:**
  - `domain/` — Entities, value objects, domain errors, repository interfaces (zero framework/ORM imports).
  - `application/` — Use cases / services, DTOs, ports (depends only on `domain/`).
  - `infra/` — DB/ORM repositories, external API clients, queues (implements `domain/` & `application/` interfaces).
  - `api/` — Thin controllers/routes, input validation, response mappers (zero business logic).
- **Module Isolation:** Cross-module calls MUST go through a module's public facade/service or domain events — never import another module's `infra/` or query its DB tables directly.

## 2. Centralized Error Handling & API Contracts
- **Global Error Middleware:** Catch all errors in one middleware; map typed domain/app errors (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`) to consistent HTTP status codes and JSON shape: `{ code, message, traceId, details? }`.
- Never leak stack traces or raw DB errors to clients; log full error + stack internally with `traceId`.
- Validate all external inputs at the `api/` boundary (e.g., Zod / DTO schema) and keep DB migrations reversible.

## 3. Traceability (`traceId`) & Structured Logging
- **End-to-End `traceId`:** Entry middleware reads `X-Trace-Id` / `X-Request-Id` (or generates a UUID), stores it in request context (e.g., `AsyncLocalStorage` / Context), propagates it to logs + downstream HTTP/queue calls, and returns it in response headers and error payloads.
- **Log What Matters (Structured JSON):** Log request start/end (method, path, status, durationMs), auth/RBAC denials, external service failures, and critical business transitions (e.g., payments, state changes). Avoid noisy logs inside loops.
- **No Sensitive Data in Logs:** Mask or omit passwords, tokens, API keys, and PII.

## 4. Reliability & Security
- Enforce AuthN/AuthZ in middleware/guards before entering `application/` use cases.
- Wrap multi-write domain operations in DB transactions and set explicit timeouts on external HTTP calls.
- Document every module's endpoints, schemas, and events in `docs/modules/<module>/MODULE.md`.

## 5. Custom Backend Rules
- (Add stack-specific rules below: framework, ORM, auth/RBAC, caching, queue, etc.)
