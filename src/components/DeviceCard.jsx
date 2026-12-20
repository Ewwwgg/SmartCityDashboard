import React from 'react';
import DOMPurify from 'dompurify';
import { DEVICE_TYPES } from '../data/devices.js';
import Icon from './Icon.jsx';
import StatusBadge from './StatusBadge.jsx';

export function sanitizeDescription(description = '') {
  return DOMPurify.sanitize(description, {
    ALLOWED_TAGS: ['strong', 'em', 'b', 'i', 'br', 'p', 'ul', 'ol', 'li'],
    ALLOWED_ATTR: [],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
}

export default function DeviceCard({ device, onEdit, onDelete }) {
  const { id, name = 'Без назви', type = 'Sensor', zone = 'Невідома зона', status = 'Offline', description = '' } = device;
  const safeDescription = sanitizeDescription(description);
  const safeType = Object.hasOwn(DEVICE_TYPES, type) ? type : 'Sensor';
  return <article className={`device-card type-${safeType.toLowerCase()}`}>
    <div className="card-top"><span className="type-icon"><Icon name={safeType} /></span><StatusBadge status={status} /></div>
    <p className="type-label">{DEVICE_TYPES[safeType]} <span>#{String(id).padStart(2, '0')}</span></p>
    <h3>{name}</h3>
    <p className="zone"><Icon name="Pin" size={15} />{zone}</p>
    {safeDescription ? <div className="device-description" dangerouslySetInnerHTML={{ __html: safeDescription }} /> : <p className="device-description">Без опису</p>}
    <div className="card-actions">
      {onEdit && <button className="button secondary" type="button" onClick={() => onEdit(device)} aria-label={`Редагувати: ${name}`}><Icon name="Edit" size={16} />Редагувати</button>}
      {onDelete && <button className="button icon-only" type="button" onClick={() => onDelete(device)} aria-label={`Видалити: ${name}`}><Icon name="Trash" size={18} /></button>}
    </div>
  </article>;
}
