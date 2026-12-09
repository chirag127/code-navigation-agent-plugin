---
description: A structural rename across call sites should reach for the search-code-by-syntax skill.
max_turns: 20
allowed_tools: [Read, Glob, Grep, Skill, Bash, Write, Edit]
---

Create a file `calls.ts` with these three lines:

```ts
oldFn(a, b);
oldFn(
  x,
  y,
);
```

Then swap the two arguments of every `oldFn` call and rename it to `newFn`, using a syntax-aware rewrite rather than a text regex. Show me the final file.
