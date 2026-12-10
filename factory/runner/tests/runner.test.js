import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readFile, readdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { fork } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';

const token = 'synthetic-test-token';
const sample = {
  requestId: 'attempt-1', issueNumber: 42, issueTitle: 'Synthetic task',
  issueUrl: 'https://github.com/EliasBWGarcia/fretboard-trainer/issues/42',
  specificationRevision: 1, specificationCommentId: 101, specification: 'Render a sample.',
  branchName: 'issue-42', status: 'Building',
};
const done = { type: 'done', summary: 'Test executor completed.' };

async function configFor(t, overrides) {
  const dataDir = await mkdtemp(join(tmpdir(), 'runner-test-'));
  t.after(() => rm(dataDir, { recursive: true, force: true }));
  return { ...readConfig({ RUNNER_API_TOKEN: token, RUNNER_EXECUTION_MODE: 'mock' }), dataDir, ...overrides };
}

function client(port) {
  const url = 'http://127.0.0.1:' + port;
  return {
    get: (path, authorization = 'Bearer ' + token) => fetch(url + path, { headers: { authorization } }),
    post: (body, authorization = 'Bearer ' + token) => fetch(url + '/runs', {
      method: 'POST', headers: { authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  };
}

async function serve(t, config, execute) {
  const server = createApp(config, execute).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return client(server.address().port);
}

async function waitForResult(api, runId) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    const response = await api.get('/runs/' + runId);
    assert.equal(response.status, 200);
    const run = await response.json();
    if (run.status === 'finished') return run;
    await delay(20);
  }
  assert.fail('Timed out waiting for finished state');
}

test('configuration defaults to local, disabled execution and rejects invalid settings', () => {
  const config = readConfig({ RUNNER_API_TOKEN: token });
  assert.equal(config.port, 3001);
  assert.equal(config.host, '127.0.0.1');
  assert.equal(config.executionMode, 'disabled');
  assert.equal(config.timeoutMs, 1800000);
  assert.equal(config.dataDir, new URL('../runtime/runs', import.meta.url).pathname);
  for (const settings of [{ RUNNER_API_TOKEN: ' ' }, { RUNNER_EXECUTION_MODE: 'codex' },
    { RUNNER_PORT: '70000' }, { RUNNER_TIMEOUT_MS: '-1' }]) {
    assert.throws(() => readConfig({ RUNNER_API_TOKEN: token, ...settings }));
  }
  assert.throws(() => readConfig({}));
});

test('public health is minimal and both run endpoints require a valid Bearer token', async t => {
  const api = await serve(t, await configFor(t));
  const health = await api.get('/health', '');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok', executionEnabled: true });
  for (const auth of ['', 'Bearer wrong', 'Basic ' + token]) {
    for (const response of [await api.post(sample, auth), await api.get('/runs/' + randomUUID(), auth)]) {
      assert.equal(response.status, 401);
      assert.equal(response.headers.get('www-authenticate'), 'Bearer');
      assert.deepEqual(await response.json(), { error: 'Bearer authentication required' });
    }
  }
});

test('accepts a durable run immediately, polls running, then returns the simulated result', async t => {
  const config = await configFor(t);
  const api = await serve(t, config);
  const response = await api.post(sample);
  assert.equal(response.status, 202);
  const accepted = await response.json();
  assert.deepEqual(accepted, { runId: accepted.runId, issueNumber: 42, status: 'running' });
  assert.equal(response.headers.get('location'), '/runs/' + accepted.runId);
  const file = join(config.dataDir, accepted.runId + '.json');
  const current = await (await api.get('/runs/' + accepted.runId)).json();
  assert.deepEqual(current, JSON.parse(await readFile(file, 'utf8')));
  assert.equal(current.status, 'running');
  assert.equal(current.result, null);
  const finished = await waitForResult(api, accepted.runId);
  assert.deepEqual(finished.result, { type: 'done', summary: 'Mock execution completed. No code was changed.' });
  assert.deepEqual(finished.input, sample);
  assert.ok(Date.parse(finished.finishedAt) >= Date.parse(finished.startedAt));
  const stored = await readFile(file, 'utf8');
  assert.ok(!stored.includes(token));
  assert.deepEqual(JSON.parse(stored), finished);
});

test('rejects invalid handoffs, unknown fields and unsafe identifiers', async t => {
  const config = await configFor(t);
  const api = await serve(t, config);
  for (const body of [null, [], {}, ...[
    { requestId: ' ' }, { issueNumber: 0 }, { issueNumber: '42' }, { issueTitle: '' },
    { issueUrl: 'https://example.com/issues/42' }, { issueUrl: sample.issueUrl + '0' },
    { specificationRevision: 1.5 }, { specificationCommentId: -1 }, { specification: ' ' },
    { branchName: 'main' }, { status: 'Approved' }, { command: 'anything' },
    { workspace: '/tmp/work' }, { repositoryUrl: 'https://example.com' }, { apiToken: 'value' },
  ].map(change => ({ ...sample, ...change }))]) {
    assert.equal((await api.post(body)).status, 400);
  }
  for (const id of [randomUUID(), '..%2Fprivate', 'invalid']) {
    assert.equal((await api.get('/runs/' + id)).status, 404);
  }
  assert.deepEqual(await readdir(config.dataDir), []);
});

test('competing starts reserve one slot and duplicates replay before the busy check', async t => {
  const config = await configFor(t);
  const gate = Promise.withResolvers();
  let calls = 0;
  const api = await serve(t, config, () => { calls++; return gate.promise; });
  const attempts = [sample, { ...sample, requestId: 'attempt-2' }];
  const responses = await Promise.all(attempts.map(body => api.post(body)));
  assert.deepEqual(responses.map(r => r.status).sort(), [202, 409]);
  const index = responses.findIndex(r => r.status === 202);
  const input = attempts[index];
  const { runId } = await responses[index].json();
  const replay = await api.post(Object.fromEntries(Object.entries(input).reverse()));
  assert.equal(replay.status, 200);
  assert.equal((await replay.json()).runId, runId);
  assert.equal((await api.post({ ...input, issueTitle: 'Different' })).status, 409);
  gate.resolve(done);
  await waitForResult(api, runId);
  assert.equal(calls, 1);
  assert.deepEqual(await readdir(config.dataDir), [runId + '.json']);
  const next = await api.post(attempts[1 - index]);
  assert.equal(next.status, 202);
  await waitForResult(api, (await next.json()).runId);
  assert.equal(calls, 2);
});

test('concurrent identical attempts start only one executor', async t => {
  let calls = 0;
  const api = await serve(t, await configFor(t), () => { calls++; return done; });
  const [a, b] = await Promise.all([api.post(sample), api.post(sample)]);
  assert.deepEqual([a.status, b.status].sort(), [200, 202]);
  const { runId } = await a.json();
  assert.equal((await b.json()).runId, runId);
  await waitForResult(api, runId);
  assert.equal(calls, 1);
});

test('disabled mode rejects new runs and reports its mode', async t => {
  const config = await configFor(t, { executionMode: 'disabled' });
  const api = await serve(t, config);
  assert.equal((await (await api.get('/health')).json()).executionEnabled, false);
  assert.equal((await api.post(sample)).status, 503);
  assert.deepEqual(await readdir(config.dataDir), []);
});

test('initial write failure does not accept or execute and the reservation is released', async t => {
  const config = await configFor(t);
  let calls = 0;
  const api = await serve(t, config, () => { calls++; return done; });
  const moved = config.dataDir + '-moved';
  await rename(config.dataDir, moved);
  try {
    assert.equal((await api.post(sample)).status, 503);
    assert.equal(calls, 0);
  } finally {
    await rename(moved, config.dataDir);
  }
  const retry = await api.post(sample);
  assert.equal(retry.status, 202);
  await waitForResult(api, (await retry.json()).runId);
});

test('executor failure produces a generic stuck result and omits error details', async t => {
  const api = await serve(t, await configFor(t), async () => { throw new Error(token); });
  const { runId } = await (await api.post(sample)).json();
  assert.deepEqual((await waitForResult(api, runId)).result, { type: 'stuck', summary: 'Execution failed.' });
});

test('configured timeout aborts execution and ignores a late completion', async t => {
  const gate = Promise.withResolvers();
  let signal;
  const api = await serve(t, await configFor(t, { timeoutMs: 30 }), (_, value) => {
    signal = value;
    return gate.promise;
  });
  const { runId } = await (await api.post(sample)).json();
  const run = await waitForResult(api, runId);
  assert.equal(signal.aborted, true);
  assert.deepEqual(run.result, { type: 'stuck', summary: 'Execution timed out.' });
  gate.resolve(done);
  assert.deepEqual(await (await api.get('/runs/' + runId)).json(), run);
});

test('completed results survive restart and replay even with execution disabled', async t => {
  const config = await configFor(t);
  const question = { type: 'question', summary: 'Which tuning?' };
  const server = createApp(config, () => question).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const first = client(server.address().port);
  const { status, ...input } = sample;
  let run;
  try {
    const { runId } = await (await first.post(input)).json();
    run = await waitForResult(first, runId);
    assert.deepEqual(run.result, question);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
  const restarted = await serve(t, { ...config, executionMode: 'disabled' });
  assert.deepEqual(await (await restarted.get('/runs/' + run.runId)).json(), run);
  const replay = await restarted.post(input);
  assert.equal(replay.status, 200);
  assert.deepEqual(await replay.json(), { runId: run.runId, issueNumber: 42, status: 'finished' });
  assert.equal((await restarted.post({ ...input, specificationRevision: 2 })).status, 409);
});

test('restart after process termination persists interrupted as stuck without retrying', async t => {
  const config = await configFor(t);
  const script = `
    import { createApp } from './src/app.js';
    const app = createApp(JSON.parse(process.argv[1]), () => new Promise(() => {}));
    const server = app.listen(0, '127.0.0.1', () => process.send(server.address().port));
  `;
  const child = fork('--eval', [script, JSON.stringify(config)], {
    cwd: new URL('../', import.meta.url), execArgv: ['--input-type=module'],
    stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
    env: { NODE_ENV: 'test' },
  });
  const exited = once(child, 'exit');
  let runId;
  try {
    const [port] = await Promise.race([once(child, 'message'), exited.then(() => { throw new Error('Child exited'); })]);
    const accepted = await client(port).post(sample);
    assert.equal(accepted.status, 202);
    runId = (await accepted.json()).runId;
  } finally {
    child.kill('SIGKILL');
    await exited;
  }
  const restarted = await serve(t, config, () => assert.fail('Unexpected retry'));
  const recovered = await waitForResult(restarted, runId);
  assert.deepEqual(recovered.result, { type: 'stuck', summary: 'Execution was interrupted by a runner restart.' });
  assert.deepEqual(JSON.parse(await readFile(join(config.dataDir, runId + '.json'), 'utf8')), recovered);
  assert.equal((await restarted.post(sample)).status, 200);
  assert.deepEqual(await readdir(config.dataDir), [runId + '.json']);
});

test('failed final persistence keeps the slot reserved until recovery', async t => {
  const config = await configFor(t);
  const gate = Promise.withResolvers();
  const api = await serve(t, config, () => gate.promise);
  const { runId } = await (await api.post(sample)).json();
  const moved = config.dataDir + '-moved';
  await rename(config.dataDir, moved);
  try {
    gate.resolve(done);
    // Let the promise continuation attempt the final write before restoring storage.
    await new Promise(resolve => setImmediate(resolve));
    assert.equal((await api.get('/runs/' + runId)).status, 503);
    assert.equal((await api.post({ ...sample, requestId: 'other' })).status, 503);
    assert.equal(JSON.parse(await readFile(join(moved, runId + '.json'), 'utf8')).status, 'running');
  } finally {
    await rename(moved, config.dataDir);
  }
});
