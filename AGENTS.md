# code-navigation-agent-plugin (`ak-code-navigation`)

Public MIT Claude Code plugin. It provides three skills:
`search-code-by-syntax`, `map-code-dependencies` and `navigate-code-symbols`.
It also ships `.lsp.json` for TypeScript, Python, Go and Rust, the
`mcp-debugger` server (`.mcp.json`) and the `ai-comments` monitor.

## Rules

- Keep this repository free of private paths, hostnames, internal model IDs,
  credentials and employer details.
- Skill names start with a verb and say their goal.
- Skill descriptions are one short line under 200 characters.
- Never set `alwaysLoad` in `.mcp.json`. Tools load as names only.
- Never use `${user_config.*}` in `monitors/monitors.json`. Claude Code
  rejects it in monitor commands.
- Write state to `${CLAUDE_PLUGIN_DATA}`, never `${CLAUDE_PLUGIN_ROOT}`.
- Every hook entry, if any are added, is `"async": true`.
- Use strict TypeScript (`strict: true`, `erasableSyntaxOnly: true`) that
  Node 23.6+ runs directly.

## Commands

Run from the repository root:

```bash
npm install
npm run typecheck
npm run lint
npm test
claude plugin validate .
```

Run evals. The `ast-grep-rewrite` case needs write and shell grants. Shell
grants need Claude Code's OS sandbox: use WSL2 on Windows, or install
`bubblewrap` and `socat` on Linux.

```bash
claude plugin eval . --allow-tools Write Edit "Bash(ast-grep *)"
```

Example healthy output:

```text
> tsc --noEmit
> biome check scripts tests .claude-plugin monitors .lsp.json .mcp.json package.json tsconfig.json biome.json
Checked 12 files in 19ms. No fixes applied.
> node --test --test-timeout=60000 tests/*.test.ts
ℹ tests 34
ℹ pass 34
ℹ fail 0
✔ Validation passed
```

## Layout

- `.claude-plugin/plugin.json`: plugin manifest and `debugger_cli` option.
- `assets/icon.png`: 512 px square plugin icon, set as `icon` in plugin.json.
- `.lsp.json`: language servers for TS/JS, Python, Go and Rust.
- `.mcp.json`: `mcp-debugger` stdio launcher, no `alwaysLoad`.
- `.env.example`: optional environment variables for local development and tests.
- `monitors/monitors.json`: `AI!` / `AI?` comment monitor.
- `scripts/`: TypeScript entrypoints for the monitor and debugger launcher.
- `skills/`: `search-code-by-syntax`, `map-code-dependencies` and
  `navigate-code-symbols`, each with `references/`.
- `evals/`: `claude plugin eval` cases and graders.
- `tests/`: structure and behavior tests (`node:test`).
- `okf/index.md`: OKF v0.3 repository knowledge index.
- `dist/`: multi-agent targets (`opencode`, `agy`, `codex`, `kilo`, `copilot`,
  `skills`) generated later by `ak-gen`. Never hand-edit them.
