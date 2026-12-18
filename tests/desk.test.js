import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@libsql/client';

const file = `test-${process.pid}.sqlite`;
process.env.TURSO_DATABASE_URL = `file:${file}`;
const { dispatch } = await import('../lib/desk.js');

const get = (status) => dispatch('GET', 'tickets', { query: status ? { status } : {} });
const create = (body) => dispatch('POST', 'tickets', { body });
const claim = (id, volunteer) => dispatch('POST', 'claim', { body: { id, volunteer } });
const resolve = (id, resolution) => dispatch('POST', 'resolve', { body: { id, resolution } });


test('starter tickets keep their IDs, owners and statuses', async () => {
  const { body } = await get();
  const byId = Object.fromEntries(body.tickets.map((t) => [t.id, t]));
  assert.equal(byId[2].owner, 'Mira');
  assert.equal(byId[2].status, 'in_progress');
  for (const id of [1, 3, 4]) assert.equal(byId[id].status, 'open');
  assert.equal(byId[1].room, null); // UI renders the placeholder
});

test('report: blank, spaces-only and zero-width input are rejected', async () => {
  for (const bad of [{}, { title: '', room: 'A' }, { title: '   ', room: 'A' }, { title: 'x', room: '  \t ' }, { title: '\u200b\u200b', room: 'A' }, { title: 5, room: 'A' }]) {
    const r = await create(bad);
    assert.equal(r.status, 400, JSON.stringify(bad));
    assert.ok(r.body.error);
  }
  assert.equal((await create({ title: 'x'.repeat(121), room: 'A' })).status, 400);
});

test('report: identical titles get unique IDs; input is trimmed', async () => {
  const a = await create({ title: '  Printer offline ', room: ' Room 9 ' });
  const b = await create({ title: 'Printer offline', room: 'Room 10' });
  assert.equal(a.status, 201);
  assert.equal(a.body.ticket.title, 'Printer offline');
  assert.equal(a.body.ticket.room, 'Room 9');
  assert.notEqual(a.body.ticket.id, b.body.ticket.id);
});

test('claim: needs a name; first success wins; second explains the outcome', async () => {
  const t = (await create({ title: 'Claim me', room: 'R1' })).body.ticket;
  assert.equal((await claim(t.id, '   ')).status, 400);
  const first = await claim(t.id, 'Asha');
  assert.equal(first.status, 200);
  assert.equal(first.body.ticket.status, 'in_progress');
  const second = await claim(t.id, 'Ben');
  assert.equal(second.status, 409);
  assert.match(second.body.error, /claimed by Asha/);
  assert.equal(second.body.ticket.owner, 'Asha');
  assert.match((await claim(t.id, 'asha')).body.error, /already claimed/);
});

test('claim: 8 simultaneous claims -> exactly one winner, owner never changes', async () => {
  const t = (await create({ title: 'Race', room: 'R2' })).body.ticket;
  const names = Array.from({ length: 8 }, (_, i) => `Vol${i}`);
  const results = await Promise.all(names.map((n) => claim(t.id, n)));
  const wins = results.filter((r) => r.status === 200);
  assert.equal(wins.length, 1);
  assert.equal(results.filter((r) => r.status === 409).length, 7);
  const owner = wins[0].body.ticket.owner;
  const { body } = await get('in_progress');
  assert.equal(body.tickets.find((x) => x.id === t.id).owner, owner);
});

test('claim: unknown / invalid ids', async () => {
  assert.equal((await claim(99999, 'A')).status, 404);
  assert.equal((await claim('abc', 'A')).status, 400);
  assert.equal((await claim(-1, 'A')).status, 400);
});

test('resolve: needs a note, must be in progress, cannot repeat, keeps owner + note', async () => {
  const t = (await create({ title: 'Fix me', room: 'R3' })).body.ticket;
  const early = await resolve(t.id, 'Rebooted');
  assert.equal(early.status, 409); // still open
  assert.match(early.body.error, /Claim it before/);
  await claim(t.id, 'Asha');
  assert.equal((await resolve(t.id, '   ')).status, 400);
  const ok = await resolve(t.id, 'Replaced the toner');
  assert.equal(ok.status, 200);
  assert.deepEqual([ok.body.ticket.status, ok.body.ticket.owner, ok.body.ticket.resolution], ['resolved', 'Asha', 'Replaced the toner']);
  const again = await resolve(t.id, 'Something else');
  assert.equal(again.status, 409);
  assert.equal(again.body.ticket.resolution, 'Replaced the toner'); // original note kept
  const reclaim = await claim(t.id, 'Ben');
  assert.equal(reclaim.status, 409);
  assert.equal(reclaim.body.ticket.owner, 'Asha');
});

test('filters: counts always cover the whole queue', async () => {
  const all = (await get()).body;
  for (const f of ['open', 'in_progress', 'resolved']) {
    const r = (await get(f)).body;
    assert.deepEqual(r.counts, all.counts);
    assert.ok(r.tickets.every((t) => t.status === f));
    assert.equal(r.tickets.length, all.counts[f]);
  }
  assert.equal(all.counts.all, all.tickets.length);
  assert.equal((await get('bogus')).status, 400);
});

test('routing: bad method, bad JSON, non-object body', async () => {
  assert.equal((await dispatch('DELETE', 'tickets')).status, 405);
  assert.equal((await dispatch('GET', 'nope')).status, 404);
  assert.equal((await dispatch('POST', 'claim', { body: '{oops' })).status, 400);
  assert.equal((await dispatch('POST', 'claim', { body: [1] })).status, 400);
});

test('migration: a starter-schema desk.sqlite is upgraded in place, rows kept', async () => {
  const old = `test-old-${process.pid}.sqlite`;
  const raw = createClient({ url: `file:${old}` });
  await raw.execute('CREATE TABLE tickets (id INTEGER PRIMARY KEY, title TEXT NOT NULL, owner TEXT)');
  await raw.execute("INSERT INTO tickets VALUES (2, 'Projector flickers', 'Mira'), (3, 'Printer offline', NULL)");
  raw.close();
  process.env.TURSO_DATABASE_URL = `file:${old}`;
  try {
    const { body } = await get();
    const byId = Object.fromEntries(body.tickets.map((t) => [t.id, t]));
    assert.equal(byId[2].status, 'in_progress');
    assert.equal(byId[3].status, 'open');
    assert.equal(body.counts.all, 4); // 2 and 3 kept, 1 and 4 seeded
  } finally {
    process.env.TURSO_DATABASE_URL = `file:${file}`;
  }
});
