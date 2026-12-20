import React from 'react';
import { DEVICE_STATUSES } from '../data/devices.js';

export default function StatusBadge({ status = 'Offline' }) {
  const safeStatus = Object.hasOwn(DEVICE_STATUSES, status) ? status : 'Offline';
  return <span className={`status-badge status-${safeStatus.toLowerCase()}`}><span className="status-dot" />{DEVICE_STATUSES[safeStatus]}</span>;
}
