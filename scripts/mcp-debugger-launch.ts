// Starts the mcp-debugger MCP server (stdio) for Claude Code.
// It finds the CLI in this order: AK_MCP_DEBUGGER_CLI, the global npm folder, then PATH.
// Running the CLI's .mjs file with this Node avoids Windows .cmd shims and shell quoting.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PACKAGE = '@debugmcp/mcp-debugger';
export const INSTALL_HINT = `npm install -g ${PACKAGE}`;
const CLI_REL = ['@debugmcp', 'mcp-debugger', 'dist', 'cli.mjs'];

export type Launch =
  | { ok: true; command: string; args: string[]; shell: boolean; source: string }
  | { ok: false; error: string };

export interface ResolveInput {
  env: NodeJS.ProcessEnv;
  platform: NodeJS.Platform;
  execPath: string;
  exists: (p: string) => boolean;
}

function envValue(env: NodeJS.ProcessEnv, name: string): string {
  const key = Object.keys(env).find(k => k.toLowerCase() === name.toLowerCase());
  return key ? (env[key] ?? '') : '';
}

function launchFile(file: string, i: ResolveInput, source: string): Launch {
  if (/\.(?:m|c)?js$/i.test(file))
    return { ok: true, command: i.execPath, args: [file, 'stdio'], shell: false, source };
  if (i.platform === 'win32' && /\.(?:cmd|bat)$/i.test(file)) {
    return { ok: true, command: `"${file}"`, args: ['stdio'], shell: true, source };
  }
  return { ok: true, command: file, args: ['stdio'], shell: false, source };
}

/** Pure resolution so tests can drive it with a fake filesystem. */
export function resolveDebugger(i: ResolveInput): Launch {
  const p = i.platform === 'win32' ? path.win32 : path.posix;

  // 1. Explicit path from the plugin option. An unset option can arrive as '' or as the raw placeholder.
  const explicit = envValue(i.env, 'AK_MCP_DEBUGGER_CLI').trim();
  if (explicit && !explicit.includes('${')) {
    if (!i.exists(explicit)) return { ok: false, error: `debugger_cli path not found: ${explicit}` };
    return launchFile(explicit, i, 'debugger_cli option');
  }

  // 2. Global npm folders.
  const roots: string[] = [];
  const prefix = envValue(i.env, 'npm_config_prefix');
  if (i.platform === 'win32') {
    const appData = envValue(i.env, 'APPDATA');
    if (prefix) roots.push(p.join(prefix, 'node_modules'));
    if (appData) roots.push(p.join(appData, 'npm', 'node_modules'));
    roots.push(p.join(p.dirname(i.execPath), 'node_modules'));
  } else {
    if (prefix) roots.push(p.join(prefix, 'lib', 'node_modules'));
    roots.push(p.join(p.dirname(p.dirname(i.execPath)), 'lib', 'node_modules'), '/usr/local/lib/node_modules');
  }
  for (const root of roots) {
    const cli = p.join(root, ...CLI_REL);
    if (i.exists(cli)) return launchFile(cli, i, 'global npm folder');
  }

  // 3. PATH. Prefer the npm layout next to a shim, then a native executable, then the shim itself.
  const dirs = envValue(i.env, 'PATH')
    .split(i.platform === 'win32' ? ';' : ':')
    .map(d => d.trim())
    .filter(Boolean);
  for (const dir of dirs) {
    const beside = p.join(dir, 'node_modules', ...CLI_REL);
    if (i.exists(beside)) return launchFile(beside, i, 'PATH');
    const names = i.platform === 'win32' ? ['mcp-debugger.exe', 'mcp-debugger.cmd'] : ['mcp-debugger'];
    for (const name of names) {
      const file = p.join(dir, name);
      if (i.exists(file)) return launchFile(file, i, 'PATH');
    }
  }

  return { ok: false, error: `mcp-debugger not found. Install it with: ${INSTALL_HINT}` };
}

function main(): void {
  const launch = resolveDebugger({
    env: process.env,
    platform: process.platform,
    execPath: process.execPath,
    exists: f => fs.existsSync(f),
  });
  if (!launch.ok) {
    process.stderr.write(`ak-code-navigation: ${launch.error}\n`);
    process.exit(1);
  }
  const child = spawn(launch.command, launch.args, { stdio: 'inherit', shell: launch.shell, windowsHide: true });
  child.on('error', err => {
    process.stderr.write(`ak-code-navigation: could not start mcp-debugger (${launch.source}): ${err.message}\n`);
    process.exit(1);
  });
  child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
  for (const sig of ['SIGINT', 'SIGTERM'] as const) process.on(sig, () => child.kill(sig));
}

const self = fileURLToPath(import.meta.url);
const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (process.platform === 'win32' ? entry.toLowerCase() === self.toLowerCase() : entry === self) main();
