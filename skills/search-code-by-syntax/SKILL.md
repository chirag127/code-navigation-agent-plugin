---
name: search-code-by-syntax
description: Structural code search, outline and safe AST rewrites with ast-grep (sg). Use when regex is brittle across formatting, multiline calls or nested syntax, or to run YAML lint rules.
---

# ast-grep

Use `ast-grep` (also aliased as `sg`) when text search breaks on formatting,
multiline calls, comments or nested blocks. It parses code with tree-sitter and
matches syntax trees instead of raw characters.

Prefer built-in `Grep` for plain string or regex lookups. Reach for `ast-grep`
when structure matters or when rewriting many call sites safely.

## Quick start

1. Check the CLI is installed: `ast-grep --version`.
2. Preview matches first. Never run `--update-all` before inspecting a dry run.
3. Pass `-l <lang>` when searching mixed trees or reading from stdin.

Common commands:

```bash
# Structural search
ast-grep run -p 'console.log($$$ARGS)' -l ts src/

# Preview a rewrite (prints diff, does not edit files)
ast-grep run -p 'oldFn($A, $B)' -r 'newFn($B, $A)' -l ts src/

# Apply a verified rewrite in place
ast-grep run -p 'oldFn($A, $B)' -r 'newFn($B, $A)' -l ts -U src/

# Outline symbols, imports and exports in one file or folder
ast-grep outline -l ts src/
```

## Choosing run vs scan

- Use `ast-grep run` for one-off searches and rewrites with `-p` and `-r`.
- Use `ast-grep scan` for multi-condition rules (`inside`, `has`, `not`,
  `constraints`) via `--inline-rules` or a YAML rule file `-r rule.yml`.
- Use `ast-grep outline --json=compact` to list top-level declarations without
  reading full files.
- Use `ast-grep run --debug-query=ast -p '<pattern>' -l <lang>` when a pattern
  fails to match; compare its tree-sitter node kinds with the target code.

## Safety rules

- Always inspect dry-run output before passing `-U` (`--update-all`).
- Quote patterns with single quotes in POSIX shells so `$VAR` does not expand.
  In PowerShell, also use single quotes (`'$A'`) for the same reason.
- Limit paths to the narrowest source directory (for example `src/`), not the
  repository root or `node_modules`.
- Run the project's typecheck and test suite after any rewrite.

## References

- Metavariables, strictness and flags: `${CLAUDE_PLUGIN_ROOT}/skills/search-code-by-syntax/references/patterns-and-metavars.md`
- YAML rules, relational checks and rule tests: `${CLAUDE_PLUGIN_ROOT}/skills/search-code-by-syntax/references/yaml-rules.md`
