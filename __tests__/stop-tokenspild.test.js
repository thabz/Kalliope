import fs from 'node:fs';
import { parse } from 'yaml';

const workflow = parse(fs.readFileSync('.github/workflows/stop-tokenspild.yml', 'utf8'));
const job = workflow.jobs.reservation;
const alice = { id: 1, login: 'alice', type: 'User' };
const bob = { id: 2, login: 'bob', type: 'User' };

// Kør samme script som actions/github-script med et lokalt GitHub-API.
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const run = new AsyncFunction('github', 'context', 'core', job.steps[0].with.script);

function setup(overrides = {}) {
  const issue = { number: 7, state: 'open', labels: [{ name: 'Stop tokenspild' }], assignees: [], ...overrides };
  const api = {
    get: jest.fn(async () => ({ data: issue })),
    addAssignees: jest.fn(async ({ assignees }) => {
      issue.assignees.push(...[alice, bob].filter(user => assignees.includes(user.login)));
      return { data: issue };
    }),
    removeAssignees: jest.fn(async ({ assignees }) => {
      issue.assignees = issue.assignees.filter(user => !assignees.includes(user.login));
      return { data: issue };
    }),
  };
  const core = { setFailed: jest.fn() };
  const send = (body, user = alice) => run({ rest: { issues: api } }, {
    repo: { owner: 'thabz', repo: 'Kalliope' },
    payload: { issue: { ...issue, assignees: [] }, comment: { body, user } },
  }, core);
  return { issue, api, core, send };
}

test('kun nye kommentarer og én kø per issue med begrænset adgang', () => {
  expect(workflow.on).toEqual({ issue_comment: { types: ['created'] } });
  expect(workflow.permissions).toEqual({ issues: 'write' });
  expect(job.concurrency).toEqual({ group: 'stop-tokenspild-${{ github.event.issue.number }}', queue: 'max' });
});

test('første reservation vinder, kun ejeren kan frigive, og næste kan overtage', async () => {
  const { issue, api, send } = setup();
  await send('/claim');
  await send('/claim', bob);
  await send('/release', bob);
  expect(api.addAssignees).toHaveBeenCalledTimes(1);
  expect(api.removeAssignees).not.toHaveBeenCalled();
  expect(issue.assignees).toEqual([alice]);
  await send('/release');
  expect(issue.assignees).toEqual([]);
  await send('/claim', bob);
  expect(issue.assignees).toEqual([bob]);
});

test.each([
  ['/claim', { state: 'closed' }],
  ['/claim', { labels: [] }],
  ['/claim', { pull_request: {} }],
  ['/claim bob', {}],
  ['Tak', {}],
  ['/release', { assignees: [bob] }],
])('ignorerer %s med %j', async (command, overrides) => {
  const { api, send } = setup(overrides);
  await send(command);
  expect(api.addAssignees).not.toHaveBeenCalled();
  expect(api.removeAssignees).not.toHaveBeenCalled();
});

test('opdager når GitHub ignorerer en tildeling', async () => {
  const { api, core, send } = setup();
  api.addAssignees.mockResolvedValue({ data: { assignees: [] } });
  await send('/claim');
  expect(core.setFailed).toHaveBeenCalled();
});
