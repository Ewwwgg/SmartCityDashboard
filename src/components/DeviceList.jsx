import React from 'react';
import DeviceCard from './DeviceCard.jsx';
import Icon from './Icon.jsx';

export default function DeviceList({ devices = [], ...callbacks }) {
  if (!devices.length) return <section className="empty" aria-live="polite"><Icon name="Search" /><h3>Пристроїв не знайдено</h3><p>Змініть запит, виберіть інший статус або додайте пристрій.</p></section>;
  return <div className="device-list">{devices.map(device => <DeviceCard key={device.id} device={device} {...callbacks} />)}</div>;
}
