import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url));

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
  if (!['disabled', 'mock'].includes(executionMode)) {
    throw new Error('RUNNER_EXECUTION_MODE must be disabled or mock');
  }
  return {
    apiToken,
    executionMode,
    port: positiveInteger(env.RUNNER_PORT ?? 3001, 'RUNNER_PORT', 65535),
    host: env.RUNNER_HOST || '127.0.0.1',
    timeoutMs: positiveInteger(env.RUNNER_TIMEOUT_MS ?? 1800000, 'RUNNER_TIMEOUT_MS', 2147483647),
    dataDir: resolve(repositoryRoot, env.RUNNER_DATA_DIR || 'factory/runner/runtime/runs'),
  };
}
