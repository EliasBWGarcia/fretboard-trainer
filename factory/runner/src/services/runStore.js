import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export function isRunId(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);
}

export class RunStore {
  constructor(directory) {
    this.directory = directory;
    this.byId = new Map();
    this.byRequest = new Map();
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    for (const name of readdirSync(directory)) {
      if (!name.endsWith('.json')) continue;
      const run = JSON.parse(readFileSync(join(directory, name), 'utf8'));
      if (!isRunId(run.runId) || name !== run.runId + '.json' ||
          !run.input?.requestId || this.byRequest.has(run.input.requestId) ||
          !['running', 'finished'].includes(run.status)) {
        throw new Error('Invalid run store');
      }
      this.index(run);
    }
  }

  index(run) {
    this.byId.set(run.runId, run);
    this.byRequest.set(run.input.requestId, run.runId);
  }

  save(run) {
    if (!isRunId(run.runId)) throw new Error('Invalid run ID');
    const destination = join(this.directory, run.runId + '.json');
    const temporary = destination + '.' + randomUUID() + '.tmp';
    try {
      writeFileSync(temporary, JSON.stringify(run), { flag: 'wx', mode: 0o600 });
      renameSync(temporary, destination);
    } finally {
      rmSync(temporary, { force: true });
    }
    this.index(run);
  }
}
