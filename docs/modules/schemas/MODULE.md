# Schemas

## User story
As a UI developer I need reusable examples and consistent tokens.

## Acceptance criteria
Reject malformed bundled tokens. The standalone catalog displays 24 tagged samples with keyboard navigation and responsive layouts.

## Workflow
```mermaid
flowchart LR
    Tokens --> Validation --> Install --> Onboard --> Catalog
```

## Contracts and behavior
DesignTokensSchema validates colors and typography with optional spacing and radii. The [catalog](../../../templates/onboard/.speccraft/design/components.html) includes loading, empty, failure and success states. The Docker demo serves GET and HEAD for / and /index.html on loopback port 3000. Other paths return 404.

## Verification
Run the [project checks](../../../README.md#development).
