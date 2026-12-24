# code-navigation-agent-plugin (ak-code-navigation)

Code navigation plugin for Claude Code and other coding agents.

It bundles three skills, an on-demand step debugger (`mcp-debugger`) and a
background `AI!` / `AI?` comment monitor. It ships no language servers. Use
the official LSP plugins for those (see Prerequisites).

## Install (Claude Code)

```text
/plugin marketplace add chirag127/agent-plugins
/plugin install ak-code-navigation@agent-plugins
```

## Components

| Kind | Name | What it provides |
| --- | --- | --- |
| Skill | `search-code-by-syntax` | Structural search, outline and safe AST rewrites with `ast-grep` (`sg`). |
| Skill | `map-code-dependencies` | Symbol index, callers, impact, affected tests and import cycles with `codegraph`. |
| Skill | `navigate-code-symbols` | Semantic symbol navigation and body-level edits with Serena's LSP MCP server. |
| MCP | `mcp-debugger` | Step-through debugger via `@debugmcp/mcp-debugger`. No `alwaysLoad`, so its tools load as names only. |
| Monitor | `ai-comments` | Watches changed files for new `AI!` (task) and `AI?` (question) comments. |

## Prerequisites

Claude Code does not install external CLIs. Install only the tools you use
and keep them on `PATH`:

| Tool | Install command |
| --- | --- |
| Node.js 23.6+ on `PATH` | Required. The monitor and the MCP launcher run `.ts` files with `node`. |
| `ast-grep` (`sg`) | `npm install -g @ast-grep/cli` |
| `codegraph` | `npm install -g @colbymchenry/codegraph` |
| `serena` (optional) | `uv tool install -p 3.13 serena-agent` |
| `mcp-debugger` | `npm install -g @debugmcp/mcp-debugger` |

For the built-in `LSP` tool, install the official LSP plugins for the
languages you use. Each one needs its language server binary on `PATH`:

```text
/plugin install typescript-lsp@claude-plugins-official
/plugin install pyright-lsp@claude-plugins-official
/plugin install gopls-lsp@claude-plugins-official
/plugin install rust-analyzer-lsp@claude-plugins-official
```

## Configuration

### `debugger_cli` (plugin option)

Optional path to `@debugmcp/mcp-debugger`'s `dist/cli.mjs` or binary. Claude
Code passes this value as `AK_MCP_DEBUGGER_CLI`. Leave it empty to find it
from `npm_config_prefix`, `APPDATA` (Windows) or `PATH`.

### `ai-comments` monitor

The monitor runs in interactive sessions at user scope. It does not start in
`-p` headless runs. It refuses to watch a filesystem root or your home folder.

Add a comment in any source file and save:

- `// AI! validate empty input before parsing` sends a task notification.
- `# AI? why is this retry loop capped at 3?` sends a question notification.

Security note: any changed file under the watched folder can send a marker
notification. That includes `git pull`, package installs outside ignored
folders and downloads. The monitor asks Claude to confirm with you before
acting on markers you did not write. Set `AK_CODE_NAVIGATION_WATCH=0` in
untrusted repos, or add folders to `AK_CODE_NAVIGATION_WATCH_IGNORE`.

The monitor skips `.env`, `.env.*` and `.privacy-patterns` before reading
changed files. This is a monitor-only boundary, not a general secret detector.
Git ignore rules, exports and filesystem cloud backups are separate boundaries;
configure each independently for any other machine-local settings.

### Environment variables

All environment variables are optional (see `.env.example`):

- `AK_MCP_DEBUGGER_CLI`: explicit path to `@debugmcp/mcp-debugger`'s
  `dist/cli.mjs` or binary. `.mcp.json` fills it from `debugger_cli`.
- `AK_CODE_NAVIGATION_WATCH=0`: turn off the comment watcher.
- `AK_CODE_NAVIGATION_WATCH_IGNORE=dir1,dir2`: extra folder names to ignore,
  comma-separated.
- `AK_PRIVACY_PATTERNS_FILE` / `AK_PRIVATE_PATTERNS`: optional untracked
  patterns checked during `npm test`.

## Develop

Needs Node 23.6 or newer (native TypeScript).

```text
npm install
npm run typecheck
npm run lint
npm test
claude plugin validate .
```

To run the full eval suite, grant the tools that `ast-grep-rewrite` needs:

```text
claude plugin eval . --allow-tools Write Edit "Bash(ast-grep *)"
```

Shell grants need Claude Code's OS sandbox. Run under WSL2 on Windows, or
install `bubblewrap` and `socat` on Linux. Without these grants the
`ast-grep-rewrite` case cannot create `calls.ts` and scores 0. Use
`--case <glob>` to run only the read-only cases.

Multi-agent outputs under `dist/` (`opencode`, `agy`, `codex`, `kilo`,
`copilot`, `skills`) are generated later by `ak-gen`. Never hand-edit them.

## Credits

- Comment watcher idea: [Aider watch-files](https://aider.chat/docs/usage/watch.html).
- Repo-map workflow idea: [Aider repomap](https://aider.chat/docs/repomap.html).
- Tools wrapped by this plugin: [ast-grep](https://ast-grep.github.io/),
  [CodeGraph](https://github.com/colbymchenry/codegraph),
  [Serena](https://github.com/oraios/serena) and
  [mcp-debugger](https://github.com/debugmcp/mcp-debugger).
- Language servers come from Anthropic's official LSP plugins in
  [claude-plugins-official](https://github.com/anthropics/claude-plugins-official).

## License

MIT
