import fs from 'node:fs';
import { parse } from 'yaml';

const workflow = parse(fs.readFileSync('.github/workflows/stop-tokenspild.yml', 'utf8'));
const job = workflow.jobs.reservation;
const alice = { id: 1, login: 'alice', type: 'User' };
const editor = { id: 3, login: 'thabz', type: 'User' };
const bob = { id: 2, login: 'bob', type: 'User' };

// Kør samme script som actions/github-script med et lokalt GitHub-API.
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
const run = new AsyncFunction('github', 'context', 'core', job.steps[0].with.script);

function setup(overrides = {}) {
  const issue = { number: 7, state: 'open', labels: [{ name: 'Stop tokenspild' }], assignees: [], ...overrides };
  const api = {
    get: jest.fn(async () => ({ data: issue })),
    addAssignees: jest.fn(async ({ assignees }) => {
      issue.assignees.push(...[alice, bob, editor].filter(user => assignees.includes(user.login)));
      return { data: issue };
    }),
    removeAssignees: jest.fn(async ({ assignees }) => {
      issue.assignees = issue.assignees.filter(user => !assignees.includes(user.login));
      return { data: issue };
    }),
  };
  const core = { setFailed: jest.fn() };
  const receipt = jest.fn();
  const send = (body, user = alice, id = 10) => run({ rest: { issues: api, reactions: { createForIssueComment: receipt } } }, {
    repo: { owner: 'thabz', repo: 'Kalliope' },
    payload: { issue: { ...issue, assignees: [] }, comment: { body, user, id } },
  }, core);
  return { issue, api, core, send, receipt };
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

test('redaktionen kan reservere og frigive uden mærke', async () => {
  expect(job.if).toContain("github.event.comment.user.login == 'thabz'");
  const { issue, send } = setup({ labels: [] });
  await send('/claim', editor);
  expect(issue.assignees).toEqual([editor]);
  await send('/release', editor);
  expect(issue.assignees).toEqual([]);
});

test.each([editor, alice])('kun første kommentar får kvittering ved konkurrence med $login', async user => {
  const { send, receipt } = setup();
  await send('/claim', editor, 21);
  await send('/claim', user, 22);
  expect(receipt).toHaveBeenCalledTimes(1);
  expect(receipt).toHaveBeenCalledWith({
    owner: 'thabz', repo: 'Kalliope', comment_id: 21, content: 'rocket',
  });
});

test('manglende kvittering frigiver ikke en tildeling', async () => {
  const { send, receipt, issue } = setup();
  receipt.mockRejectedValueOnce(new Error('timeout'));
  await expect(send('/claim')).rejects.toThrow('timeout');
  expect(issue.assignees).toEqual([alice]);
});
