export const DEVICE_TYPES = Object.freeze({ Camera: 'Камера', Lighting: 'Освітлення', Sensor: 'Датчик' });
export const DEVICE_STATUSES = Object.freeze({ Online: 'У мережі', Offline: 'Поза мережею', Warning: 'Попередження' });
export const DEVICE_ZONES = Object.freeze(['Центр', 'Північ', 'Південь', 'Схід', 'Захід']);
export const DEMO_DEVICES = Object.freeze([
  { id: 1, name: 'Камера міської площі', zone: 'Центр', type: 'Camera', status: 'Online', description: 'Огляд головної площі та <strong>пішохідних переходів</strong>.' },
  { id: 2, name: 'Ліхтарі набережної', zone: 'Південь', type: 'Lighting', status: 'Online', description: 'Адаптивне освітлення вздовж пішохідної алеї.' },
  { id: 3, name: 'Датчик якості повітря', zone: 'Схід', type: 'Sensor', status: 'Warning', description: 'Показники пилу PM2.5 потребують перевірки.' },
  { id: 4, name: 'Камера транспортного вузла', zone: 'Північ', type: 'Camera', status: 'Offline', description: 'Останній сигнал отримано перед технічним обслуговуванням.' },
  { id: 5, name: 'Освітлення міського парку', zone: 'Захід', type: 'Lighting', status: 'Online', description: 'Керує групою ліхтарів і розкладом вмикання.' },
  { id: 6, name: 'Датчик рівня води', zone: 'Південь', type: 'Sensor', status: 'Online', description: 'Контролює коливання рівня води на набережній.' },
].map(Object.freeze));
