import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { CallStore } from '../src/store.js';

let server;
let baseUrl;
let store;

before(async () => {
  store = new CallStore();
  const app = createApp(store);
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});

after(() => new Promise((resolve) => server.close(resolve)));

beforeEach(() => {
  store.calls = [];
});

async function req(path, options) {
  const res = await fetch(`${baseUrl}${path}`, options);
  const body = res.status === 204 ? null : await res.json();
  return { status: res.status, body };
}

test('health endpoint reports ok', async () => {
  const { status, body } = await req('/api/health');
  assert.equal(status, 200);
  assert.equal(body.status, 'ok');
});

test('creates a callback request', async () => {
  const { status, body } = await req('/api/calls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Ada', phone: '+1 555 010 2030', reason: 'order help' }),
  });
  assert.equal(status, 201);
  assert.equal(body.name, 'Ada');
  assert.equal(body.status, 'waiting');
  assert.ok(body.id);
});

test('rejects invalid input', async () => {
  const missingName = await req('/api/calls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone: '5550102030' }),
  });
  assert.equal(missingName.status, 400);

  const badPhone = await req('/api/calls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Ada', phone: 'nope' }),
  });
  assert.equal(badPhone.status, 400);
});

test('picks up and lists waiting calls first', async () => {
  const first = await req('/api/calls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'First', phone: '5550000001' }),
  });
  await req('/api/calls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Second', phone: '5550000002' }),
  });

  const pickedUp = await req(`/api/calls/${first.body.id}/pickup`, { method: 'POST' });
  assert.equal(pickedUp.status, 200);
  assert.equal(pickedUp.body.status, 'picked_up');
  assert.ok(pickedUp.body.pickedUpAt);

  const list = await req('/api/calls');
  assert.equal(list.body.length, 2);
  assert.equal(list.body[0].status, 'waiting');
  assert.equal(list.body[0].name, 'Second');
});

test('removes a call and 404s for unknown ids', async () => {
  const created = await req('/api/calls', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Temp', phone: '5551239876' }),
  });

  const removed = await req(`/api/calls/${created.body.id}`, { method: 'DELETE' });
  assert.equal(removed.status, 204);

  const missing = await req(`/api/calls/${created.body.id}/pickup`, { method: 'POST' });
  assert.equal(missing.status, 404);
});
