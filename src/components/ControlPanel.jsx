import React from 'react';
import Icon from './Icon.jsx';
import { DEVICE_STATUSES } from '../data/devices.js';

const metrics = [
  ['total', 'Усі пристрої', 'City'],
  ...Object.entries(DEVICE_STATUSES).map(([key, label]) => [key, label, 'Sensor']),
];

export default function ControlPanel({ stats = {}, query = '', statusFilter = '', onQueryChange, onStatusChange, onCreate, selectedCount = 0 }) {
  return <>
    <section className="stats" aria-label="Статистика пристроїв">
      {metrics.map(([key, label, icon]) => <div className={`metric metric-${key.toLowerCase()}`} key={key}>
        <span className="metric-icon"><Icon name={icon} size={20} /></span><div><strong>{stats[key] ?? 0}</strong><small>{label}</small></div>
      </div>)}
    </section>
    <section className="toolbar" aria-labelledby="catalog-title">
      <div><p className="eyebrow">МЕРЕЖА МІСТА</p><h2 id="catalog-title">Пристрої <span className="count" aria-label={`Показано: ${selectedCount}`}>{selectedCount}</span></h2></div>
      <div className="tools">
        <label className="search"><Icon name="Search" size={18} /><span className="sr-only">Пошук пристроїв</span><input type="search" value={query} onChange={e => onQueryChange(e.target.value)} placeholder="Пошук пристроїв" /></label>
        <label><span className="sr-only">Фільтр за статусом</span><select value={statusFilter} onChange={e => onStatusChange(e.target.value)}><option value="">Усі статуси</option>{Object.entries(DEVICE_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        {onCreate && <button className="button primary" type="button" onClick={onCreate}><Icon name="Plus" size={18} />Додати пристрій</button>}
      </div>
    </section>
  </>;
}
