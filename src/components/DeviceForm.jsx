import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import { DEVICE_STATUSES, DEVICE_TYPES, DEVICE_ZONES } from '../data/devices.js';

export const EMPTY_DEVICE = Object.freeze({ name: '', zone: '', type: 'Sensor', status: 'Online', description: '' });

export function Modal({ children, onClose, title }) {
  const ref = useRef(null);
  useEffect(() => {
    const modal = ref.current;
    modal.showModal();
    return () => { if (modal.open) modal.close(); };
  }, []);
  return <dialog ref={ref} className="modal" aria-labelledby="modal-title" onCancel={e => { e.preventDefault(); onClose(); }}>
    <div className="modal-heading"><h2 id="modal-title">{title}</h2><button type="button" className="button icon-only" aria-label="Закрити" onClick={onClose}><Icon name="Close" size={20} /></button></div>
    {children}
  </dialog>;
}

export default function DeviceForm({ initial = EMPTY_DEVICE, onSave, onCancel, busy = false, error: serverError = '' }) {
  const [device, setDevice] = useState(() => ({ ...EMPTY_DEVICE, ...initial }));
  const [error, setError] = useState('');
  const bind = key => ({ value: device[key], onChange: e => {
    const value = e.target.value;
    setDevice(previous => ({ ...previous, [key]: value }));
  } });
  function submit(event) {
    event.preventDefault();
    const next = { ...device, name: device.name.trim(), zone: device.zone.trim(), description: device.description.trim() };
    if (!next.name || !next.zone) { setError('Укажіть назву й зону пристрою.'); return; }
    onSave(next);
  }
  return <Modal title={device.id ? 'Редагувати пристрій' : 'Новий пристрій'} onClose={onCancel}>
    <form className="form-stack" onSubmit={submit}>
      {error && <p role="alert" className="validation">{error}</p>}
      <label>Назва<input required maxLength={80} {...bind('name')} /></label>
      <label>Зона<input list="zones" required maxLength={60} {...bind('zone')} /><datalist id="zones">{DEVICE_ZONES.map(zone => <option value={zone} key={zone} />)}</datalist></label>
      <div className="form-row">
        <label>Тип<select aria-label="Тип" {...bind('type')}>{Object.entries(DEVICE_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>Статус<select aria-label="Статус" {...bind('status')}>{Object.entries(DEVICE_STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      </div>
      <label><span id="description-label">Опис</span><textarea maxLength={800} rows={4} {...bind('description')} aria-labelledby="description-label" aria-describedby="description-tip" /><small id="description-tip">Підтримуються базові теги форматування. Активний вміст видаляється.</small></label>
      {serverError && <p className="notice" role="alert">{serverError}</p>}
      <div className="modal-actions"><button className="button secondary" type="button" onClick={onCancel}>Скасувати</button><button className="button primary" type="submit" disabled={busy}>Зберегти</button></div>
    </form>
  </Modal>;
}
