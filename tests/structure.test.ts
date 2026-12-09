// Structure tests: manifest, skills, agents, hooks, monitors, LSP and MCP configs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (rel: string): unknown => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));

/** Minimal frontmatter reader: top-level `key: value` lines between the first two `---` lines. */
export function frontmatter(text: string): Record<string, string> | null {
  const m = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!m?.[1]) return null;
  const out: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (kv?.[1]) out[kv[1]] = (kv[2] ?? '').trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}

const listDirs = (rel: string): string[] => {
  const dir = path.join(root, rel);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => d.name);
};

test('plugin.json has the required metadata', () => {
  const m = readJson('.claude-plugin/plugin.json') as Record<string, unknown>;
  assert.equal(m.name, 'ak-code-navigation');
  assert.equal(m.version, '0.2.0');
  assert.equal(m.license, 'MIT');
  assert.equal(m.repository, 'https://github.com/chirag127/code-navigation-agent-plugin');
  assert.equal((m.author as { name: string }).name, 'chirag127');
  assert.ok(typeof m.description === 'string' && m.description.length > 20);
  assert.ok(Array.isArray(m.keywords) && m.keywords.length > 0);
  assert.equal(fs.existsSync(path.join(root, 'bin')), false, 'no top-level bin/ folder');
  assert.equal(fs.existsSync(path.join(root, 'CLAUDE.md')), false, 'no plugin-root CLAUDE.md');
});

test('plugin icon is a square PNG of 512 to 2048 px referenced from plugin.json', () => {
  const m = readJson('.claude-plugin/plugin.json') as { icon?: string };
  assert.equal(typeof m.icon, 'string', 'plugin.json sets icon');
  const file = path.join(root, m.icon ?? '');
  assert.ok(!path.relative(root, file).startsWith('..'), 'icon stays inside the plugin');
  assert.ok(!path.relative(root, file).startsWith('.claude-plugin'), 'icon sits outside .claude-plugin/');
  const png = fs.readFileSync(file);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'PNG signature');
  assert.equal(png.subarray(12, 16).toString('ascii'), 'IHDR');
  const w = png.readUInt32BE(16);
  const h = png.readUInt32BE(20);
  assert.equal(w, h, 'square');
  assert.ok(w >= 512 && w <= 2048, `side is ${w} px`);
  assert.ok(png.length < 2 * 1024 * 1024, 'under 2 MB');
});

test('README names the official LSP plugins to disable, not their server names', () => {
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  for (const p of ['typescript-lsp', 'pyright-lsp', 'gopls-lsp', 'rust-analyzer-lsp']) {
    assert.ok(readme.includes(`/plugin disable ${p}@claude-plugins-official`), `README disables ${p}`);
  }
});

test('skill bodies hold no escaped table pipes that Claude could copy into a shell', () => {
  for (const s of listDirs('skills')) {
    const body = fs.readFileSync(path.join(root, 'skills', s, 'SKILL.md'), 'utf8');
    for (const line of body.split(/\r?\n/)) {
      for (const code of line.matchAll(/`([^`]*\\\|[^`]*)`/g)) {
        assert.fail(`${s}: inline command \`${code[1]}\` contains an escaped pipe`);
      }
    }
  }
});

test('every skill has name and a one-line description under 200 characters', () => {
  const skills = listDirs('skills');
  assert.deepEqual(skills.sort(), ['map-code-dependencies', 'navigate-code-symbols', 'search-code-by-syntax']);
  for (const s of skills) {
    const file = path.join(root, 'skills', s, 'SKILL.md');
    const fm = frontmatter(fs.readFileSync(file, 'utf8'));
    assert.ok(fm, `${s}: frontmatter`);
    assert.equal(fm.name, s, `${s}: name matches folder`);
    assert.ok(fm.description && fm.description.length > 20, `${s}: description`);
    assert.ok(fm.description.length < 200, `${s}: description is ${fm.description.length} chars`);
    assert.ok(fs.readdirSync(path.join(root, 'skills', s, 'references')).length > 0, `${s}: references/`);
  }
});

test('skill reference links point at files that exist', () => {
  for (const s of listDirs('skills')) {
    const body = fs.readFileSync(path.join(root, 'skills', s, 'SKILL.md'), 'utf8');
    for (const m of body.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([^`\s)]+)/g)) {
      assert.ok(fs.existsSync(path.join(root, m[1] ?? '')), `${s}: ${m[1]} exists`);
    }
  }
});

test('every agent has name and a description under 300 characters', () => {
  const dir = path.join(root, 'agents');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.md')) : [];
  for (const f of files) {
    const fm = frontmatter(fs.readFileSync(path.join(dir, f), 'utf8'));
    assert.ok(fm?.name && fm.description, `${f}: name and description`);
    assert.ok(fm.description.length < 300, `${f}: description length`);
  }
});

test('every hook entry is async when hooks.json exists', () => {
  const file = path.join(root, 'hooks', 'hooks.json');
  if (!fs.existsSync(file)) return;
  const cfg = JSON.parse(fs.readFileSync(file, 'utf8')) as {
    hooks: Record<string, Array<{ hooks: Array<{ async?: boolean }> }>>;
  };
  assert.ok(cfg.hooks, 'top-level hooks wrapper');
  for (const [event, groups] of Object.entries(cfg.hooks)) {
    for (const g of groups) for (const h of g.hooks) assert.equal(h.async, true, `${event}: async`);
  }
});

test('monitors.json uses only documented fields and no user_config', () => {
  const monitors = readJson('monitors/monitors.json') as Array<Record<string, string>>;
  assert.ok(Array.isArray(monitors) && monitors.length === 1);
  const allowed = new Set(['name', 'command', 'description', 'when']);
  for (const m of monitors) {
    for (const k of Object.keys(m)) assert.ok(allowed.has(k), `unknown monitor key ${k}`);
    assert.ok(m.name && m.command && m.description);
    assert.ok(!m.command.includes('user_config'), 'monitor commands cannot use user_config');
    assert.ok(m.when === undefined || m.when === 'always' || m.when.startsWith('on-skill-invoke:'));
    const script = /\$\{CLAUDE_PLUGIN_ROOT\}\/([^"\s]+)/.exec(m.command)?.[1];
    assert.ok(script && fs.existsSync(path.join(root, script)), 'monitor script exists');
  }
});

test('.lsp.json declares the four servers with documented fields only', () => {
  const lsp = readJson('.lsp.json') as Record<string, Record<string, unknown>>;
  assert.deepEqual(Object.keys(lsp).sort(), ['gopls', 'pyright', 'rust-analyzer', 'typescript']);
  const allowed = new Set([
    'command',
    'extensionToLanguage',
    'args',
    'transport',
    'env',
    'initializationOptions',
    'settings',
    'workspaceFolder',
    'startupTimeout',
    'shutdownTimeout',
    'requestTimeout',
    'restartOnCrash',
    'maxRestarts',
    'diagnostics',
  ]);
  for (const [name, cfg] of Object.entries(lsp)) {
    for (const k of Object.keys(cfg)) assert.ok(allowed.has(k), `${name}: unknown key ${k}`);
    assert.equal(typeof cfg.command, 'string');
    assert.ok(!(cfg.command as string).includes(' '), `${name}: command has no spaces`);
    const map = cfg.extensionToLanguage as Record<string, string>;
    assert.ok(Object.keys(map).length > 0);
    for (const ext of Object.keys(map)) assert.ok(ext.startsWith('.'), `${name}: ${ext}`);
  }
});

test('.mcp.json declares mcp-debugger without alwaysLoad and its launcher exists', () => {
  const mcp = readJson('.mcp.json') as { mcpServers: Record<string, Record<string, unknown>> };
  const dbg = mcp.mcpServers['mcp-debugger'];
  assert.ok(dbg);
  assert.equal('alwaysLoad' in dbg, false, 'no alwaysLoad: tools load as names only');
  assert.equal(dbg.command, 'node');
  const args = dbg.args as string[];
  const rel = args[0]?.replace(/^\$\{CLAUDE_PLUGIN_ROOT\}\//, '') ?? '';
  assert.ok(fs.existsSync(path.join(root, rel)), 'launcher exists');
  const manifest = readJson('.claude-plugin/plugin.json') as { userConfig: Record<string, unknown> };
  for (const v of Object.values((dbg.env as Record<string, string>) ?? {})) {
    for (const m of v.matchAll(/\$\{user_config\.(\w+)\}/g)) assert.ok(manifest.userConfig[m[1] ?? ''], m[1]);
  }
});

test('every eval case has a prompt and at least one grader', () => {
  const cases = listDirs('evals');
  assert.ok(cases.length >= 3);
  for (const c of cases) {
    assert.ok(fs.existsSync(path.join(root, 'evals', c, 'prompt.md')), `${c}: prompt.md`);
    const graders = fs.readdirSync(path.join(root, 'evals', c, 'graders')).filter(f => f.endsWith('.md'));
    assert.ok(graders.length > 0, `${c}: graders`);
    for (const g of graders) {
      const fm = frontmatter(fs.readFileSync(path.join(root, 'evals', c, 'graders', g), 'utf8'));
      assert.ok(fm?.type, `${c}/${g}: type`);
    }
  }
});

test('okf/index.md carries OKF v0.3 frontmatter', () => {
  const fm = frontmatter(fs.readFileSync(path.join(root, 'okf', 'index.md'), 'utf8'));
  assert.ok(fm);
  assert.equal(fm.okf_version, '0.3');
  assert.ok(fm.type && fm.title && fm.description && fm.tags);
});

/** Parses newline-separated regex lines (`/pattern/flags` or plain case-insensitive regex). */
export function parsePatternLines(text: string): RegExp[] {
  const out: RegExp[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const literal = /^\/(.+)\/([gimsuvy]*)$/.exec(line);
    out.push(literal?.[1] ? new RegExp(literal[1], literal[2] ?? '') : new RegExp(line, 'i'));
  }
  return out;
}

/** Loads optional private regex patterns from untracked local sources (env var or gitignored file). */
export function loadExtraPatterns(env: NodeJS.ProcessEnv = process.env, baseDir: string = root): RegExp[] {
  const out: RegExp[] = [];
  if (env.AK_PRIVATE_PATTERNS) out.push(...parsePatternLines(env.AK_PRIVATE_PATTERNS));
  const filePath = env.AK_PRIVACY_PATTERNS_FILE?.trim();
  if (filePath && fs.existsSync(filePath)) out.push(...parsePatternLines(fs.readFileSync(filePath, 'utf8')));
  const localFile = path.join(baseDir, '.privacy-patterns');
  if (fs.existsSync(localFile)) out.push(...parsePatternLines(fs.readFileSync(localFile, 'utf8')));
  return out;
}

test('parsePatternLines supports plain patterns, regex literals and comments', () => {
  const patterns = parsePatternLines('# comment\n\nEXAMPLE_SECRET_TOKEN\n/\\bDEMO-\\d+\\b/i\n');
  assert.equal(patterns.length, 2);
  assert.equal(patterns[0]?.test('example_secret_token'), true);
  assert.equal(patterns[1]?.test('DEMO-42'), true);
  assert.equal(patterns[1]?.test('DEMO-xx'), false);
});

test('no secrets or private details in tracked text files', () => {
  // Generic secret shapes only; private/local patterns come from untracked env/file sources.
  const banned: RegExp[] = [
    new RegExp(`${'-----BEGIN [A-Z ]*'}PRIVATE KEY-----`),
    /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b/,
    new RegExp(`${'\\bsk-'}ant-[A-Za-z0-9_-]{10,}\\b`),
    /\bAKIA[0-9A-Z]{16}\b/,
    ...loadExtraPatterns(),
  ];
  const skip = new Set(['node_modules', '.git', 'package-lock.json', '.privacy-patterns', '.env']);
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => {
      if (skip.has(d.name)) return [];
      if (d.name.startsWith('.env.') && d.name !== '.env.example') return [];
      const p = path.join(dir, d.name);
      return d.isDirectory() ? walk(p) : [p];
    });
  for (const file of walk(root)) {
    const text = fs.readFileSync(file, 'utf8');
    for (const re of banned) assert.ok(!re.test(text), `${path.relative(root, file)} matches ${re}`);
  }
});
