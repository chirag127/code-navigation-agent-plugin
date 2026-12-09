# CodeGraph workflows

## 1. Fast repository orientation (repo map)

Before reading dozens of files in an unfamiliar repository, build a compact map
(similar in spirit to Aider's repomap):

```bash
codegraph status || codegraph init --yes --local-only
codegraph files --format tree --max-depth 3 --no-tests
codegraph context "authentication middleware and session store" --no-code -n 20
```

Read only the files surfaced by `context` or `explore`, then drill into
individual symbols with `codegraph node <symbol>`.

## 2. Pre-edit blast-radius check

Before renaming a function, changing a return shape, or deleting an export:

```bash
codegraph callers parseConfig -f config.ts
codegraph impact parseConfig -f config.ts -d 3
codegraph implementations ConfigStore
```

Use `-f <file-suffix>` whenever the symbol name appears in more than one module
so callers are scoped to the exact definition you plan to change.

## 3. Targeted test selection after edits

After editing source files, ask CodeGraph which tests reach those files:

```bash
codegraph sync -q
git diff --name-only | codegraph affected --stdin -q
```

Use `--cross-tier` in full-stack repos when a backend route or event payload
changed and client tests depend on it. Always run the full test suite before
reporting the final task complete; `affected` speeds up the inner loop.

## 4. Architecture health checks

Check for import cycles in a package or across the repo:

```bash
codegraph cycles --json
```

`codegraph cycles` exits with code 1 when any cycle exists, which makes it easy
to use as a regression check during refactors.

## 5. Limitations to remember

- Dynamic `eval`, reflection, dependency-injection containers and string-based
  routing may not appear in static call edges.
- Always run `codegraph sync` after edits before trusting `affected` or
  `callers`.
- Never rely on CodeGraph alone to prove a symbol is unused; confirm with
  `LSP` references and `Grep`.
