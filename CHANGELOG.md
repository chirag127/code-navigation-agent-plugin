# Changelog

All notable changes to `code-navigation-agent-plugin` (`ak-code-navigation`)
are recorded in this file.

## Unreleased

- Keep local `.env`, `.env.*` and `.privacy-patterns` files out of comment
  monitor reads and notifications.

## 0.2.1 - 2026-12-09

- Removed `.lsp.json`. The official `typescript-lsp`, `pyright-lsp`,
  `gopls-lsp` and `rust-analyzer-lsp` plugins already provide those servers.
- README now says to install the official LSP plugins, not disable them.
- Dropped `.lsp.json` from the lint scope, tests, AGENTS.md and okf notes.

## 0.2.0 - 2026-12-09

- Renamed from `ak-code-intel` (repo `code-intel-agent-plugin`) to
  `ak-code-navigation` (repo `code-navigation-agent-plugin`).
- Renamed skills so each name starts with a verb and says its goal:
  - `ast-grep` is now `search-code-by-syntax`.
  - `codegraph` is now `map-code-dependencies`.
  - `serena` is now `navigate-code-symbols`.
- Renamed the watcher variables to `AK_CODE_NAVIGATION_WATCH` and
  `AK_CODE_NAVIGATION_WATCH_IGNORE`.
- Removed `alwaysLoad` from `.mcp.json`. The `mcp-debugger` tools load as
  names only.
- Skill descriptions are one short line under 200 characters.
- README now names the official plugins to disable: `typescript-lsp`,
  `pyright-lsp`, `gopls-lsp` and `rust-analyzer-lsp`.
- The affected-tests pipe in `map-code-dependencies` moved to a code block.
  A table cell needed an escaped pipe that breaks in a shell.
- Add a plugin icon at `assets/icon.png`.

## 0.1.0 - 2026-12-09

- Add syntax search, dependency map and symbol navigation skills with
  reference guides.
- Add `.lsp.json` for `typescript-language-server`, `pyright-langserver`,
  `gopls` and `rust-analyzer`.
- Add `.mcp.json` entry and cross-platform Node launcher for
  `@debugmcp/mcp-debugger`.
- Add `monitors/monitors.json` and `scripts/ai-comment-watch.ts` for `AI!` and
  `AI?` comment notifications.
- Add structure tests, behavior tests and eval cases.
