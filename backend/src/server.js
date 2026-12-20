import mysql from 'mysql2/promise';
import { createApp } from './app.js';
import { httpConfig, mysqlConfig } from './config.js';
import { sqlDevices } from './devices.js';

let pool;
try {
  const { host, port } = httpConfig();
  pool = mysql.createPool(mysqlConfig());
  await pool.execute('SELECT 1 FROM Devices LIMIT 1');
  const app = createApp({ devices: sqlDevices(pool) });
  const server = app.listen(port, host, () => {
    console.log(`SmartCityDashboard API: http://${host}:${port}`);
  });
  server.once('error', async () => {
    console.error('Не вдалося запустити HTTP-сервер.');
    await pool.end();
    process.exitCode = 1;
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => server.close(() => pool.end()));
  }
} catch {
  console.error('Не вдалося запустити API. Перевірте налаштування MySQL і виконайте міграції.');
  if (pool) await pool.end();
  process.exitCode = 1;
}
