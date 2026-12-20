import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createApp } from '../src/app.js';
import { parseDevice, parseDeviceId, sqlDevices } from '../src/devices.js';

const sample = { name: "Камера на П'ятій", zone: 'Центр', type: 'Camera', status: 'Online', description: 'Вхід до парку' };

export async function boot(app) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const endpoint = `http://127.0.0.1:${server.address().port}`;
  return {
    async fetch(path, init) { return fetch(endpoint + path, init); },
    async close() { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  };
}

function opts(method, data) {
  return { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) };
}

function memory() {
  let seq = 1;
  const records = new Map();
  return {
    async list() { return [...records.values()]; },
    async get(id) { return records.get(id) ?? null; },
    async create(input) { const saved = { id: seq++, ...input }; records.set(saved.id, saved); return saved; },
    async update(id, input) {
      if (!records.has(id)) return null;
      const saved = { id, ...input }; records.set(id, saved); return saved;
    },
    async remove(id) { return records.delete(id); }
  };
}

test('field validation accepts ordinary apostrophes and exact enum values', () => {
  assert.deepEqual(parseDevice({ ...sample, name: ` ${sample.name} ` }), sample);
  for (const invalid of [
    {}, [], null, { ...sample, name: ' ' }, { ...sample, zone: '' }, { ...sample, name: 'a'.repeat(121) },
    { ...sample, type: 'camera' }, { ...sample, status: 'Unknown' }, { ...sample, description: 2 },
    { ...sample, description: 'a'.repeat(1001) }, { ...sample, id: 1 }
  ]) assert.equal(parseDevice(invalid), null);
  for (const invalid of ['05', '1.0', '0', '-1', '4294967296', '12345x']) assert.equal(parseDeviceId(invalid), null);
  assert.equal(parseDeviceId('4294967295'), 4_294_967_295);
});

test('repository uses placeholders and sends values separately', async () => {
  const received = [];
  const repo = sqlDevices({
    async execute(query, params) { received.push([query, params]); return [{ insertId: 77 }]; }
  });
  assert.deepEqual(await repo.create(sample), { id: 77, ...sample });
  assert.equal(received[0][0], 'INSERT INTO Devices (name, zone, type, status, description) VALUES (?, ?, ?, ?, ?)');
  assert.equal(received[0][1][0], sample.name);
});

test('device HTTP contract: list, create, get, update, delete and 404', async t => {
  const instance = await boot(createApp({ devices: memory() }));
  t.after(instance.close);
  assert.deepEqual(await (await instance.fetch('/api/devices')).json(), []);
  const created = await instance.fetch('/api/devices', opts('POST', sample));
  assert.equal(created.status, 201);
  assert.equal(created.headers.get('location'), '/api/devices/1');
  assert.deepEqual(await created.json(), { id: 1, ...sample });
  const endpoint = '/api/devices/1';
  assert.deepEqual(await (await instance.fetch(endpoint)).json(), { id: 1, ...sample });
  const update = { ...sample, status: 'Warning' };
  assert.deepEqual(await (await instance.fetch(endpoint, opts('PUT', update))).json(), { id: 1, ...update });
  assert.equal((await instance.fetch(endpoint, { method: 'DELETE' })).status, 204);
  assert.equal((await instance.fetch(endpoint)).status, 404);
  assert.equal((await instance.fetch(endpoint, opts('PUT', update))).status, 404);
});

test('invalid HTTP request, invalid enum and ID, sanitized internal failure', async t => {
  const repository = memory();
  repository.list = async () => { throw new Error('database detail that must not be returned'); };
  const instance = await boot(createApp({ devices: repository, logger: { error() {} } }));
  t.after(instance.close);
  const malformed = await instance.fetch('/api/devices', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{'
  });
  assert.equal(malformed.status, 400);
  assert.equal((await instance.fetch('/api/devices', opts('POST', { ...sample, type: 'Broken' }))).status, 400);
  assert.equal((await instance.fetch('/api/devices/0')).status, 400);
  const failed = await instance.fetch('/api/devices');
  assert.equal(failed.status, 500);
  assert.deepEqual(await failed.json(), { error: 'Внутрішня помилка сервера.' });
});

test('injectable guards distinguish reading, updating and deleting', async t => {
  const repository = memory();
  await repository.create(sample);
  const instance = await boot(createApp({
    devices: repository,
    authenticate(req, res, next) { if (!req.headers['x-fixture-role']) return res.sendStatus(401); next(); },
    requireCreateOrUpdate(req, res, next) {
      if (req.headers['x-fixture-role'] !== 'Operator') return res.sendStatus(403); next();
    },
    requireDelete(_req, res) { res.sendStatus(403); }
  }));
  t.after(instance.close);
  assert.equal((await instance.fetch('/api/devices')).status, 401);
  const headers = { 'x-fixture-role': 'Operator', 'content-type': 'application/json' };
  assert.equal((await instance.fetch('/api/devices', { headers })).status, 200);
  assert.equal((await instance.fetch('/api/devices/1', { method: 'PUT', headers, body: JSON.stringify(sample) })).status, 200);
  assert.equal((await instance.fetch('/api/devices/1', { method: 'DELETE', headers })).status, 403);
});
