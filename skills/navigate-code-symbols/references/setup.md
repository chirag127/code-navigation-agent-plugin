# Setting up Serena

Serena is optional and is not bundled as a default MCP server in `ak-code-navigation`
so sessions without it do not pay startup cost or connection failures.

## 1. Install Serena

Install with `uv` (Python 3.13):

```bash
uv tool install -p 3.13 serena-agent
serena init
```

Confirm the CLI works:

```bash
serena --version
serena tools list
```

## 2. Wire Serena into Claude Code

Run Serena's built-in setup helper or register the stdio server manually:

```bash
# Built-in helper
serena setup claude-code

# Or add explicitly at user or project scope
claude mcp add serena -- \
  serena start-mcp-server \
  --context claude-code \
  --project-from-cwd \
  --open-web-dashboard false
```

Key flags for headless/CLI sessions:

- `--context claude-code`: disables duplicate file/shell tools.
- `--project-from-cwd`: auto-activates the nearest folder containing
  `.serena/project.yml` or `.git`.
- `--open-web-dashboard false`: stops Serena from opening a browser tab on
  every session start.
- `--enable-web-dashboard false`: disables the dashboard server completely if
  not needed.
- `--log-level WARNING`: keeps stderr logs quiet unless debugging.

## 3. Troubleshooting

- **Missing Python executable after a Python upgrade (Windows):** `uv tool`
  shims point to the exact Python binary used at install time. Reinstall the
  tool against the current Python (`uv tool install --reinstall -p 3.13 serena-agent`).
- **Missing language server binary:** run `serena download-ls-dependencies` or
  install the language's LSP binary on `PATH`.
- **Slow first query:** language servers index on first activation. Give large
  projects extra time or raise `--tool-timeout`.
- **Untracked `.serena/` folder:** add `.serena/` to your local `.gitignore` or
  global git excludes so caches and memories do not leak into public commits.
