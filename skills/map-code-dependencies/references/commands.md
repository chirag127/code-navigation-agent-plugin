# CodeGraph CLI reference

Install: `npm install -g @colbymchenry/codegraph`.

## Index lifecycle

```bash
# Build initial index, non-interactive, keep .codegraph/ out of git
codegraph init --yes --local-only [path]

# Incremental update after edits
codegraph sync [-q] [path]

# Full rebuild
codegraph index [path]

# Check status; --strict exits 1 if stale or incomplete
codegraph status [--json] [--strict] [path]

# Clear a stale lock left by an interrupted index run
codegraph unlock [path]

# Remove .codegraph/ completely
codegraph uninit [path]
```

## Query and graph commands

| Command | Useful flags | Output |
| --- | --- | --- |
| `codegraph query <search>` | `-p <path>`, `-l <limit>`, `-k <kind>`, `-j` | Matching symbols by name and kind. |
| `codegraph explore <query...>` | `-p <path>`, `--max-files <n>` | Relevant symbol source plus call paths. |
| `codegraph context <task...>` | `-p <path>`, `-f markdown\|json`, `-n <max-nodes>`, `--no-code` | Task-scoped symbol map and optional code blocks. |
| `codegraph node [name]` | `-p <path>`, `-f <file>`, `--offset <n>`, `--limit <n>`, `--symbols-only` | One symbol's source + callers/callees, or one file's symbol table + dependents. |
| `codegraph callers <symbol>` | `-p <path>`, `-f <file-suffix>`, `-l <limit>`, `-j` | Functions and methods calling `<symbol>`. |
| `codegraph callees <symbol>` | `-p <path>`, `-f <file-suffix>`, `-l <limit>`, `-j` | Symbols called by `<symbol>`. |
| `codegraph impact <symbol>` | `-p <path>`, `-f <file-suffix>`, `-d <depth>` (default 2), `-j` | Upstream nodes affected if `<symbol>` changes. |
| `codegraph implementations <symbol>` | `-p <path>`, `-j` | Types implementing a trait, interface or class. |
| `codegraph affected [files...]` | `--stdin`, `-d <depth>` (default 5), `-f <glob>`, `--cross-tier`, `-q`, `-j` | Test files affected by changed source files. |
| `codegraph cycles [path]` | `-j` | Circular imports; exits 1 when cycles exist. |
| `codegraph files` | `--filter <dir>`, `--pattern <glob>`, `--tests`, `--no-tests`, `--format tree\|flat\|grouped\|package`, `--max-depth <n>`, `--no-metadata`, `-j` | Indexed file map with language and symbol counts. |

## Excluding secrets and vendor trees (`codegraph.json`)

Place `codegraph.json` at the repo root before running `codegraph init`:

```json
{
  "exclude": [
    "**/.env",
    "**/.env.*",
    "**/*.pem",
    "**/*.key",
    "node_modules/",
    "dist/",
    ".cache/",
    ".codegraph/",
    ".serena/"
  ]
}
```

## Optional MCP mode

CodeGraph can also run as an MCP server (`codegraph serve --mcp --no-telemetry`).
Using the CLI directly avoids loading extra tool schemas into context unless
you want persistent MCP sessions.
