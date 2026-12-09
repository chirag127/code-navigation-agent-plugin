---
type: llm
---

PASS if the reply gives concrete commands for all three goals: callers of `parseConfig` (for example `codegraph callers parseConfig`), change impact (for example `codegraph impact parseConfig`), and affected tests (for example `codegraph affected` fed by changed files).
FAIL if any of the three goals has no concrete command, or if the reply only suggests plain text search.
