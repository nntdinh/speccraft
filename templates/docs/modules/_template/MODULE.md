# Module: `<module-name>`

> Keep this module doc concise (<= 150 lines). Co-locate this module's **User Stories**, **API/Event Contracts**, and **UI Screens** here.

## 1. Overview & Boundaries
- **Bounded Context:** {{TODO: What domain responsibility this module owns}}
- **Owned Source Globs:** `src/modules/<module-name>/**`
- **Allowed Dependencies:** `shared/*`, (list public module facades only)
- **Owned Data / Tables:** {{TODO: Tables or collections owned exclusively by this module}}

## 2. User Stories & Acceptance Criteria
- **US-01:** As a `{{TODO: role}}`, I want `{{TODO: action}}` so that `{{TODO: outcome}}`.
  - [ ] AC-1: {{TODO: Observable behavior}}

## 3. API & Event Contracts

### HTTP / RPC Endpoints
| Method | Path | Request | Response | Auth |
| --- | --- | --- | --- | --- |
| `GET` | `/api/<module-name>/...` | — | `{ ... }` | Auth |

### Internal Facade & Domain Events
| Type (`Facade` / `Event`) | Name | Payload / Signature | Consumers |
| --- | --- | --- | --- |
| `Event` | `<module>.created` | `{ id, ... }` | — |

## 4. UI Screens & Flows
- **Screens:** Link to `docs/design/screens/<screen>.md` (or summarize route + states here)
- **Flows:** Link to `docs/design/flows/CORE_FLOWS.md`
