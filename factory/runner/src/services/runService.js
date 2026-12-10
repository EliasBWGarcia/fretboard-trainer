import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { isRunId } from './runStore.js';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function mockExecutor(input, signal) {
  await delay(5000, undefined, { signal });
  return { type: 'done', summary: 'Mock execution completed. No code was changed.' };
}

function finished(run, result) {
  return { ...run, status: 'finished', finishedAt: new Date().toISOString(), result };
}

export class RunService {
  constructor(store, config, execute = mockExecutor) {
    this.store = store;
    this.enabled = config.executionMode === 'mock';
    this.timeoutMs = config.timeoutMs;
    this.execute = execute;
    this.activeId = null;
    this.storageFailed = false;
    for (const run of store.byId.values()) {
      if (run.status === 'running') {
        store.save(finished(run, { type: 'stuck', summary: 'Execution was interrupted by a runner restart.' }));
      }
    }
  }

  get(id) {
    const run = isRunId(id) && this.store.byId.get(id);
    if (!run) throw new ApiError(404, 'Run not found');
    if (this.storageFailed && this.activeId === id) throw new ApiError(503, 'Run storage unavailable');
    return run;
  }

  start(input) {
    const existingId = this.store.byRequest.get(input.requestId);
    if (existingId) {
      const existing = this.get(existingId);
      if (!isDeepStrictEqual(existing.input, input)) throw new ApiError(409, 'requestId already used with different input');
      return { run: existing, created: false };
    }
    if (!this.enabled) throw new ApiError(503, 'Execution disabled');
    if (this.storageFailed) throw new ApiError(503, 'Run storage unavailable');
    if (this.activeId) throw new ApiError(409, 'Another run is active');

    const run = {
      runId: randomUUID(), input, status: 'running', startedAt: new Date().toISOString(),
      finishedAt: null, result: null,
    };
    this.activeId = run.runId;
    try {
      this.store.save(run);
    } catch {
      this.activeId = null;
      throw new ApiError(503, 'Run storage unavailable');
    }
    setImmediate(() => this.complete(run));
    return { run, created: true };
  }

  async complete(run) {
    const controller = new AbortController();
    let timer;
    let result;
    try {
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error('Timeout'));
        }, this.timeoutMs);
      });
      const output = await Promise.race([this.execute(run.input, controller.signal), deadline]);
      if (!['done', 'question', 'stuck'].includes(output?.type) ||
          typeof output.summary !== 'string' || !output.summary.trim()) {
        throw new Error('Invalid executor result');
      }
      result = { type: output.type, summary: output.summary };
    } catch {
      result = { type: 'stuck', summary: controller.signal.aborted ? 'Execution timed out.' : 'Execution failed.' };
    } finally {
      clearTimeout(timer);
    }
    try {
      this.store.save(finished(run, result));
      this.activeId = null;
    } catch {
      // Keep the reservation until restart can recover the last durable state.
      this.storageFailed = true;
      console.error('Could not persist the run result. Check storage and restart the runner.');
    }
  }
}
