import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import mysql from 'mysql2/promise';
import { createApp } from '../src/app.js';
import { mysqlConfig } from '../src/config.js';
import { sqlDevices } from '../src/devices.js';

async function start(config) {
  const pool = mysql.createPool(config);
  const server = createApp({ devices: sqlDevices(pool) }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  let closed = false;
  return {
    pool,
    url: `http://127.0.0.1:${server.address().port}/api/devices`,
    async close() {
      if (closed) return;
      closed = true;
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
      await pool.end();
    }
  };
}

const options = (method, data) => ({ method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });

test('real MySQL persists REST CRUD across API and SQL-pool restart', async () => {
  const config = mysqlConfig();
  if (!config.database.endsWith('_test')) throw new Error('Вкажіть окрему підготовлену базу з суфіксом _test.');
  const first = await start(config);
  let id;
  try {
    const seeds = await (await fetch(first.url)).json();
    assert.equal(seeds.filter(row => row.id >= 1 && row.id <= 6).length, 6);
    const sample = {
      name: "Камера на П'ятій",
      zone: 'Інтеграція',
      type: 'Camera',
      status: 'Online',
      description: 'Тест реального сховища'
    };
    const created = await fetch(first.url, options('POST', sample));
    assert.equal(created.status, 201);
    const row = await created.json();
    id = row.id;
    assert.deepEqual(row, { id, ...sample });
    assert.deepEqual(await (await fetch(`${first.url}/${id}`)).json(), row);
    const changed = { ...sample, status: 'Warning' };
    const update = await fetch(`${first.url}/${id}`, options('PUT', changed));
    assert.equal(update.status, 200);
    assert.deepEqual(await update.json(), { id, ...changed });
    assert.equal((await fetch(`${first.url}/${id}`, options('PUT', changed))).status, 200);
    assert.equal((await fetch(first.url, options('POST', { ...sample, status: 'bad' }))).status, 400);

    await first.close();
    const second = await start(config);
    try {
      assert.deepEqual(await (await fetch(`${second.url}/${id}`)).json(), { id, ...changed });
      assert.equal((await fetch(`${second.url}/${id}`, { method: 'DELETE' })).status, 204);
      assert.equal((await fetch(`${second.url}/${id}`)).status, 404);
    } finally { await second.close(); }
  } finally {
    await first.close();
    if (id) {
      const cleanup = mysql.createPool(config);
      try { await cleanup.execute('DELETE FROM Devices WHERE id = ?', [id]); }
      finally { await cleanup.end(); }
    }
  }
});
