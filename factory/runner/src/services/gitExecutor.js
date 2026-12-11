import { spawn } from 'node:child_process';
import { mkdir, lstat, readFile, readdir, realpath, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createCodexExecutor, pinChild, confirmExit, TerminationUnconfirmed } from './codexExecutor.js';

const repository = 'https://github.com/EliasBWGarcia/fretboard-trainer.git';
const askpass = fileURLToPath(new URL('./github-askpass.sh', import.meta.url));
const stuck = summary => ({type:'stuck', summary});

// Reuse the runner's macOS termination confirmation for Git and its transport helpers.
async function git(meta, work, signal, args, token) {
  signal.throwIfAborted();
  const auth = token && ['fetch', 'push'].includes(args[0])
    ? {GIT_ASKPASS:askpass, RUNNER_GITHUB_TOKEN:token} : {};
  const child = spawn('/usr/bin/git', ['--git-dir', meta, '--work-tree', work,
    '-c', 'core.hooksPath=/dev/null', '-c', 'credential.helper=', '-c', 'credential.useHttpPath=true',
    '-c', 'user.name=Software Factory', '-c', 'user.email=factory@localhost',
    '--literal-pathspecs', ...args], {cwd:work, detached:true, shell:false, stdio:['ignore','pipe','ignore'],
    env:{...auth, HOME:homedir(), PATH:'/usr/bin:/bin', GIT_CONFIG_GLOBAL:'/dev/null', GIT_CONFIG_NOSYSTEM:'1',
      GIT_TERMINAL_PROMPT:'0', GIT_ALLOW_PROTOCOL:'https:file', GIT_ATTR_NOSYSTEM:'1'}});
  const identity = child.pid && pinChild(child.pid);
  let output = '';
  const limit = AbortSignal.any([signal, AbortSignal.timeout(60000)]);
  const stop = Promise.withResolvers();
  const abort = () => stop.reject(new Error('Git cancelled'));
  limit.addEventListener('abort', abort, {once:true});
  child.stdout.setEncoding('utf8').on('data', chunk => {
    if (output.length < 2**20) output += chunk;
    if (output.length >= 2**20) abort();
  });
  const closed = new Promise((resolve,reject) => {
    child.once('error',reject);
    child.once('close',resolve);
  });
  try {
    const code = await Promise.race([closed, stop.promise]);
    if (code !== 0) throw new Error('Git operation failed');
    return output;
  } finally {
    limit.removeEventListener('abort',abort);
    if (child.pid) await confirmExit(child, identity, limit.aborted);
  }
}

async function safeFile(work, path) {
  if (!/^fretboard-trainer\/(?:[\w-]+\/)*[\w-][\w.-]*\.(?:js|jsx|css|html|json|md)$/.test(path) ||
      /(?:^|\/)(?:node_modules|dist|coverage|runtime|tmp|logs)(?:\/|$)|auth\.json|credential|secret|token/i.test(path)) return false;
  const file = join(work,path);
  try {
    const stat = await lstat(file);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 2**20 || await realpath(file) !== file) return false;
    const content = await readFile(file,'utf8');
    return !content.includes('\0') && !/-----BEGIN [^-]*PRIVATE KEY-----|github_pat_|gh[pousr]_[\w]{20,}|sk-[\w-]{20,}|(?:password|api[_-]?key|token)["']?\s*[:=]\s*["'][^"']{8,}/i.test(content);
  } catch (e) { if (e.code === 'ENOENT') return true; throw e; }
}

export function createGitExecutor(config, agent, remote = repository) {
  if (!agent) createCodexExecutor(config); // Keep the startup isolation and MCP preflight.
  return async (input, signal) => {
    if (!Number.isSafeInteger(input.issueNumber) || input.issueNumber < 1) return stuck('Invalid issue number.');
    const branchName = 'issue-' + input.issueNumber;
    const work = join(config.workspace,branchName);
    const meta = join(config.dataDir,branchName);
    const lock = join(meta,'inspect-before-resume');
    const run = (...args) => git(meta,work,signal,args,config.githubToken);
    let stage = 'prepare branch';
    try {
      // Only initialize a fresh pair. An incomplete pair needs operator inspection.
      const fresh = !(await readdir(config.dataDir)).includes(branchName);
      if (fresh) {
        await mkdir(work,{mode:0o700});
        await mkdir(meta,{mode:0o700});
        await run('init','--initial-branch='+branchName);
      }
      if (await realpath(work) !== work || await realpath(meta) !== meta ||
          (await readdir(meta)).includes('inspect-before-resume')) return stuck('Inspect the retained issue checkout before resuming.');
      if ((await run('symbolic-ref','HEAD')).trim() !== 'refs/heads/'+branchName) return stuck('Unexpected local issue branch.');
      await run('fetch','--prune','--no-tags',remote,'+refs/heads/*:refs/remotes/origin/*');
      const refs = (await run('for-each-ref','--format=%(refname)','refs/remotes/origin')).trim().split('\n');
      const target = 'refs/remotes/origin/'+branchName;
      if (fresh) await run('checkout','--no-overwrite-ignore','-B',branchName,refs.includes(target) ? target : 'refs/remotes/origin/main');
      else if (refs.includes(target) && (await run('rev-parse','HEAD')) !== (await run('rev-parse',target))) {
        if (await run('status','--porcelain')) return stuck('Remote branch changed with local work pending.');
        await run('merge-base','--is-ancestor','HEAD',target);
        await run('checkout','--no-overwrite-ignore','-B',branchName,target);
      }
      await run('rev-parse','--verify','HEAD^{commit}');
      stage = 'execute task';
      const execute = agent ?? createCodexExecutor({...config, workspace:work, workspaceRoot:config.workspace});
      const result = await execute(input,signal,work);
      if (result.type !== 'done') return result;
      stage = 'inspect changes';
      const status = (await run('status','--porcelain=v1','-z','--no-renames','--untracked-files=all')).split('\0').filter(Boolean);
      if (!status.length) return stuck('No application changes to publish.');
      const paths = [];
      for (const row of status) {
        const path = row.slice(3);
        if (![' M',' D','??'].includes(row.slice(0,2)) || !await safeFile(work,path)) return stuck('Unexpected changes. Inspect the retained issue checkout.');
        paths.push(path);
      }
      stage = 'commit and push';
      await writeFile(lock,'Inspect local and remote refs before removing this marker.\n',{flag:'wx',mode:0o600});
      await run('add','--',...paths);
      await run('commit','-m',`Implement #${input.issueNumber}: ${input.issueTitle.slice(0,120)}`);
      const commitSha = (await run('rev-parse','HEAD')).trim();
      await run('push',remote,`HEAD:refs/heads/${branchName}`);
      await unlink(lock);
      return {type:'done',summary:result.summary,branchName,commitSha};
    } catch (error) {
      if (error instanceof TerminationUnconfirmed) throw error;
      return stuck(`Could not ${stage}. Inspect the retained issue checkout.`);
    }
  };
}
