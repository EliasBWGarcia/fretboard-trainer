import { createGitExecutor } from './gitExecutor.js';
import { createCodexExecutor, TerminationUnconfirmed } from './codexExecutor.js';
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
  constructor(store, config, execute) {
    this.store = store;
    this.real = config.executionMode === 'codex';
    this.enabled = config.executionMode !== 'disabled';
    this.stopping = false;
    this.reviewRequired = false;
    this.timeoutMs = config.timeoutMs;
    this.git = this.real && config.gitMode === 'issue';
    this.execute = this.git ? createGitExecutor(config, execute) : execute ?? (this.real ? createCodexExecutor(config) : mockExecutor);
    this.activeId = null;
    this.storageFailed = false;
    for (const run of store.byId.values()) {
      if (run.requiresOperatorReview) this.reviewRequired = true;
      if (run.status === 'running') {
        const recovered = finished(run, { type: 'stuck', summary: 'Execution was interrupted by a runner restart.' });
        if (run.executionMode === 'codex') recovered.requiresOperatorReview = true;
        store.save(recovered);
        if (recovered.requiresOperatorReview) this.reviewRequired = true;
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
    if (this.stopping || (this.real && this.reviewRequired)) throw new ApiError(503, 'Runner unavailable pending shutdown or operator review');
    if (!this.enabled) throw new ApiError(503, 'Execution disabled');
    if (this.storageFailed) throw new ApiError(503, 'Run storage unavailable');
    if (this.activeId) throw new ApiError(409, 'Another run is active');

    const run = {
      runId: randomUUID(), executionMode: this.real ? 'codex' : 'mock', input, status: 'running', startedAt: new Date().toISOString(),
      finishedAt: null, result: null,
    };
    this.activeId = run.runId;
    try {
      this.store.save(run);
    } catch {
      this.activeId = null;
      throw new ApiError(503, 'Run storage unavailable');
    }
    this.controller = new AbortController();
    this.pending = new Promise(resolve => setImmediate(resolve)).then(() => this.complete(run));
    return { run, created: true };
  }

  shutdown() {
    this.stopping = true;
    this.controller?.abort();
    return this.pending;
  }

  async complete(run) {
    const controller = this.controller;
    let timer;
    let result;
    try {
      controller.signal.throwIfAborted();
      timer = setTimeout(() => controller.abort(), this.timeoutMs);
      const execution = this.execute(run.input, controller.signal);
      // The real executor settles only after its process group is gone or cleanup fails closed.
      const output = this.real ? await execution : await Promise.race([execution, new Promise((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(new Error('Cancelled')), { once: true });
      })]);
      controller.signal.throwIfAborted();
      if (!['done', 'question', 'stuck'].includes(output?.type) ||
          typeof output.summary !== 'string' || !output.summary.trim()) {
        throw new Error('Invalid executor result');
      }
      result = { type: output.type, summary: output.summary };
      if (this.git && output.type === 'done') Object.assign(result, {branchName: output.branchName, commitSha: output.commitSha});
    } catch (error) {
      let summary = 'Execution failed.';
      if (controller.signal.aborted) summary = this.stopping ? 'Runner shut down.' : 'Execution timed out.';
      if (error instanceof TerminationUnconfirmed) {
        this.reviewRequired = true;
        summary = 'Process termination unconfirmed. Operator review required.';
      }
      result = { type: 'stuck', summary };
    } finally {
      clearTimeout(timer);
    }
    try {
      const record = finished(run, result);
      if (this.real && this.reviewRequired) record.requiresOperatorReview = true;
      this.store.save(record);
      if (!record.requiresOperatorReview) this.activeId = null;
    } catch {
      // Keep the reservation until restart can recover the last durable state.
      this.storageFailed = true;
      console.error('Could not persist the run result. Check storage and restart the runner.');
    }
  }
}
