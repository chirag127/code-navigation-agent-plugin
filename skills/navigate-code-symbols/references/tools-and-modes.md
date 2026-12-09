# Serena tools and modes

## Symbol navigation tools

| Tool | Use when |
| --- | --- |
| `get_symbols_overview` | You want the top-level symbols in one file without reading the whole file. |
| `find_symbol` | You know a symbol name or path pattern and want its location, children or body. |
| `find_declaration` | You need the declaration or definition of a symbol. |
| `find_referencing_symbols` | You need every symbol that calls or references a target symbol. |
| `find_implementations` | You need concrete types implementing an interface, trait or base class. |
| `get_diagnostics_for_file` | You want LSP diagnostics grouped by symbol after an edit. |

## Symbol editing tools

| Tool | Use when |
| --- | --- |
| `replace_symbol_body` | Replacing an entire function, method or class body cleanly. |
| `insert_before_symbol` | Adding imports, decorators, helpers or sibling declarations above a symbol. |
| `insert_after_symbol` | Adding a new method or helper right after an existing symbol. |
| `rename_symbol` | Renaming a symbol across all referencing files via the language server. |
| `safe_delete_symbol` | Removing a symbol after checking it has no remaining references. |

Prefer `replace_symbol_body` over raw line-offset edits when refactoring large
functions; it avoids stale line numbers and partial-block mismatches.

## Project and memory tools

- `activate_project`: switch the active repository when running one Serena
  server across multiple projects.
- `onboarding`: inspect project structure and build/test commands on first use.
- `list_memories`, `read_memory`, `write_memory`, `edit_memory`,
  `rename_memory`, `delete_memory`: manage Serena's `.serena/memories/` notes.
- `get_current_config`: inspect active project, language backend, modes and
  enabled tools.

## Contexts and modes

Serena ships built-in contexts (`serena context list`), including `claude-code`,
`codex`, `copilot-cli`, `ide` and `desktop-app`.

- Use `--context claude-code` with Claude Code. It hides redundant file and
  shell tools so Claude keeps using its native tools and avoids schema bloat.
- Use `--mode` / `--add-mode` to layer behavior modes (for example planning or
  editing).
- Use `--language-backend LSP` (default) for standalone CLI sessions, or
  `JetBrains` only if running Serena's JetBrains IDE plugin.
