import { prepareToolchain, toolchainFiles } from './homebrewToolchain.js';
import { CodexHomeError } from '../config.js';
import { treeDigest } from './systemSkills.js';
import { execFile, spawn, spawnSync } from 'node:child_process';
import { constants, existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs';
import { mkdtemp, open, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const schema = fileURLToPath(new URL('./codex-result.schema.json', import.meta.url));
const template = readFileSync(new URL('../../../prompts/coding-agent-prompt.md', import.meta.url), 'utf8');
const disabled = ['apps', 'plugins', 'remote_plugin', 'hooks', 'computer_use', 'browser_use',
  'browser_use_external', 'in_app_browser', 'multi_agent', 'skill_mcp_dependency_install', 'shell_snapshot'];
export function runnerPolicy(config, bin) {
  const access = new Map([dirname(config.workspaceRoot ?? config.workspace), dirname(config.workspace), config.home, config.dataDir].map(path => [path, 'none']));
  if (bin) for (const path of [...toolchainFiles, bin]) access.set(path, 'read');
  const paths = [...access].map(([path, mode]) => JSON.stringify(path) + '=' + JSON.stringify(mode)).join(',');
  return ['--no-daemon', ...disabled.flatMap(name => ['--disable', name]),
  '--enable', 'skip_host_skill_discovery', '-c', 'agents.enabled=false', '-c', 'web_search="disabled"',
  '-c', 'allow_login_shell=false', '-c', 'default_permissions="runner"',
  '-c', `permissions.runner={filesystem={":minimal"="read",${paths},":workspace_roots"={ "."="write", ".codex"="read", ".agents"="read", ".git"="read" }},network={enabled=false}}`,
  '-c', 'cli_auth_credentials_store="file"', '-c', 'approval_policy="never"'];
}

// Reviewed clean CLI bundles, including the skills directory itself.
// Never learn a trusted digest from the runtime home: upgrades require review.
const systemSkillsDigests = new Set([
  '748a746c30551a41d938297cac914ffefa95b5ef7618be247d0580061dd85873', // 0.174.0
  'c120ae6b8f26e0a5373f48408e2cbcffc5e25ceb1268f666d8d55f119515f933', // 0.178.0
]);

function validateHome(home) {
  try {
    if (realpathSync(home) !== home) throw new CodexHomeError();
    for (const name of ['config.toml', 'hooks.json', 'rules', '.agents', 'AGENTS.md']) {
      if (lstatSync(join(home, name), { throwIfNoEntry: false })) throw new CodexHomeError();
    }
    const skills = join(home, 'skills');
    if (lstatSync(skills, { throwIfNoEntry: false }) &&
        !systemSkillsDigests.has(treeDigest(skills))) {
      throw new CodexHomeError();
    }
  } catch {
    throw new CodexHomeError();
  }
}

function restrictedOptions(config) {
  const { home, workspace } = config;
  if (realpathSync(workspace) !== workspace) throw new Error('Directory changed');
  for (let dir = workspace; ; dir = dirname(dir)) {
    if (['.codex', '.agents', '.git'].some(name => existsSync(join(dir, name)))) throw new Error('Use a clean disposable workspace');
    if (dirname(dir) === dir) break;
  }
  validateHome(home);
  return { cwd: workspace, shell: false, env: { HOME: home, CODEX_HOME: home,
    PATH: '/usr/bin:/bin:/opt/homebrew/bin', SHELL: '/bin/sh', LANG: 'en_US.UTF-8' } };
}

export class TerminationUnconfirmed extends Error {}

const processHelper = fileURLToPath(new URL('./darwin_process.py', import.meta.url));
const runHelper = promisify(execFile);

// Pin the child before yielding back to libuv, which can reap it on exit.
export function pinChild(pid) {
  const result = spawnSync('/usr/bin/python3', ['-I', processHelper, 'pin', String(pid)], {
    encoding: 'utf8', timeout: 2000,
  });
  return result.status === 0 && /^\d+$/.test(result.stdout.trim()) ? result.stdout.trim() : null;
}

export async function confirmExit(child, identity, cancelled) {
  try {
    if (cancelled || (child.exitCode === null && child.signalCode === null)) {
      if (!identity) throw new TerminationUnconfirmed();
      await runHelper('/usr/bin/python3', ['-I', processHelper, 'stop', String(child.pid), identity], { timeout: 6000 });
    }
    // A group member that escaped observation requires review. Never signal its PGID.
    process.kill(-child.pid, 0);
  } catch (error) {
    if (error.code === 'ESRCH' && error.syscall === 'kill') return;
    throw new TerminationUnconfirmed();
  }
  throw new TerminationUnconfirmed();
}

async function finalMessage(path) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > 65536) throw new Error('Invalid result file');
    const result = JSON.parse(await file.readFile('utf8'));
    if (!result || Object.keys(result).length !== 2 || !['done', 'question', 'stuck'].includes(result.type)
        || typeof result.summary !== 'string' || !result.summary.trim()) throw new Error('Invalid result');
    return result;
  } finally {
    await file.close();
  }
}

export function createCodexExecutor(config) {
  // List configured servers without initializing a model session. Never log the listing.
  const check = spawnSync(config.executable, [...runnerPolicy(config), 'mcp', 'list', '--json'], {
    ...restrictedOptions(config), timeout: 5000, maxBuffer: 65536, encoding: 'utf8',
  });
  if (check.status !== 0 || check.stdout.trim() !== '[]') throw new Error('Cannot verify empty MCP configuration');
  return async (input, signal) => {
    const options = restrictedOptions(config);
    const dir = await mkdtemp(join(config.dataDir, 'codex-output-'));
    const output = join(dir, 'result.json');
    let child;
    let interrupt;
    let identity;
    try {
      signal.throwIfAborted();
      const bin = prepareToolchain(dir);
      options.env.PATH = bin + ':' + options.env.PATH;
      const args = [...runnerPolicy(config, bin), 'exec', '--strict-config', '--ignore-user-config', '--ignore-rules', '--ephemeral',
        '--skip-git-repo-check', '--output-schema', schema,
        '--output-last-message', output, '-'];
      child = spawn(config.executable, args, { ...options, detached: true, stdio: 'pipe' });
      if (child.pid) {
        identity = pinChild(child.pid);
        console.info('Codex process group:', child.pid);
      }
      const exit = new Promise((resolve, reject) => {
        interrupt = () => reject(new Error('Execution cancelled'));
        signal.addEventListener('abort', interrupt, { once: true });
        child.once('error', reject);
        child.once('exit', (code, termSignal) => resolve({ code, termSignal }));
        for (const stream of [child.stdout, child.stderr]) {
          // Drain both pipes, retaining only a bounded diagnostic prefix in memory.
          let prefix = Buffer.alloc(0);
          stream.on('data', chunk => {
            if (prefix.length < 4096) prefix = Buffer.concat([prefix, chunk.subarray(0, 4096 - prefix.length)]);
          });
          stream.on('error', reject);
        }
        child.stdin.on('error', reject);
        child.stdin.end(template + '\n' + JSON.stringify(input));
      });
      const { code, termSignal } = await exit;
      if (code !== 0 || termSignal) return { type: 'stuck', summary: 'Codex exited unsuccessfully.' };
      try {
        return await finalMessage(output);
      } catch {
        return { type: 'stuck', summary: 'Codex did not produce a valid structured result.' };
      }
    } catch {
      return { type: 'stuck', summary: 'Could not start or communicate with Codex.' };
    } finally {
      if (interrupt) signal.removeEventListener('abort', interrupt);
      if (child?.pid) {
        try {
          await confirmExit(child, identity, signal.aborted);
        } finally {
          for (const stream of child.stdio) stream?.destroy();
        }
      }
      await rm(dir, { recursive: true, force: true });
    }
  };
}
