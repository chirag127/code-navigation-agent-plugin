---
okf_version: "0.3"
type: Reference
title: ak-code-navigation knowledge index
description: Architecture, constraints and component map for the ak-code-navigation Claude Code plugin.
tags: [plugin, code-navigation, lsp, mcp, ast-grep, codegraph, serena, monitor]
license: MIT
---

# ak-code-navigation knowledge index

`ak-code-navigation` bundles code navigation tools for Claude Code. It does
not rebuild their engines.

- **Skills (`skills/`)**: thin skeletons with on-demand `references/`.
  - `search-code-by-syntax` wraps `ast-grep`.
  - `map-code-dependencies` wraps `codegraph`.
  - `navigate-code-symbols` wraps Serena.
- **Language servers (`.lsp.json`)**: `typescript-language-server`,
  `pyright-langserver`, `gopls` and `rust-analyzer`. Users install the
  binaries on `PATH`. The plugin only declares the wiring.
- **Step debugger (`.mcp.json`)**: `@debugmcp/mcp-debugger`, launched by
  `scripts/mcp-debugger-launch.ts`. It sets no `alwaysLoad`, so its tools load
  as names only until needed.
- **Comment watcher (`monitors/monitors.json`)**: `scripts/ai-comment-watch.ts`
  prints one notification line per new `AI!` or `AI?` comment in changed
  files.

## Platform constraints

- Monitor commands cannot reference `${user_config.*}`. They do not run in
  `-p` headless mode. They run at user scope.
- Plugin `.lsp.json` entries are strict objects. Unknown keys make Claude Code
  skip the file.
- Node 23.6+ runs `.ts` scripts directly. This avoids a build step and Windows
  `.cmd` shim quoting issues.
- Multi-agent outputs under `dist/` (`opencode`, `agy`, `codex`, `kilo`,
  `copilot`, `skills`) are generated later by `ak-gen`. Never hand-edit them.
