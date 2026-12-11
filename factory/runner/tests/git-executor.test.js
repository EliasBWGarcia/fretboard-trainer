import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGitExecutor } from '../src/services/gitExecutor.js';

function setup(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(),'runner-git-')));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const config = {workspace:join(root,'work'),dataDir:join(root,'runs')};
  const seed = join(root,'seed');
  const remote = join(root,'remote.git');
  for (const dir of [seed,config.workspace,config.dataDir]) mkdirSync(dir);
  const git = (...args) => execFileSync('/usr/bin/git',['-c','user.name=Test','-c','user.email=test@localhost',
    '-c','core.hooksPath=/dev/null',...args],{cwd:seed,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
  git('init','-b','main');
  mkdirSync(join(seed,'fretboard-trainer'));
  writeFileSync(join(seed,'fretboard-trainer','a.js'),'original');
  git('add','.'); git('commit','-m','seed');
  git('clone','--bare',seed,remote);
  const execute = agent => createGitExecutor(config,agent,remote)(
    {issueNumber:7,issueTitle:'Application task'},new AbortController().signal);
  return {seed,remote,git,execute};
}

test('new issue preserves question work, then commits and pushes the actual SHA',async t => {
  const {git,remote,execute} = setup(t);
  const q = await execute(async (input,signal,work) => {
    writeFileSync(join(work,'fretboard-trainer/a.js'),'partial');
    return {type:'question',summary:'Which note?'};
  });
  assert.equal(q.summary,'Which note?');
  assert.equal(git('--git-dir',remote,'branch','--list','issue-7'),'');
  const done = await execute(async (input,signal,work) => {
    assert.equal(readFileSync(join(work,'fretboard-trainer/a.js'),'utf8'),'partial');
    return {type:'done',summary:'Answered'};
  });
  assert.equal(done.type,'done',done.summary);
  assert.equal(done.branchName,'issue-7');
  assert.equal(done.commitSha,git('--git-dir',remote,'rev-parse','issue-7'));
  assert.equal(git('--git-dir',remote,'show','issue-7:fretboard-trainer/a.js'),'partial');
});

test('existing remote issue is resumed and unsuccessful work stays local',async t => {
  const {git,seed,remote,execute} = setup(t);
  git('checkout','-b','issue-7');
  writeFileSync(join(seed,'fretboard-trainer/a.js'),'remote issue');
  git('commit','-am','existing issue'); git('push',remote,'issue-7');
  const initial = git('rev-parse','HEAD');
  const result = await execute(async (input,signal,work) => {
    assert.equal(readFileSync(join(work,'fretboard-trainer/a.js'),'utf8'),'remote issue');
    writeFileSync(join(work,'outside.md'),'unfinished');
    return {type:'stuck',summary:'Need inspection'};
  });
  assert.equal(result.summary,'Need inspection');
  assert.equal((await execute(async () => ({type:'done',summary:'done'}))).type,'stuck');
  assert.equal(git('--git-dir',remote,'rev-parse','issue-7'),initial);
});

test('concurrent remote work rejects push and leaves the local commit for inspection',async t => {
  const {git,seed,remote,execute} = setup(t);
  const failed = await execute(async (input,signal,work) => {
    git('switch','-c','issue-7');
    writeFileSync(join(seed,'remote.md'),'independent');
    git('add','remote.md');
    git('commit','-m','independent remote work');
    git('push',remote,'issue-7');
    writeFileSync(join(work,'fretboard-trainer/a.js'),'local implementation');
    return {type:'done',summary:'Implemented'};
  });
  assert.equal(failed.type,'stuck');
  assert.match(failed.summary,/commit and push/);
  const blocked = await execute(() => assert.fail('ambiguous push must stay blocked'));
  assert.match(blocked.summary,/Inspect the retained issue checkout/);
  assert.equal(git('--git-dir',remote,'rev-parse','issue-7'),git('rev-parse','HEAD'));
});
