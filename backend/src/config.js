import { readFileSync } from 'node:fs';

function port(value, fallback, key) {
  const parsed = Number(value ?? fallback);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) throw new Error(`Некоректний порт: ${key}.`);
  return parsed;
}

export function mysqlConfig(env = process.env) {
  const host = env.MYSQL_HOST ?? '127.0.0.1';
  const database = env.MYSQL_DATABASE ?? 'smartcity';
  const user = env.MYSQL_USER?.trim();
  const password = env.MYSQL_PASSWORD;
  if (!user || !password || !/^[A-Za-z0-9_]{1,64}$/.test(database)) {
    throw new Error('Вкажіть MYSQL_USER, MYSQL_PASSWORD і коректний MYSQL_DATABASE.');
  }
  const ssl = env.MYSQL_SSL_CA_FILE
    ? { ca: readFileSync(env.MYSQL_SSL_CA_FILE), rejectUnauthorized: true }
    : undefined;
  return {
    host,
    port: port(env.MYSQL_PORT, 3306, 'MYSQL_PORT'),
    database,
    user,
    password,
    ...(ssl ? { ssl } : {}),
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 6,
    queueLimit: 40,
    connectTimeout: 5000,
    timezone: 'Z',
    multipleStatements: false
  };
}

export function httpConfig(env = process.env) {
  return { host: env.HTTP_HOST ?? '127.0.0.1', port: port(env.PORT, 3001, 'PORT') };
}
