---
type: regex
pattern: 'newFn\(\s*b,\s*a\s*\)[\s\S]*newFn\(\s*y,\s*x,?\s*\)'
target: { source: file, path: calls.ts }
---
