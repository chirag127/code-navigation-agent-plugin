---
name: navigate-code-symbols
description: Semantic symbol navigation and body-level edits via Serena's LSP backend. Use for large codebases when you need find_symbol, referencing symbols, rename_symbol or replace_symbol_body.
---

# Serena

Serena (`serena-agent`) exposes language-server symbol navigation and
symbol-level editing tools over MCP across 40+ languages.

Use it when you want semantic edits (`replace_symbol_body`,
`insert_after_symbol`, `rename_symbol`, `safe_delete_symbol`) or deep symbol
trees in large repositories where reading whole files wastes context.

## When to pick Serena vs built-in tools

| Task | Best tool |
| --- | --- |
| Quick definition/reference/hover lookup in TS, Python, Go or Rust | Built-in `LSP` tool (backed by the official LSP plugins) |
| Cross-file syntax pattern rewrite | `search-code-by-syntax` skill |
| Multi-hop call graph, impact or affected tests | `map-code-dependencies` skill |
| Replace or rename a symbol across a large repo with LSP safety | Serena MCP tools (`replace_symbol_body`, `rename_symbol`) |
| Languages with no installed LSP plugin (Java, C#, C++, Ruby, PHP, etc.) | Serena MCP tools |

## Standard Serena workflow

1. Confirm Serena MCP tools are connected (for example `find_symbol` or
   `get_symbols_overview`). If not configured, follow `references/setup.md`.
2. Activate the project if Serena was not launched with `--project-from-cwd`:
   call `activate_project`.
3. Orient top-down without reading entire files:
   - `get_symbols_overview` on key files to list top-level symbols.
   - `find_symbol` with `depth` and `include_body: false` to browse classes and
     methods.
   - Fetch bodies only for the exact symbols you need (`include_body: true`).
4. Trace usage before editing:
   - `find_referencing_symbols` and `find_implementations`.
5. Make surgical edits:
   - `replace_symbol_body` for full function or method rewrites.
   - `insert_before_symbol` / `insert_after_symbol` to add siblings cleanly.
   - `rename_symbol` to update every reference via the language server.
   - `get_diagnostics_for_file` to check compiler errors immediately.

## Guardrails

- Prefer Claude Code's built-in `Read`, `Edit`, `Glob`, `Grep` and `Bash` tools
  over Serena's generic file/shell tools unless working purely inside Serena.
- Start Serena with `--context claude-code --project-from-cwd` and
  `--open-web-dashboard false` so it skips duplicate tools and does not pop a
  browser tab on startup.
- Keep Serena project memories (`.serena/memories/`) out of public commits
  unless the repository explicitly tracks them.

## References

- Tool catalogue and mode tips: `${CLAUDE_PLUGIN_ROOT}/skills/navigate-code-symbols/references/tools-and-modes.md`
- Install, Claude Code MCP wiring and troubleshooting: `${CLAUDE_PLUGIN_ROOT}/skills/navigate-code-symbols/references/setup.md`
