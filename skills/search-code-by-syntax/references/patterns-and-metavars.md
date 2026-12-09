# ast-grep patterns, metavariables and flags

## Metavariables

| Syntax | Matches | Notes |
| --- | --- | --- |
| `$NAME` | One named AST node | Uppercase letters, digits, `_`. Repeated `$NAME` must match identical text. |
| `$$$ARGS` | Zero or more nodes | Use for argument lists, statements, parameters or imports. |
| `$_` | One wildcard node | Non-capturing; each `$_` matches independently. |
| `$$$` | Zero or more wildcard nodes | Non-capturing variadic match. |

Metavariables must occupy a whole syntax node. `$OBJ.foo()` works; `get$NAME()`
does not (use a YAML `regex` constraint on `$NAME` instead).

## Common `ast-grep run` flags

| Flag | Purpose |
| --- | --- |
| `-p, --pattern <PATTERN>` | AST pattern to match. |
| `-r, --rewrite <FIX>` | Replacement template using captured metavariables. |
| `-l, --lang <LANG>` | Language name (`ts`, `tsx`, `js`, `py`, `go`, `rs`, `java`, `kt`, `swift`, `c`, `cpp`). |
| `-k, --kind <KIND>` | Match by tree-sitter node kind or ESQuery selector. |
| `--selector <KIND>` | Extract a sub-node kind from the parsed pattern. |
| `--strictness <MODE>` | `cst`, `smart` (default), `ast`, `relaxed`, `signature`, `template`. |
| `--json[=pretty\|stream\|compact]` | Machine-readable output. Note the `=` when passing a style. |
| `--files-with-matches` | Print matching file paths only. |
| `-U, --update-all` | Apply rewrites to disk without prompting. |
| `--debug-query[=pattern\|ast\|cst\|sexp]` | Inspect how ast-grep parses your pattern (requires `-l`). |
| `--globs <GLOBS>` | Include or exclude files (for example `'!**/dist/**'`). |

## Strictness modes

- `smart` (default): matches named nodes and ignores trivia like whitespace.
- `ast`: matches only named AST nodes.
- `relaxed`: ignores comments inside matched code.
- `signature`: matches AST shape without comparing identifier text.
- `cst`: matches exact concrete syntax, including punctuation.

## Shell quoting on Windows

- Git Bash / POSIX sh: wrap patterns in single quotes so `$A` is not expanded as
  a shell variable (`ast-grep run -p 'foo($A)' -l ts src`).
- PowerShell: wrap patterns in single quotes (`'foo($A)'`), never double quotes.
- Avoid passing inline patterns with newlines on the command line; use a YAML
  rule file or `--inline-rules` instead.

## Troubleshooting zero matches

1. Run `ast-grep run --debug-query=ast -p '<pattern>' -l <lang>` to verify the
   pattern parses as the expected node kind, not an `ERROR` node.
2. Wrap fragments that need context (such as an object property `{ key: $V }`)
   and pass `--selector pair` so ast-grep matches only the inner node.
3. Check `--strictness relaxed` if inline comments sit inside the target code.
