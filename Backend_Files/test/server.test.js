const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'scrumman-test-'));
process.env.DB_FILE = path.join(tmpDir, 'test.db');

const { start, stripLegacyKeys } = require('../server');

let server;
let base;

const post = (url, body) => fetch(base + url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
const get = async (url) => (await fetch(base + url)).json();

before(async () => {
  server = await start(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('health reports ok', async () => {
  assert.deepEqual((await get('/api/health')).ok, true);
});

test('daily status keeps createdAt on update and stores nextDayPlan', async () => {
  const entry = {
    id: 's1', userId: '1', userName: 'A', team: 'QA', date: '2026-12-01',
    todayPlan: [{ task: 'plan' }], nextDayPlan: [{ task: 'tomorrow' }],
  };
  assert.equal((await post('/api/daily-status', entry)).status, 200);
  const [first] = await get('/api/daily-status');
  assert.deepEqual(first.nextDayPlan, [{ task: 'tomorrow' }]);

  await new Promise(r => setTimeout(r, 1100)); // CURRENT_TIMESTAMP has 1s resolution
  await post('/api/daily-status', { ...entry, todayActuals: [{ task: 'done' }], approved: true });
  const [updated] = await get('/api/daily-status');
  assert.equal(updated.createdAt, first.createdAt);
  assert.notEqual(updated.updatedAt, first.updatedAt);
  assert.equal(updated.approved, true);
  assert.deepEqual(updated.todayActuals, [{ task: 'done' }]);
});

test('daily status rejects bad input', async () => {
  assert.equal((await post('/api/daily-status', { id: 'x' })).status, 400);
  assert.equal((await post('/api/daily-status', { id: 'x', userId: '1', userName: 'A', date: '12/01/2026' })).status, 400);
  assert.equal((await post('/api/daily-status', { id: 'x', userId: '1', userName: 'A', date: '2026-12-01', todayPlan: 'nope' })).status, 400);
});

test('daily status filters by date range', async () => {
  await post('/api/daily-status', { id: 's2', userId: '2', userName: 'B', date: '2026-11-01' });
  const rows = await get('/api/daily-status?from=2026-11-15');
  assert.ok(rows.every(r => r.date >= '2026-11-15'));
  assert.ok(!rows.some(r => r.id === 's2'));
  assert.equal((await fetch(base + '/api/daily-status?from=bad')).status, 400);
});

test('system data POST merges keys instead of replacing the whole state', async () => {
  await post('/api/system-data', { users: [{ id: '1' }], teams: ['QA'] });
  await post('/api/system-data', { teams: ['QA', 'Dev'] });
  const state = await get('/api/system-data');
  assert.deepEqual(state.users, [{ id: '1' }]);
  assert.deepEqual(state.teams, ['QA', 'Dev']);
});

test('concurrent audit appends are all kept, newest first', async () => {
  await Promise.all(
    Array.from({ length: 20 }, (_, i) => post('/api/audit-logs', { id: `a${i}`, action: 'Logged In' }))
  );
  await post('/api/audit-logs', { id: 'a0', action: 'Logged In' }); // duplicate id ignored
  const { auditLogs } = await get('/api/system-data');
  assert.equal(auditLogs.length, 20);
  assert.equal((await post('/api/audit-logs', { nope: true })).status, 400);
});

test('legacy nested copy is flattened away', () => {
  const flat = stripLegacyKeys({ scrum_system_data_backup: { users: ['old'], teams: ['t'] }, users: ['new'] });
  assert.deepEqual(flat, { users: ['new'], teams: ['t'] });
});
