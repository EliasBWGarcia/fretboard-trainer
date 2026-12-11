import { existsSync, realpathSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));

function overlaps(a, b) {
  // Default macOS volumes can resolve multiple spellings to the same directory.
  a = a.normalize('NFD').toLowerCase();
  b = b.normalize('NFD').toLowerCase();
  return a === b || a.startsWith(b + sep) || b.startsWith(a + sep) || a === sep || b === sep;
}

function directory(path) {
  if (!path || !isAbsolute(path) || !statSync(path).isDirectory()) throw new Error('Expected an existing absolute directory');
  return realpathSync(path);
}

export class CodexHomeError extends Error {
  constructor() { super('Dedicated Codex home failed validation.'); }
}

function codexPaths(env, dataDir) {
  const workspace = directory(env.RUNNER_WORKSPACE);
  let home;
  try { home = directory(env.RUNNER_CODEX_HOME); }
  catch { throw new CodexHomeError(); }
  const storage = directory(dataDir);
  const executable = env.RUNNER_CODEX_BIN;
  if (!executable || !isAbsolute(executable) || !statSync(executable).isFile()) throw new Error('Expected absolute Codex executable');
  const personal = [resolve(homedir(), '.codex'), process.env.CODEX_HOME].filter(Boolean);
  const repo = realpathSync(repositoryRoot);
  for (const dir of [workspace, home]) {
    if ([repo, storage, ...personal].some(other => overlaps(dir, existsSync(other) ? realpathSync(other) : resolve(other)))) {
      if (dir === home) throw new CodexHomeError();
      throw new Error('Unsafe Codex directory');
    }
    if (dir === homedir() || overlaps(dir, resolve(executable)) || overlaps(dir, realpathSync(executable))) {
      if (dir === home) throw new CodexHomeError();
      throw new Error('Unsafe Codex directory');
    }
  }
  if (overlaps(workspace, home)) throw new CodexHomeError();
  const gitMode = env.RUNNER_GIT_MODE ?? 'disabled';
  if (!['disabled', 'issue'].includes(gitMode)) throw new Error('Invalid RUNNER_GIT_MODE');
  if (gitMode === 'issue' && [repo, ...personal].some(dir => overlaps(storage, (existsSync(dir) ? realpathSync(dir) : resolve(dir))))) {
    throw new Error('Git mode requires dedicated external storage');
  }
  const githubToken = env.RUNNER_GITHUB_TOKEN;
  if (gitMode === 'issue' && (!githubToken || /\s/.test(githubToken))) {
    throw new Error('RUNNER_GITHUB_TOKEN must be set for Git issue mode');
  }
  return { workspace, home, executable, gitMode, ...(gitMode === 'issue' ? { githubToken } : {}) };
}

function positiveInteger(value, name, maximum) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1 || number > maximum) {
    throw new Error(`Invalid ${name}`);
  }
  return number;
}

export function readConfig(env = process.env) {
  const apiToken = env.RUNNER_API_TOKEN;
  if (!apiToken || /\s/.test(apiToken)) {
    throw new Error('RUNNER_API_TOKEN must be non-empty and contain no whitespace');
  }
  const executionMode = env.RUNNER_EXECUTION_MODE ?? 'disabled';
  if (!['disabled', 'mock', 'codex'].includes(executionMode)) {
    throw new Error('RUNNER_EXECUTION_MODE must be disabled, mock or codex');
  }
  const dataDir = resolve(repositoryRoot, env.RUNNER_DATA_DIR || 'factory/runner/runtime/runs');
  return {
    ...(executionMode === 'codex' ? codexPaths(env, dataDir) : {}),
    apiToken,
    executionMode,
    port: positiveInteger(env.RUNNER_PORT ?? 3001, 'RUNNER_PORT', 65535),
    host: env.RUNNER_HOST || '127.0.0.1',
    timeoutMs: positiveInteger(env.RUNNER_TIMEOUT_MS ?? 1800000, 'RUNNER_TIMEOUT_MS', 2147483647),
    dataDir,
  };
}
