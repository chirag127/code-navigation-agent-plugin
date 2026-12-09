# ast-grep YAML rules and `scan`

Use `ast-grep scan` when a search or rewrite needs relational checks, regex
constraints, exclusions or repeatable CI linting.

## Project config (`sgconfig.yml`)

```yaml
ruleDirs:
  - rules
testConfigs:
  - testDir: rule-tests
```

Paths in `ruleDirs` resolve relative to `sgconfig.yml`.

## Rule file anatomy

```yaml
id: no-console-log
language: TypeScript
severity: warning
message: Replace console.log with the structured logger.
rule:
  pattern: console.log($$$ARGS)
  not:
    inside:
      kind: function_declaration
      stopBy: end
      has:
        pattern: debug
fix: logger.info($$$ARGS)
ignores:
  - "**/*.test.ts"
```

Key fields:

- `id`: unique kebab-case identifier.
- `language`: target language (for example `TypeScript`, `Python`, `Go`, `Rust`).
- `severity`: `error`, `warning`, `info`, `hint` or `off`.
- `rule`: atomic (`pattern`, `kind`, `regex`), relational (`inside`, `has`,
  `precedes`, `follows`), or composite (`all`, `any`, `not`).
- `fix`: replacement string using captured metavariables (not reparsed by
  tree-sitter).
- `files` / `ignores`: project-relative globs. `ignores` runs before `files`.

## Relational `stopBy`

By default, `inside` and `has` inspect only immediate parents or children
(`stopBy: neighbor`). Add `stopBy: end` to search the full ancestor or
descendant chain, or pass a rule object to stop at a boundary such as an
enclosing function:

```yaml
inside:
  stopBy:
    kind: function_declaration
  pattern: function init($$$) { $$$ }
```

## Running and testing rules

```bash
# Run one rule file without sgconfig.yml
ast-grep scan -r rules/no-console-log.yml src/

# Run an inline YAML rule for a one-off query
ast-grep scan --inline-rules 'id: tmp
language: TypeScript
rule:
  pattern: await $X
  inside:
    kind: for_statement
    stopBy: end' src/

# Apply fixes from a rule file after checking the dry run
ast-grep scan -r rules/no-console-log.yml -U src/

# Run YAML rule unit tests declared in sgconfig.yml
ast-grep test
```
