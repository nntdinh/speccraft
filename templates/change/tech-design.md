# Technical Design: {{TITLE}}

## Architecture Diagram (Delta)

```mermaid
flowchart LR
    A["{{TODO: Caller}}"] --> B["{{TODO: New/Modified Module}}"]
    B --> C["{{TODO: Store / Service}}"]
```

## Component & Contract Changes
| Component / File | Action (`NEW`/`MODIFY`) | Contract / Notes |
| --- | --- | --- |
| {{TODO: path/to/file}} | `MODIFY` | {{TODO: API/schema change}} |

## Tiered Verification Strategy
> Select only the tiers justified by this change's risk profile.

| Tier | Enabled | Target Scope / Notes |
| --- | --- | --- |
| **Unit (TDD Red→Green)** | Yes | Core business logic, parsers, validators, state transitions |
| **UI Smoke / Visual** | Yes | Key screens & states (no brittle CSS TDD) |
| **Integration** | No | Enable if touching DB, auth, external APIs, or cross-service boundaries |
| **Load / Perf** | No | Enable if touching hot paths, batch pipelines, or SLA-critical endpoints |
| **Docker Preview** | Yes | Build via `.speccraft/config.yaml -> preview.buildCommand` & provide test URL at Gate 2 |

## ADR Trigger
- New ADR required? `No` (if `Yes`, link `docs/architecture/adr/XXXX-...md`)
