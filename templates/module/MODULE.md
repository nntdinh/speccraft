# {{MODULE}}

- **Does:** <1 line: what module does>
- **Owns:** <tables / state / domain data>
- **Entry:** <routes / APIs / events>
- **Depends:** <modules / services, or "none">

## User stories
| Who | Want | Done when |
| --- | --- | --- |
| <role> | <action> | <check> |

## Flow
```mermaid
flowchart TD
    In --> Validate
    Validate -->|ok| Action --> Out
    Validate -->|bad| Err
```

## Rules & Edge cases
- **Rule:** <decision / permission>
- **Edge:** <null / dup / timeout / fail> -> <behavior / err>

## Contracts
| Name | In | Out | Err |
| --- | --- | --- | --- |
| `<API/event>` | `<fields>` | `<fields>` | `<code/msg>` |

## Data
- `<entity>`: `<key fields>` (`<constraints>`)
- **Relations:** `<A 1-n B>`

## Screens
| Route / Screen | Layout & Components | States (load / empty / err / ok) |
| --- | --- | --- |
| `/path` | <regions + components> | <4 states short> |

## Check
| Input | Expect | Where |
| --- | --- | --- |
| `<real input>` | `<result>` | `<test file / cmd>` |