# Core User Flows

```mermaid
flowchart LR
    A[Compare project UI and guideline] --> B[Update tagged source]
    B --> C[Sync used names and tags]
    C --> D[Build page and byte index]
    D --> E{Check outputs}
    E -->|Mismatch| B
    E -->|Ready| F[Inspect the reference page]
    G[Read tag in guideline] --> H[Get one component]
    H -->|Valid| I[Reuse HTML and scoped CSS]
    H -->|Stale index| D
```

See [the screen behavior](../DESIGN.md) and [CLI commands](../../modules/cli/MODULE.md).
