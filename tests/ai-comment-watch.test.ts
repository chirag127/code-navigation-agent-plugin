// Behavior tests for the AI! / AI? comment monitor.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  commentMarker,
  findMarkers,
  formatMarker,
  isIgnored,
  isTooBroad,
  startWatcher,
} from '../scripts/ai-comment-watch.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('commentMarker finds leading and trailing markers in many comment styles', () => {
  assert.deepEqual(commentMarker('  // AI! add input validation'), { kind: 'task', text: 'add input validation' });
  assert.deepEqual(commentMarker('# why retry 3 times? AI?'), { kind: 'question', text: 'why retry 3 times?' });
  assert.deepEqual(commentMarker('const x = 1; // AI! rename x'), { kind: 'task', text: 'rename x' });
  assert.deepEqual(commentMarker('-- AI? is this index used'), { kind: 'question', text: 'is this index used' });
  assert.deepEqual(commentMarker('/* AI! split this function */'), { kind: 'task', text: 'split this function' });
  assert.deepEqual(commentMarker('<!-- AI! add alt text -->'), { kind: 'task', text: 'add alt text' });
  assert.deepEqual(commentMarker(' * AI! document the return value'), {
    kind: 'task',
    text: 'document the return value',
  });
  assert.deepEqual(commentMarker('; AI? what does this flag do'), { kind: 'question', text: 'what does this flag do' });
  assert.deepEqual(commentMarker('// AI!'), { kind: 'task', text: '' });
});

test('commentMarker ignores markers outside comments, inside words or inside quotes', () => {
  assert.equal(commentMarker('const s = "AI! not a comment";'), null);
  assert.equal(commentMarker('const s = "// AI! x";'), null);
  assert.equal(commentMarker('const text = "// AI! change production";'), null);
  assert.equal(commentMarker("const q = '# AI? question';"), null);
  assert.equal(commentMarker('const t = `// AI! template`;'), null);
  assert.equal(commentMarker('- `// AI! validate empty input` emits a notification.'), null);
  assert.equal(commentMarker('- `# AI? why capped at 3?` emits a notification.'), null);
  assert.equal(commentMarker('const esc = "say \\" // AI! fake";'), null);
  assert.equal(commentMarker('const mixed = "it\'s // AI! still a string";'), null);
  assert.equal(commentMarker('// the OPENAI! client is fine'), null);
  assert.equal(commentMarker('// AI!x is not a marker'), null);
  assert.equal(commentMarker('// mention AI! in the middle of text'), null);
  assert.equal(commentMarker('plain text AI?'), null);
});

test('commentMarker still matches real comments after strings, escapes or block closers', () => {
  assert.deepEqual(commentMarker('const url = "https://example.com"; // AI! check url'), {
    kind: 'task',
    text: 'check url',
  });
  assert.deepEqual(commentMarker('const esc = "a \\\\"; // AI! keep trailing backslash working'), {
    kind: 'task',
    text: 'keep trailing backslash working',
  });
  assert.deepEqual(commentMarker('x--; // AI! rename x;'), { kind: 'task', text: 'rename x' });
  assert.deepEqual(commentMarker('/* AI! split here */ const y = 2;'), { kind: 'task', text: 'split here' });
  assert.deepEqual(commentMarker('// AI! rename "foo"'), { kind: 'task', text: 'rename "foo"' });
});

test('findMarkers reports 1-based lines', () => {
  const text = ['line one', '// AI! first', 'x = 2', '# AI? second', ''].join('\r\n');
  assert.deepEqual(findMarkers(text), [
    { line: 2, kind: 'task', text: 'first' },
    { line: 4, kind: 'question', text: 'second' },
  ]);
  assert.deepEqual(findMarkers('no markers here'), []);
});

test('formatMarker gives a clear instruction per kind', () => {
  const taskLine = formatMarker('src/a.ts', { line: 3, kind: 'task', text: 'add check' });
  assert.match(taskLine, /^AI! task in src\/a\.ts:3: add check/);
  assert.match(taskLine, /confirm with the user before acting/);
  assert.match(formatMarker('a.py', { line: 1, kind: 'question', text: '' }), /AI\? question in a\.py:1: \(no text/);
});

test('isIgnored skips vendor, build and generated files', () => {
  assert.equal(isIgnored('node_modules/x/index.js'), true);
  assert.equal(isIgnored('pkg\\dist\\out.js'), true);
  assert.equal(isIgnored('.git/HEAD'), true);
  assert.equal(isIgnored('package-lock.json'), true);
  assert.equal(isIgnored('app.min.js'), true);
  assert.equal(isIgnored('src/index.ts'), false);
  assert.equal(isIgnored('gen/a.ts', ['gen']), true);
});

test('isTooBroad refuses filesystem roots and the home folder', () => {
  assert.equal(isTooBroad('/', '/home/user', 'linux'), true);
  assert.equal(isTooBroad('/home/user', '/home/user', 'linux'), true);
  assert.equal(isTooBroad('/home/user/project', '/home/user', 'linux'), false);
  const home = os.homedir();
  assert.equal(isTooBroad(home, home), true);
  assert.equal(isTooBroad(path.parse(home).root, home), true);
  assert.equal(isTooBroad(path.join(home, 'some-project'), home), false);
});

test('isIgnored excludes local environment and privacy pattern files', () => {
  for (const file of ['.env', '.env.local', 'config/.env.production', 'config\\.env.test', '.privacy-patterns']) {
    assert.equal(isIgnored(file), true, `${file} must not enter monitor notifications`);
  }
  assert.equal(isIgnored('src/environment.ts'), false);
});

/** Polls until check() is true or the deadline passes. */
async function waitFor(check: () => boolean, ms = 8000): Promise<void> {
  const end = performance.now() + ms;
  while (!check()) {
    if (performance.now() > end) throw new Error('timed out');
    await new Promise(r => setTimeout(r, 50));
  }
}

test('startWatcher emits only new markers and skips ignored folders', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ak-ci-watch-'));
  const lines: string[] = [];
  const errors: Error[] = [];
  const w = startWatcher({ root: dir, emit: l => lines.push(l), onError: e => errors.push(e), debounceMs: 50 });
  try {
    const file = path.join(dir, 'a.ts');
    fs.writeFileSync(file, '// AI! add tests\n');
    await waitFor(() => lines.length === 1);
    assert.match(lines[0] ?? '', /^AI! task in a\.ts:1: add tests/);

    // Same marker plus a new one: only the new one is reported.
    fs.writeFileSync(file, 'const a = 1;\n// AI! add tests\n# AI? is a needed\n');
    await waitFor(() => lines.length === 2);
    assert.match(lines[1] ?? '', /^AI\? question in a\.ts:3: is a needed/);

    fs.mkdirSync(path.join(dir, 'node_modules'));
    fs.writeFileSync(path.join(dir, 'node_modules', 'b.js'), '// AI! never reported\n');
    fs.writeFileSync(path.join(dir, 'c.bin'), Buffer.from([0, 1, 2, 65, 73, 33]));
    await new Promise(r => setTimeout(r, 400));
    assert.equal(lines.length, 2);
    assert.deepEqual(errors, []);
  } finally {
    w.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('startWatcher never reads or emits local configuration contents', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ak-ci-private-'));
  const lines: string[] = [];
  const errors: Error[] = [];
  let onChange: fs.WatchListener<string> | undefined;
  t.mock.method(fs, 'watch', (...args: unknown[]) => {
    onChange = args.at(-1) as fs.WatchListener<string>;
    return Object.assign(new EventEmitter(), { close() {} }) as fs.FSWatcher;
  });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const readFile = t.mock.method(fs, 'readFileSync');
  const w = startWatcher({ root: dir, emit: l => lines.push(l), onError: e => errors.push(e), debounceMs: 50 });
  try {
    const fixtures = {
      '.env.local': '# AI! synthetic private configuration\n',
      '.privacy-patterns': '# AI? synthetic private pattern\n',
      'visible.ts': '// AI! visible source marker\n',
    };
    assert.ok(onChange);
    for (const [file, text] of Object.entries(fixtures)) {
      fs.writeFileSync(path.join(dir, file), text);
      onChange('change', file);
    }
    t.mock.timers.tick(50);
    assert.deepEqual(
      readFile.mock.calls.map(call => call.arguments[0]),
      [path.join(dir, 'visible.ts')],
    );
    assert.deepEqual(lines, [formatMarker('visible.ts', { line: 1, kind: 'task', text: 'visible source marker' })]);
    assert.deepEqual(errors, []);
  } finally {
    w.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the monitor script prints markers on stdout when run as a process', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ak-ci-proc-'));
  const child = spawn(process.execPath, [path.join(root, 'scripts', 'ai-comment-watch.ts')], {
    cwd: dir,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, AK_CODE_NAVIGATION_WATCH: '' },
  });
  let out = '';
  let err = '';
  child.stdout.on('data', d => (out += d));
  child.stderr.on('data', d => (err += d));
  try {
    await waitFor(() => err.includes('watching'));
    fs.writeFileSync(path.join(dir, 'x.py'), '# AI! handle None\n');
    await waitFor(() => out.includes('\n'));
    assert.match(out, /^AI! task in x\.py:1: handle None/);
  } finally {
    child.kill();
    await new Promise(r => child.once('exit', r));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the monitor script exits quietly when disabled', async () => {
  const child = spawn(process.execPath, [path.join(root, 'scripts', 'ai-comment-watch.ts')], {
    cwd: os.tmpdir(),
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, AK_CODE_NAVIGATION_WATCH: '0' },
  });
  let out = '';
  let err = '';
  child.stdout.on('data', d => (out += d));
  child.stderr.on('data', d => (err += d));
  const code = await new Promise<number | null>(r => child.once('exit', c => r(c)));
  assert.equal(code, 0);
  assert.equal(out, '');
  assert.match(err, /disabled/);
});
