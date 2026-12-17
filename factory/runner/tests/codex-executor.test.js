import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { readConfig } from '../src/config.js';
import { RunStore } from '../src/services/runStore.js';
import { RunService } from '../src/services/runService.js';
import { createCodexExecutor, TerminationUnconfirmed } from '../src/services/codexExecutor.js';

const fixture = `#!${process.execPath}
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const args = process.argv.slice(2);
if (args.includes('mcp')) {
  console.log(fs.existsSync('mcp-enabled') ? '[{}]' : '[]');
  process.exit(0);
}
const prompt = fs.readFileSync(0, 'utf8');
const task = JSON.parse(prompt.trim().split('\\n').at(-1));
fs.writeFileSync('observed', JSON.stringify({args, keys:Object.keys(process.env), prompt, cwd:process.cwd()}));
const output = args[args.indexOf('--output-last-message') + 1];
const write = type => fs.writeFileSync(output, JSON.stringify({type, summary:'fixture response'}));
switch (task.issueTitle) {
  case 'install bundled skills':
    fs.cpSync(require('node:path').join(__dirname, 'bundle', 'skills'), process.env.CODEX_HOME+'/skills', {recursive:true});
    write('done');
    break;
  case 'missing': break;
  case 'malformed': fs.writeFileSync(output, '{'); break;
  case 'nonzero': write('done'); process.exitCode = 1; break;
  case 'separate groups':
    process.on('SIGTERM', () => fs.writeFileSync('terminating', 'yes'));
    const host = spawn(process.execPath, ['-e', 'process.on("SIGTERM",()=>{});setTimeout(()=>{},120000)'], {detached:true,stdio:'ignore'});
    const sleep = spawn('/bin/sleep', ['120'], {detached:true,stdio:'ignore'});
    fs.writeFileSync('pids', JSON.stringify([process.pid,host.pid,sleep.pid]));
    setTimeout(() => {}, 120000);
    break;
  case 'tree':
    process.on('SIGTERM', () => { write('done'); fs.writeFileSync('terminating', 'yes'); });
    const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 60000)'], {stdio:'ignore', detached:false});
    fs.writeFileSync('pids', JSON.stringify([process.pid, child.pid]));
    setInterval(() => {}, 60000);
    break;
  default: write(task.issueTitle);
}
`;

function setup(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'runner-cli-')));
  t.after(() => rmSync(root, {recursive:true, force:true}));
  for (const dir of ['work', 'auth', 'runs']) mkdirSync(join(root, dir), { mode: 0o700 });
  const executable = join(root, 'fixture.cjs');
  writeFileSync(executable, fixture, { mode: 0o700 });
  const env = { RUNNER_EXECUTION_MODE:'codex', RUNNER_API_TOKEN:'synthetic-only',
    RUNNER_DATA_DIR:join(root,'runs'), RUNNER_WORKSPACE:join(root,'work'),
    RUNNER_CODEX_HOME:join(root,'auth'), RUNNER_CODEX_BIN:executable };
  return {root, env, config:readConfig(env)};
}

const input = {requestId:'one', issueNumber:42, specification:'Use "quotes" and $(touch unwanted) literally.'};

test('CLI receives isolated environment, separate argv and stdin; only schema-shaped final messages succeed', async t => {
  const {config} = setup(t);
  const service = new RunService(new RunStore(config.dataDir), config);
  for (const title of ['done','question','stuck','missing','malformed','unsupported','nonzero']) {
    const {run} = service.start({...input, requestId:title, issueTitle:title});
    await service.pending;
    const valid = ['done','question','stuck'].includes(title);
    const result = service.get(run.runId).result;
    assert.equal(result.type, valid ? title : 'stuck');
    if (valid) assert.equal(result.summary, 'fixture response');
    else assert.match(result.summary, /exited unsuccessfully|valid structured result/);
  }
  const obs = JSON.parse(readFileSync(join(config.workspace,'observed')));
  assert.equal(obs.cwd,config.workspace);
  assert.deepEqual(obs.keys.filter(key => key !== '__CF_USER_TEXT_ENCODING').sort(), ['CODEX_HOME','HOME','LANG','PATH','SHELL']);
  assert.ok(obs.args.includes('--output-schema') && obs.args.includes('--ignore-user-config'));
  assert.ok(obs.args.includes('approval_policy="never"'));
  assert.equal(obs.args.at(-1), '-');
  assert.ok(!obs.args.includes(input.specification));
  assert.equal(JSON.parse(obs.prompt.trim().split('\n').at(-1)).specification,input.specification);
  rmSync(config.executable);
  const {run} = service.start({...input,issueTitle:'spawn failure'});
  await service.pending;
  assert.equal(service.get(run.runId).result.type,'stuck');
});

test('rejects unsafe and symlinked directory overlap and unexpected MCP configuration', t => {
  const {root, config, env} = setup(t);
  const alias = join(root,'alias');
  symlinkSync(config.home, alias);
  for (const workspace of [alias, root, config.dataDir, process.cwd(), realpathSync('../..')]) {
    assert.throws(() => readConfig({...env, RUNNER_WORKSPACE:workspace}));
  }
  writeFileSync(join(config.workspace,'mcp-enabled'),'');
  assert.throws(() => createCodexExecutor(config));
  rmSync(join(config.workspace,'mcp-enabled'));
  writeFileSync(join(config.home,'config.toml'),'');
  assert.throws(() => createCodexExecutor(config));
});

async function waitFile(path) {
  for (let i=0; i<250; i++) {
    try { return readFileSync(path,'utf8'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    await delay(10);
  }
  assert.fail('Timed out waiting for fixture');
}

test('timeout holds slot through TERM and KILL, reaps group and discards late done', async t => {
  const {config} = setup(t);
  config.timeoutMs = 800;
  const service = new RunService(new RunStore(config.dataDir),config);
  const {run} = service.start({...input,issueTitle:'tree'});
  const pids = JSON.parse(await waitFile(join(config.workspace,'pids')));
  await waitFile(join(config.workspace,'terminating'));
  assert.throws(() => service.start({...input,requestId:'two'}), {status:409});
  assert.equal(service.get(run.runId).status,'running');
  await service.pending;
  for (const pid of [...pids, -pids[0]]) assert.throws(() => process.kill(pid,0), {code:'ESRCH'});
  assert.equal(JSON.parse(readFileSync(join(config.dataDir,run.runId+'.json'))).result.summary,'Execution timed out.');
  service.start({...input,requestId:'two',issueTitle:'done'});
  await service.pending;
});

test('unconfirmed termination and interrupted real runs block future real starts across restarts', async t => {
  const {config} = setup(t);
  const store = new RunStore(config.dataDir);
  const service = new RunService(store,config,async () => { throw new TerminationUnconfirmed(); });
  const {run} = service.start(input);
  await service.pending;
  assert.ok(service.get(run.runId).requiresOperatorReview);
  assert.throws(() => service.start({...input,requestId:'two'}), {status:503});
  const blocked = new RunService(new RunStore(config.dataDir),config);
  assert.throws(() => blocked.start({...input,requestId:'two'}), {status:503});
  // Simulate the last durable state immediately before abrupt process termination.
  store.save(run);
  new RunService(new RunStore(config.dataDir), {...config,executionMode:'disabled'});
  const restarted = new RunService(new RunStore(config.dataDir),config);
  assert.equal(restarted.get(run.runId).result.type,'stuck');
  assert.throws(() => restarted.start({...input,requestId:'two'}), {status:503});
});

test('timeout terminates two observed child group leaders before saving and releasing', async t => {
  const {config} = setup(t);
  config.timeoutMs = 1200;
  const store = new RunStore(config.dataDir);
  const service = new RunService(store, config);
  const {run} = service.start({...input,issueTitle:'separate groups'});
  const pids = JSON.parse(await waitFile(join(config.workspace,'pids')));
  const table = spawnSync('/bin/ps', ['-axo','pid=,ppid=,pgid='], {encoding:'utf8'}).stdout;
  const rows = table.trim().split('\n').map(line => line.trim().split(/\s+/).map(Number));
  for (const pid of pids.slice(1)) assert.ok(rows.some(([p,parent,g]) => p === pid && parent === pids[0] && g === pid));
  await waitFile(join(config.workspace,'terminating'));
  assert.throws(() => service.start({...input,requestId:'early'}), {status:409});
  await service.pending;
  for (const pid of pids) for (const target of [pid,-pid]) assert.throws(() => process.kill(target,0), {code:'ESRCH'});
  const record = new RunStore(config.dataDir).byId.get(run.runId);
  assert.equal(record.result.summary, 'Execution timed out.');
  assert.ok(!record.requiresOperatorReview);
  service.start({...input,requestId:'next',issueTitle:'done'});
  await service.pending;
});

test('completed Codex run survives restart with the installed CLI system skills', {
  skip: !existsSync('/opt/homebrew/bin/codex') && 'requires the M2.3 Homebrew Codex CLI',
}, async t => {
  const { root, config, env } = setup(t);
  const bundle = join(root, 'bundle');
  mkdirSync(bundle, { mode: 0o700 });
  // Initialize the bundled skills offline, using a fresh home and no model session.
  const cli = spawnSync('/opt/homebrew/bin/codex', ['--no-daemon', 'app-server'], {
    cwd: config.workspace,
    env: { HOME: bundle, CODEX_HOME: bundle, PATH: '/usr/bin:/bin:/opt/homebrew/bin' },
    input: JSON.stringify({ id: 1, method: 'initialize', params: { clientInfo: { name: 'fixture', version: '1' } } }) + '\n',
    timeout: 5000,
  });
  assert.equal(cli.status, 0);
  const first = new RunService(new RunStore(config.dataDir), config);
  const request = { ...input, issueTitle: 'install bundled skills' };
  const { run } = first.start(request);
  await first.pending;
  await first.shutdown();
  const completed = first.get(run.runId);
  assert.equal(completed.status, 'finished');
  assert.equal(completed.result.type, 'done');
  const record = join(config.dataDir, run.runId + '.json');
  const bytes = readFileSync(record);
  const restarted = new RunService(new RunStore(config.dataDir), readConfig({ ...env, RUNNER_TIMEOUT_MS: '60000' }));
  assert.deepEqual(restarted.start(request), { created: false, run: completed });
  const next = restarted.start({ ...request, requestId: 'two', issueTitle: 'done' });
  await restarted.pending;
  assert.equal(restarted.get(next.run.runId).result.type, 'done');
  assert.deepEqual(readFileSync(record), bytes);

  const skills = join(config.home, 'skills');
  for (const dir of [skills, join(skills, '.system')]) {
    const extra = join(dir, 'custom');
    mkdirSync(extra);
    assert.throws(() => createCodexExecutor(config), /Codex home failed validation/);
    rmSync(extra, { recursive: true });
    symlinkSync(join(root, 'missing'), extra);
    assert.throws(() => createCodexExecutor(config), /Codex home failed validation/);
    rmSync(extra);
  }
  writeFileSync(join(skills, '.system', 'imagegen', 'SKILL.md'), 'modified');
  const server = spawnSync(process.execPath, ['src/server.js'], { env, encoding: 'utf8', timeout: 3000 });
  assert.equal(server.status, 1);
  assert.equal(server.stderr.trim(), 'Dedicated Codex home failed validation.');
});

test('installed CLI passes runner preflight and rejects bundle tampering before the next run', {
  skip: !existsSync('/opt/homebrew/bin/codex') && 'requires the Homebrew Codex CLI',
}, async t => {
  const { config } = setup(t);
  config.executable = '/opt/homebrew/bin/codex';
  // No credentials or model session: materialize the installed CLI's own bundle.
  const cli = spawnSync(config.executable, ['--no-daemon', 'app-server'], {
    cwd: config.workspace,
    env: { HOME: config.home, CODEX_HOME: config.home, PATH: '/usr/bin:/bin:/opt/homebrew/bin' },
    input: JSON.stringify({ id: 1, method: 'initialize', params: { clientInfo: { name: 'fixture', version: '1' } } }) + '\n',
    timeout: 5000,
  });
  assert.equal(cli.status, 0);
  const skill = join(config.home, 'skills', '.system', 'imagegen', 'SKILL.md');
  const original = readFileSync(skill);
  // This uses the real CLI and production arguments to verify an empty MCP list.
  const execute = createCodexExecutor(config);
  assert.equal(typeof createCodexExecutor(config), 'function');

  writeFileSync(skill, 'modified');
  // An aborted signal also prevents a model call if validation ever regresses.
  await assert.rejects(execute(input, AbortSignal.abort()), /Codex home failed validation/);
  writeFileSync(skill, original);

  const retained = join(config.workspace, 'retained-skill');
  renameSync(skill, retained);
  assert.throws(() => createCodexExecutor(config), /Codex home failed validation/);
  linkSync(retained, skill);
  assert.throws(() => createCodexExecutor(config), /Codex home failed validation/);
  rmSync(skill);
  renameSync(retained, skill);
  assert.equal(typeof createCodexExecutor(config), 'function');
});

test('an arbitrary system skills tree is never trusted on first startup', t => {
  const { config } = setup(t);
  const system = join(config.home, 'skills', '.system');
  mkdirSync(system, { recursive: true });
  writeFileSync(join(system, 'SKILL.md'), 'Unreviewed instructions');
  assert.throws(() => createCodexExecutor(config), /Codex home failed validation/);
});

test('cleanup refuses a live PID with a different process identity', async () => {
  const child = spawn('/bin/sleep', ['10'], { stdio: 'ignore' });
  const closed = once(child, 'close');
  try {
    const stop = spawnSync('/usr/bin/python3',
      ['-I', 'src/services/darwin_process.py', 'stop', String(child.pid), '0'], { timeout: 2000 });
    assert.equal(stop.status, 1);
    assert.match(stop.stderr.toString(), /tree unavailable/);
    process.kill(child.pid, 0);
  } finally {
    child.kill();
    await closed;
  }
});
