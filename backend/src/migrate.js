import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import mysql from 'mysql2/promise';
import { mysqlConfig } from './config.js';

export async function migrateDevices(connection) {
  const version = '001-devices';
  const [lock] = await connection.execute('SELECT GET_LOCK(?, 30) AS acquired', ['smartcity-dashboard-devices']);
  if (lock[0].acquired !== 1) throw new Error('Міграцію вже виконує інший процес.');
  try {
    await connection.execute(`CREATE TABLE IF NOT EXISTS SchemaMigrations (
      version VARCHAR(80) PRIMARY KEY,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB`);
    const [existing] = await connection.execute('SELECT version FROM SchemaMigrations WHERE version = ?', [version]);
    if (existing.length) return false;

    // DDL commits implicitly; subsequent data/receipt transaction can be retried independently.
    const ddl = await readFile(new URL('../migrations/001-devices.sql', import.meta.url), 'utf8');
    const seed = JSON.parse(await readFile(new URL('../migrations/001-devices.seed.json', import.meta.url), 'utf8'));
    await connection.execute(ddl);
    await connection.beginTransaction();
    try {
      for (const values of seed) {
        await connection.execute(
          'INSERT INTO Devices (name, zone, type, status, description) VALUES (?, ?, ?, ?, ?)', values);
      }
      await connection.execute('INSERT INTO SchemaMigrations (version) VALUES (?)', [version]);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    }
    return true;
  } finally {
    await connection.execute('SELECT RELEASE_LOCK(?)', ['smartcity-dashboard-devices']);
  }
}

export async function migrateAccounts(connection) {
  const version = '002-users';
  const lockName = 'smartcity-dashboard-accounts';
  const [lock] = await connection.execute('SELECT GET_LOCK(?,30) AS acquired',[lockName]);
  if(lock[0].acquired !== 1) throw Error('Міграцію вже виконує інший процес.');
  try {
    const [rows] = await connection.execute('SELECT version FROM SchemaMigrations WHERE version=?',[version]);
    if(rows.length) return false;
    const ddl=await readFile(new URL('../migrations/002-users.sql',import.meta.url),'utf8');
    for(const statement of ddl.split(';').map(value=>value.trim()).filter(Boolean)) await connection.execute(statement);
    await connection.execute('INSERT INTO SchemaMigrations(version) VALUES(?)',[version]);
    return true;
  }finally{await connection.execute('SELECT RELEASE_LOCK(?)',[lockName]);}
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  let connection;
  try {
    connection = await mysql.createConnection(mysqlConfig());
    console.log(await migrateDevices(connection) ? '001-devices: міграцію застосовано.' : '001-devices: уже застосовано.');
    console.log(await migrateAccounts(connection) ? '002-users: міграцію застосовано.' : '002-users: уже застосовано.');
  } catch {
    console.error('Не вдалося застосувати міграцію. Перевірте підключення та права MySQL.');
    process.exitCode = 1;
  } finally {
    if (connection) await connection.end();
  }
}
