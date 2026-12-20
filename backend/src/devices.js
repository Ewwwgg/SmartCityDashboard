export const DEVICE_TYPES = Object.freeze(['Camera', 'Lighting', 'Sensor']);
export const DEVICE_STATUSES = Object.freeze(['Online', 'Offline', 'Warning']);

export function parseDevice(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const fields = ['name', 'zone', 'type', 'status', 'description'];
  if (Object.keys(value).some(key => !fields.includes(key))
      || fields.some(key => typeof value[key] !== 'string')) return null;
  const name = value.name.trim();
  const zone = value.zone.trim();
  const description = value.description.trim();
  const count = text => Array.from(text).length;
  if (!name || count(name) > 120 || !zone || count(zone) > 100
      || count(description) > 1000
      || !DEVICE_TYPES.includes(value.type) || !DEVICE_STATUSES.includes(value.status)) return null;
  return { name, zone, type: value.type, status: value.status, description };
}

export function parseDeviceId(value) {
  if (!/^[1-9]\d{0,9}$/.test(value)) return null;
  const id = Number(value);
  return id <= 4_294_967_295 ? id : null;
}

const columns = 'id, name, zone, type, status, description';
const parameters = ({ name, zone, type, status, description }) => [name, zone, type, status, description];

export function sqlDevices(pool) {
  return {
    async list() {
      const [rows] = await pool.execute(`SELECT ${columns} FROM Devices ORDER BY id`);
      return rows;
    },
    async get(id) {
      const [rows] = await pool.execute(`SELECT ${columns} FROM Devices WHERE id = ?`, [id]);
      return rows[0] ?? null;
    },
    async create(device) {
      const [result] = await pool.execute(
        'INSERT INTO Devices (name, zone, type, status, description) VALUES (?, ?, ?, ?, ?)', parameters(device));
      return { id: result.insertId, ...device };
    },
    async update(id, device) {
      const [result] = await pool.execute(
        'UPDATE Devices SET name = ?, zone = ?, type = ?, status = ?, description = ? WHERE id = ?',
        [...parameters(device), id]);
      return result.affectedRows === 0 ? null : { id, ...device };
    },
    async remove(id) {
      const [result] = await pool.execute('DELETE FROM Devices WHERE id = ?', [id]);
      return result.affectedRows === 1;
    }
  };
}
