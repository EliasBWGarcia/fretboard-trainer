import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = JSON.parse(readFileSync(new URL('../workflows/m2-basic-b/pr-tracking.json', import.meta.url)));
const nodes = new Map(workflow.nodes.map(node => [node.name, node]));
const owner = { id: 179688334, type: 'User' };
const repo = 'EliasBWGarcia/fretboard-trainer';
const closedAt = '2026-12-11T15:12:17Z';
const page = body => ({ statusCode: 200, headers: {}, body });
const items = (...values) => values.map(json => ({ json }));
const issue = (overrides = {}) => ({
  number: 18, user: owner, state: 'closed', closed_at: closedAt, updated_at: closedAt,
  title: 'Controlled failure', html_url: `https://github.com/${repo}/issues/18`,
  labels: [{ name: 'Stuck' }, { name: 'Flagged' }, { name: 'integration-test' }], ...overrides,
});
const closed = (overrides = {}) => ({
  id: 200, event: 'closed', actor: owner, performed_via_github_app: null,
  created_at: closedAt, ...overrides,
});
const qa = { id: 100, event: 'labeled', label: { name: 'Your QA' }, created_at: '2026-12-11T14:00:00Z' };
const pull = (overrides = {}) => ({
  number: 17, state: 'closed', created_at: '2026-12-11T13:59:00Z', merged_at: '2026-12-11T15:00:00Z',
  html_url: `https://github.com/${repo}/pull/17`,
  head: { ref: 'issue-18', repo: { full_name: repo } },
  base: { ref: 'main', repo: { full_name: repo } }, ...overrides,
});

function reference(outputs) {
  return name => {
    assert.ok(outputs.has(name), `Node ${name} has not executed`);
    return {
      first: () => outputs.get(name)[0],
      all: () => outputs.get(name),
      itemMatching: index => outputs.get(name)[index],
    };
  };
}

function code(name, input, outputs) {
  const result = new Function('$input', '$', nodes.get(name).parameters.jsCode)(
    { first: () => input[0], all: () => input }, reference(outputs),
  );
  outputs.set(name, result);
  return result;
}

// Execute the exported Code nodes and IF routing, using synthetic REST responses.
// No GitHub writes, model calls, credentials or running n8n instance are needed.
function run({ issues = [issue()], events = [closed()], pulls = [], freshIssue,
  freshEvents = events, freshPulls = pulls, detail, issueResponse, eventResponse, labelResponse } = {}) {
  const outputs = new Map([
    ['Get Issues', items(page(issues))], ['Get Pull Requests', items(page(pulls))],
  ]);
  const candidates = code('Find Managed Issues', items(page(pulls)), outputs);
  const eventItems = candidates.map(() => ({ json: eventResponse ?? page(events) }));
  const selected = code('Select PR Transition', eventItems, outputs);
  const visited = [], writes = [];
  if (!selected.length) return { selected, visited, writes, result: [] };
  const currentIssue = freshIssue ?? issues.find(i => i.number === selected[0].json.issueNumber);
  const responses = {
    'Recheck Branch PRs': page(freshPulls),
    'Recheck Issue Events': page(freshEvents),
    'Get Current Issue': issueResponse ?? page(currentIssue),
  };
  if (detail) responses['Read Merged PR'] = detail;
  let name = workflow.connections['Select PR Transition'].main[0][0].node;
  let input = selected;
  while (name) {
    assert.ok(visited.length < 20, 'Unexpected workflow loop');
    visited.push(name);
    const node = nodes.get(name);
    let branch = 0;
    if (node.type === 'n8n-nodes-base.if') {
      const { leftValue, operator } = node.parameters.conditions.conditions[0];
      assert.equal(operator.type, 'boolean');
      assert.equal(operator.operation, 'true');
      const expression = leftValue.slice(3, -2);
      branch = new Function('$', `return (${expression});`)(reference(outputs)) === true ? 0 : 1;
      outputs.set(name, input);
    } else if (node.type === 'n8n-nodes-base.code') {
      input = code(name, input, outputs);
    } else {
      assert.equal(node.type, 'n8n-nodes-base.httpRequest');
      if (name === 'Set Issue Labels') {
        writes.push(input[0].json.labels);
        input = items(labelResponse ?? page(input[0].json.labels.map(name => ({ name }))));
      } else {
        assert.ok(responses[name], `Unexpected HTTP request: ${name}`);
        input = items(responses[name]);
      }
      outputs.set(name, input);
    }
    const next = workflow.connections[name]?.main[branch] ?? [];
    assert.ok(next.length <= 1, 'A transition must not execute both branches');
    name = next[0]?.node;
  }
  return { selected, visited, writes, result: input };
}

for (const state of ['Ideas', 'Refining', 'Ready for approval', 'Approved', 'Building', 'Waiting for you', 'Stuck', 'Your QA']) {
  test(`owner-closed ${state} issue becomes Done without a PR and preserves other labels`, () => {
    const result = run({ issues: [issue({ labels: [{ name: state }, { name: 'Flagged' }] })] });
    assert.deepEqual(result.writes, [['Done', 'Flagged']]);
    assert.equal(result.result[0].json.previousState, state);
    assert.equal(result.result[0].json.newState, 'Done');
    assert.match(result.result[0].json.reason, /closed by Elias; not proof of implementation/);
    assert.equal(result.result[0].json.pullRequestNumber, null);
    assert.ok(!result.visited.includes('Read Merged PR'));
  });
}

test('Done issues are idempotent and open Stuck issues remain pending', () => {
  for (const value of [issue({ labels: [{ name: 'Done' }] }), issue({ state: 'open', closed_at: null })]) {
    assert.deepEqual(run({ issues: [value] }).writes, []);
  }
});

test('foreign issues, PRs and ambiguous or absent factory labels are ignored', () => {
  for (const value of [
    issue({ user: { id: 42, type: 'User' } }), issue({ pull_request: {} }),
    issue({ labels: [{ name: 'Stuck' }, { name: 'Your QA' }] }), issue({ labels: [{ name: 'unrelated' }] }),
  ]) assert.deepEqual(run({ issues: [value] }).selected, []);
});

test('closure requires current human-owner evidence and a complete event list', () => {
  for (const events of [
    [], [closed({ actor: { id: 42, type: 'User' } })], [closed({ actor: { ...owner, type: 'Bot' } })],
    [closed({ performed_via_github_app: { id: 123 } })], [closed({ created_at: '2026-12-11T15:12:16Z' })],
    [closed({ id: null })], [closed(), closed({ id: 201, event: 'reopened' })],
  ]) assert.deepEqual(run({ events }).selected, []);
  assert.throws(() => run({ eventResponse: { ...page([closed()]), headers: { link: '<next>; rel="next"' } } }), /Incomplete/);
});

test('reclosed issue uses the latest closure, regardless of API ordering', () => {
  const result = run({ events: [closed(), closed({ id: 199, event: 'reopened' }), closed({ id: 198 })] });
  assert.equal(result.selected[0].json.closedEventId, 200);
  assert.equal(result.writes.length, 1);
});

test('only one eligible issue is selected, lowest issue number first', () => {
  const result = run({ issues: [issue({ number: 19 }), issue()] });
  assert.equal(result.selected.length, 1);
  assert.equal(result.selected[0].json.issueNumber, 18);
  assert.equal(result.writes.length, 1);
});

test('reopened, relabeled, reassigned or updated issues stop before label writes', () => {
  for (const freshIssue of [
    issue({ state: 'open', closed_at: null }), issue({ labels: [{ name: 'Approved' }] }),
    issue({ user: { id: 42 } }), issue({ updated_at: '2026-12-11T15:12:18Z' }),
  ]) assert.throws(() => run({ freshIssue }), /Issue changed/);
  assert.throws(() => run({ freshEvents: [closed({ id: 201 })] }), /Transition evidence changed/);
  assert.throws(() => run({ freshEvents: [] }), /Transition evidence changed/);
});

test('owner merge after QA still requires PR detail and reports implementation evidence', () => {
  for (const state of ['open', 'closed']) {
    const result = run({
      issues: [issue({ state, labels: [{ name: 'Your QA' }] })], events: [qa, closed()], pulls: [pull()],
      detail: page({ number: 17, merged: true, merged_by: owner }),
    });
    assert.deepEqual(result.writes, [['Done']]);
    assert.ok(result.visited.includes('Read Merged PR'));
    assert.equal(result.result[0].json.reason, 'Merged after human QA');
    assert.equal(result.result[0].json.pullRequestNumber, 17);
  }
});

test('open QA issues do not finish for unmerged, outdated, foreign or ambiguous PRs', () => {
  for (const pulls of [
    [], [pull({ merged_at: null })], [pull({ merged_at: qa.created_at })],
    [pull({ head: { ref: 'issue-99', repo: { full_name: repo } } })],
    [pull({ head: { ref: 'issue-18', repo: { full_name: 'someone/fork' } } })],
    [pull({ base: { ref: 'other', repo: { full_name: repo } } })],
    [pull(), pull({ number: 99 })], [pull(), pull({ number: 99, state: 'open', merged_at: null })],
  ]) assert.deepEqual(run({ issues: [issue({ state: 'open', closed_at: null, labels: [{ name: 'Your QA' }] })], events: [qa], pulls }).writes, []);
});

test('merge by another user or failed/mismatched PR detail stops before label writes', () => {
  for (const detail of [
    page({ number: 17, merged: true, merged_by: { id: 42, type: 'User' } }),
    page({ number: 17, merged: false, merged_by: owner }),
    page({ number: 99, merged: true, merged_by: owner }),
    { statusCode: 404, body: {} },
  ]) assert.throws(() => run({ issues: [issue({ labels: [{ name: 'Your QA' }] })], events: [qa], pulls: [pull()], detail }), /Expected merge by Elias/);
});

test('closing a QA issue with an unmerged PR records closure, not merge', () => {
  const result = run({ issues: [issue({ labels: [{ name: 'Your QA' }] })], events: [qa, closed()], pulls: [pull({ merged_at: null })] });
  assert.equal(result.result[0].json.pullRequestNumber, null);
  assert.match(result.result[0].json.reason, /not proof of implementation/);
});

test('HTTP errors and incomplete fresh PR lists cannot authorize a transition', () => {
  assert.throws(() => run({ issueResponse: { statusCode: 403, body: {} } }), /Issue changed/);
  const selected = run().selected;
  const outputs = new Map([
    ['Select PR Transition', selected], ['Recheck Issue Events', items(page([closed()]))],
    ['Recheck Branch PRs', items({ ...page([]), headers: { link: '<next>; rel="next"' } })],
  ]);
  assert.throws(() => code('Validate State Transition', items(page(issue())), outputs), /Incomplete/);
});

test('label update must be confirmed before reporting Done', () => {
  assert.throws(() => run({ labelResponse: page([{ name: 'Stuck' }]) }), /Label update not confirmed/);
});
