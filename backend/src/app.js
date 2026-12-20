import express from 'express';
import { parseDevice, parseDeviceId } from './devices.js';

const passThrough = (_request, _response, next) => next();
function fail(res, status, error) {
  return res.status(status).json({ error });
}

export function createApp({
  devices,
  authenticate = passThrough,
  requireCreateOrUpdate = passThrough,
  requireDelete = passThrough,
  authRouter,
  adminRouter,
  logger = console
}) {
  if (!devices) throw new TypeError('devices repository required');
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    next();
  });
  app.use(express.json({ limit: '16kb', strict: true }));
  if (authRouter) app.use('/api/auth', authRouter);
  if (adminRouter) app.use('/api/users', adminRouter);

  const router = express.Router();
  router.use(authenticate);
  router.param('id', (req, res, next, value) => {
    const id = parseDeviceId(value);
    if (id === null) return fail(res, 400, 'Некоректний ідентифікатор пристрою.');
    req.deviceId = id;
    next();
  });

  router.get('/', async (_req, res) => res.json(await devices.list()));
  router.get('/:id', async (req, res) => {
    const device = await devices.get(req.deviceId);
    return device ? res.json(device) : fail(res, 404, 'Пристрій не знайдено.');
  });
  router.post('/', requireCreateOrUpdate, async (req, res) => {
    const input = parseDevice(req.body);
    if (!input) return fail(res, 400, 'Некоректні поля пристрою.');
    const device = await devices.create(input);
    return res.location(`/api/devices/${device.id}`).status(201).json(device);
  });
  router.put('/:id', requireCreateOrUpdate, async (req, res) => {
    const input = parseDevice(req.body);
    if (!input) return fail(res, 400, 'Некоректні поля пристрою.');
    const device = await devices.update(req.deviceId, input);
    return device ? res.json(device) : fail(res, 404, 'Пристрій не знайдено.');
  });
  router.delete('/:id', requireDelete, async (req, res) => {
    return await devices.remove(req.deviceId)
      ? res.status(204).end()
      : fail(res, 404, 'Пристрій не знайдено.');
  });

  app.use('/api/devices', router);
  app.use((_req, res) => fail(res, 404, 'Маршрут не знайдено.'));
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') return fail(res, 400, 'Некоректний JSON.');
    if (error.type === 'entity.too.large') return fail(res, 413, 'Запит завеликий.');
    if (error.status === 415) return fail(res, 415, 'Формат запиту не підтримується.');
    // Don't include request bodies, SQL details, credentials, or exception content.
    logger.error('Не вдалося виконати запит до API.');
    return fail(res, 500, 'Внутрішня помилка сервера.');
  });
  return app;
}
