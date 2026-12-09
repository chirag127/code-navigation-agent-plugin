---
name: map-code-dependencies
description: Codebase symbol index and call graph via the codegraph CLI. Use to find callers, callees, change impact, affected tests, circular imports and file structure in indexed repos.
---

# CodeGraph

Use the `codegraph` CLI (`@colbymchenry/codegraph`) to map an unfamiliar repo,
trace callers and callees, estimate blast radius before editing, and pick the
tests affected by changed files.

Use it alongside `Grep` and `LSP`: CodeGraph shines at multi-hop graph queries
(`impact`, `affected`, `cycles`, `explore`), while `LSP` gives live compiler
types for unsaved edits.

## Quick start

1. Check whether an index exists and is fresh:

   ```bash
   codegraph status
   ```

2. If no index exists in the repository, initialize it non-interactively
   without dirtying Git:

   ```bash
   codegraph init --yes --local-only
   ```

3. If the index is behind recent edits, sync it:

   ```bash
   codegraph sync
   ```

## Core commands

| Goal | Command |
| --- | --- |
| Map directory layout and symbol counts | `codegraph files --format tree --max-depth 3` |
| Explore an area (source + call paths) | `codegraph explore "<topic or symbol>" --max-files 6` |
| Inspect one symbol or file with callers/callees | `codegraph node <symbol>` or `codegraph node -f <file> --symbols-only` |
| Find every caller of a symbol | `codegraph callers <symbol> -f <file-suffix>` |
| Trace change impact up to N hops | `codegraph impact <symbol> -d 3` |
| Find tests affected by changed files | See the pipe command below the table |
| Detect circular imports (exits 1 if any) | `codegraph cycles` |
| Build task context block | `codegraph context "<task>" --no-code` |

Find tests affected by changed files:

```bash
git diff --name-only | codegraph affected --stdin -q
```

## Safety and hygiene

- Add a `codegraph.json` exclude list before indexing repos that contain
  `.env*`, keys, caches or nested submodules.
- Pass `--local-only` on `codegraph init` so `.codegraph/` stays untracked.
- Disable anonymous telemetry if policy requires it: `codegraph telemetry off`.
- If an earlier crash left a stale lock, clear it with `codegraph unlock`.
- Verify critical call sites directly in source files; static call graphs can
  miss dynamic dispatch and reflection.

## References

- Full command and flag reference: `${CLAUDE_PLUGIN_ROOT}/skills/map-code-dependencies/references/commands.md`
- Repo-map, blast-radius and affected-test workflows: `${CLAUDE_PLUGIN_ROOT}/skills/map-code-dependencies/references/workflows.md`
