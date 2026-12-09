// Behavior tests for the mcp-debugger launcher, driven by a fake filesystem.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { INSTALL_HINT, resolveDebugger } from '../scripts/mcp-debugger-launch.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** Builds literal `${...}` placeholders without a template-in-string lint warning. */
const DOLLAR = '$';
const fakeFs = (files: string[]) => {
  const set = new Set(files);
  return (p: string) => set.has(p);
};

test('an explicit .mjs path runs with the current Node', () => {
  const r = resolveDebugger({
    env: { AK_MCP_DEBUGGER_CLI: '/opt/dbg/dist/cli.mjs' },
    platform: 'linux',
    execPath: '/usr/bin/node',
    exists: fakeFs(['/opt/dbg/dist/cli.mjs']),
  });
  assert.deepEqual(r, {
    ok: true,
    command: '/usr/bin/node',
    args: ['/opt/dbg/dist/cli.mjs', 'stdio'],
    shell: false,
    source: 'debugger_cli option',
  });
});

test('an explicit path that does not exist is an error, not a silent fallback', () => {
  const r = resolveDebugger({
    env: { AK_MCP_DEBUGGER_CLI: '/missing/cli.mjs' },
    platform: 'linux',
    execPath: '/usr/bin/node',
    exists: fakeFs(['/usr/lib/node_modules/@debugmcp/mcp-debugger/dist/cli.mjs']),
  });
  assert.equal(r.ok, false);
  assert.match(r.ok ? '' : r.error, /debugger_cli path not found/);
});

test('an unset option placeholder is ignored', () => {
  const cli = '/usr/lib/node_modules/@debugmcp/mcp-debugger/dist/cli.mjs';
  const r = resolveDebugger({
    env: { AK_MCP_DEBUGGER_CLI: `${DOLLAR}{user_config.debugger_cli}` },
    platform: 'linux',
    execPath: '/usr/bin/node',
    exists: fakeFs([cli]),
  });
  assert.ok(r.ok);
  assert.deepEqual(r.args, [cli, 'stdio']);
  assert.equal(r.source, 'global npm folder');
});

test('Windows: finds the CLI in %APPDATA%\\npm\\node_modules', () => {
  const cli = 'D:\\Users\\user\\AppData\\Roaming\\npm\\node_modules\\@debugmcp\\mcp-debugger\\dist\\cli.mjs';
  const r = resolveDebugger({
    env: { AppData: 'D:\\Users\\user\\AppData\\Roaming', Path: '' },
    platform: 'win32',
    execPath: 'D:\\nodejs\\node.exe',
    exists: fakeFs([cli]),
  });
  assert.deepEqual(r, {
    ok: true,
    command: 'D:\\nodejs\\node.exe',
    args: [cli, 'stdio'],
    shell: false,
    source: 'global npm folder',
  });
});

test('Windows: prefers the npm layout beside a PATH shim over the .cmd shim', () => {
  const cli = 'E:\\tools\\npm\\node_modules\\@debugmcp\\mcp-debugger\\dist\\cli.mjs';
  const r = resolveDebugger({
    env: { PATH: 'C:\\Windows;E:\\tools\\npm' },
    platform: 'win32',
    execPath: 'D:\\nodejs\\node.exe',
    exists: fakeFs([cli, 'E:\\tools\\npm\\mcp-debugger.cmd']),
  });
  assert.ok(r.ok);
  assert.deepEqual(r.args, [cli, 'stdio']);
  assert.equal(r.shell, false);
});

test('Windows: falls back to a quoted .cmd shim through the shell', () => {
  const r = resolveDebugger({
    env: { PATH: 'E:\\my tools' },
    platform: 'win32',
    execPath: 'D:\\nodejs\\node.exe',
    exists: fakeFs(['E:\\my tools\\mcp-debugger.cmd']),
  });
  assert.deepEqual(r, {
    ok: true,
    command: '"E:\\my tools\\mcp-debugger.cmd"',
    args: ['stdio'],
    shell: true,
    source: 'PATH',
  });
});

test('POSIX: runs an executable on PATH directly', () => {
  const r = resolveDebugger({
    env: { PATH: '/usr/bin:/home/user/.local/bin' },
    platform: 'darwin',
    execPath: '/opt/node/bin/node',
    exists: fakeFs(['/home/user/.local/bin/mcp-debugger']),
  });
  assert.deepEqual(r, {
    ok: true,
    command: '/home/user/.local/bin/mcp-debugger',
    args: ['stdio'],
    shell: false,
    source: 'PATH',
  });
});

test('reports an install hint when nothing is found', () => {
  const r = resolveDebugger({ env: {}, platform: 'linux', execPath: '/usr/bin/node', exists: () => false });
  assert.equal(r.ok, false);
  assert.ok(!r.ok && r.error.includes(INSTALL_HINT));
});

test('the launcher exits 1 with a clear message for a bad explicit path', async () => {
  const child = spawn(process.execPath, [path.join(root, 'scripts', 'mcp-debugger-launch.ts')], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, AK_MCP_DEBUGGER_CLI: path.join(root, 'does-not-exist.mjs') },
  });
  let err = '';
  child.stderr.on('data', d => (err += d));
  const code = await new Promise<number | null>(r => child.once('exit', c => r(c)));
  assert.equal(code, 1);
  assert.match(err, /ak-code-navigation: debugger_cli path not found/);
});
