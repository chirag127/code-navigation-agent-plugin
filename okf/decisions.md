---
type: Architecture
title: ak-code-navigation knowledge index
description: Architecture, constraints and component map for the ak-code-navigation Claude Code plugin.
tags: [plugin, code-navigation, mcp, ast-grep, codegraph, serena, monitor]
license: MIT
generated: { by: "omp/gemini-4-carbon", at: "2026-12-22T20:00:00Z" }
---

# ak-code-navigation knowledge index

`ak-code-navigation` bundles code navigation tools for Claude Code. It does
not rebuild their engines.

- **Skills (`skills/`)**: thin skeletons with on-demand `references/`.
  - `search-code-by-syntax` wraps `ast-grep`.
  - `map-code-dependencies` wraps `codegraph`.
  - `navigate-code-symbols` wraps Serena.
- **Language servers**: none. The official `typescript-lsp`, `pyright-lsp`,
  `gopls-lsp` and `rust-analyzer-lsp` plugins provide them. The plugin
  dropped its own `.lsp.json` in 0.2.1 to avoid duplicate servers.
- **Step debugger (`.mcp.json`)**: `@debugmcp/mcp-debugger`, launched by
  `scripts/mcp-debugger-launch.ts`. It sets no `alwaysLoad`, so its tools load
  as names only until needed.
- **Comment watcher (`monitors/monitors.json`)**: `scripts/ai-comment-watch.ts`
  prints one notification line per new `AI!` or `AI?` comment in changed
  files.

## Platform constraints

- Monitor commands cannot reference `${user_config.*}`. They do not run in
  `-p` headless mode. They run at user scope.
- Node 23.6+ runs `.ts` scripts directly. This avoids a build step and Windows
  `.cmd` shim quoting issues.
- Multi-agent outputs under `dist/` (`opencode`, `agy`, `codex`, `kilo`,
  `copilot`, `skills`) are generated later by `ak-gen`. Never hand-edit them.
