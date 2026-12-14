# Backend Architecture (.NET)

Modular Monolith + Vertical Slice + pragmatic DDD.
One deployable backend. No microservices. Create folders only when needed.

## Structure
```text
Backend/
├── src/
│   ├── Host/                         # Startup, DI, HTTP pipeline
│   │   ├── Bootstrap/
│   │   ├── Middleware/
│   │   ├── Configuration/
│   │   ├── Extensions/
│   │   └── Program.cs
│   ├── Modules/{Module}/             # Business capability, e.g. Orders
│   │   ├── {Module}.Contracts/       # Public module API
│   │   │   ├── I{Module}Module.cs
│   │   │   ├── Models/              # Public DTOs
│   │   │   └── Events/              # Integration events
│   │   ├── {Module}.Core/            # Business and use case logic
│   │   │   ├── Features/{UseCase}/   # e.g. CancelOrder
│   │   │   │   ├── Endpoint.cs
│   │   │   │   ├── Command.cs | Query.cs
│   │   │   │   ├── Handler.cs
│   │   │   │   ├── Validator.cs
│   │   │   │   └── Response.cs
│   │   │   ├── Domain/
│   │   │   │   ├── Aggregates/      # Roots and owned entities
│   │   │   │   ├── ValueObjects/
│   │   │   │   ├── Events/          # Internal domain events
│   │   │   │   ├── Services/
│   │   │   │   ├── Policies/
│   │   │   │   └── Errors/
│   │   │   └── Abstractions/        # Ports owned by consumers
│   │   │       ├── Persistence/
│   │   │       ├── Services/
│   │   │       └── Messaging/
│   │   └── {Module}.Infrastructure/
│   │       ├── Persistence/
│   │       │   ├── {Module}DbContext.cs
│   │       │   ├── Configurations/
│   │       │   ├── Repositories/
│   │       │   ├── ReadStores/
│   │       │   └── Migrations/
│   │       ├── Messaging/          # Outbox, inbox when needed
│   │       ├── Caching/
│   │       ├── BackgroundJobs/
│   │       ├── Integrations/
│   │       ├── Configuration/
│   │       └── {Module}Module.cs    # Module registration
│   ├── BuildingBlocks/              # Shared technical code
│   │   ├── Domain/
│   │   ├── Application/
│   │   ├── Messaging/
│   │   ├── Persistence/
│   │   ├── Caching/
│   │   ├── Security/
│   │   ├── Observability/
│   │   └── Web/
│   └── Integrations/                # Shared external adapters
├── tests/
│   ├── Architecture/
│   ├── Unit/{Module}/
│   ├── Integration/{Module}/
│   ├── EndToEnd/
│   └── Shared/
├── docs/ADRs/
├── deploy/
├── scripts/
├── Directory.Build.props
├── Directory.Packages.props
└── Backend.sln
```

## Boundaries (MUST)
- Host -> Infrastructure -> Core -> Contracts. Host may compose Core endpoints.
- Core never imports Infrastructure, Host, or concrete providers.
- Domain never imports Features, HTTP, ORM, or technical ports.
- Features use Domain, Abstractions, and Contracts.
- Other modules use public Contracts only. No private entities, handlers, or DbContexts.
- Contracts expose immutable DTOs, interfaces, events. No internal models.
- BuildingBlocks and shared Integrations never depend on business modules.
- No cycles. Enforce with project references, internal visibility, architecture tests.
- Default: three assemblies per module. Small modules may merge Core and Infrastructure; keep logical boundaries. Split Presentation if strict framework isolation is needed.

## Features & Layers
- Host: startup, module registration, middleware, auth, health, observability. No business logic.
- Endpoint: bind input, transport auth, call use case, map HTTP response. HTTP types stay out of handlers/domain.
- Validator: input constraints. Handler: use case, access checks, transaction orchestration.
- Domain: business rules and valid state changes. Use rich models only for complex behavior.
- Command writes. Query reads. Query may use read projections. No separate DB or mediator required.
- Keep DTOs, mapping, validation, and handlers near their feature. Group small types if clearer.
- Do not chain unrelated handlers. Extract real shared behavior into Domain or application code.
- Abstractions: only needed ports. Keep feature-local ports local. No generic ORM wrappers by default.
- Infrastructure: implement ports, persistence, cache, messaging, adapters. Jobs call use cases, not duplicated business logic.
- BuildingBlocks: business-free primitives. Keep pure abstractions separate from framework code.
- Shared integrations: reuse external adapters. Keep business-specific adapters inside modules.

## Data & Communication
- Use in-process public contracts for immediate results; events for decoupled reactions. No internal HTTP/gRPC.
- Default: one relational DB, schema and DbContext per module, owned migrations where supported.
- Never write another module's tables or use its DbContext/repository. Explicit read-only reporting projections are allowed.
- Local ACID first. Cross-module invariants need explicit coordinated transaction or eventual consistency with recovery.
- Reliable events: transactional Outbox. Retried consumers: idempotency/Inbox. No exactly-once assumption.
- Cache is not truth. Add distributed cache, locks, brokers, Saga, Event Sourcing only for real needs.

## Quality
- Enforce server-side authorization, validation, parameterized queries, secret management.
- Use cancellation for async I/O, clear transactions, structured logs, correlation IDs, consistent errors.
- Unit-test domain rules. Integration-test features and real persistence. E2E critical workflows.
- CI checks module boundaries, cycles, dependency direction, domain purity.
- Read target slice first; trace needed domain, contracts, adapters, tests. Follow engineering-principles.md.
