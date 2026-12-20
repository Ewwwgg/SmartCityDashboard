import React, { useState } from 'react';
import Header from './components/Header.jsx';
import ControlPanel from './components/ControlPanel.jsx';
import DeviceList from './components/DeviceList.jsx';
import DeviceForm, { EMPTY_DEVICE, Modal } from './components/DeviceForm.jsx';
import { DEMO_DEVICES } from './data/devices.js';

export default function App({ initialDevices = DEMO_DEVICES } = {}) {
  const [devices, setDevices] = useState(() => initialDevices.map(device => ({ ...device })));
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [form, setForm] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [notice, setNotice] = useState('');
  const stats = devices.reduce((acc, { status }) => ({ ...acc, total: acc.total + 1, [status]: (acc[status] ?? 0) + 1 }),
    { total: 0, Online: 0, Offline: 0, Warning: 0 });
  const term = query.trim().toLocaleLowerCase('uk-UA');
  const visible = devices.filter(({ name, zone, status }) =>
    (!filter || status === filter) && (!term || [name, zone].some(value => value.toLocaleLowerCase('uk-UA').includes(term))));

  function save(device) {
    if (device.id) {
      setDevices(previous => previous.map(current => current.id === device.id ? { ...current, ...device } : current));
      setNotice('Зміни збережено.');
    } else {
      setDevices(previous => [...previous, { ...device, id: Math.max(0, ...previous.map(({ id }) => id)) + 1 }]);
      setNotice('Пристрій додано.');
    }
    setForm(null);
  }

  function remove() {
    if (!removing) return;
    setDevices(previous => previous.filter(({ id }) => id !== removing.id));
    setRemoving(null);
    setNotice('Пристрій видалено.');
  }

  return <>
    <a className="skip" href="#main">Перейти до вмісту</a>
    <Header />
    <main className="container main" id="main">
      <section className="hero" id="top" aria-labelledby="hero-title">
        <div className="hero-decoration" aria-hidden="true"><span /><span /><span /><span /></div>
        <p className="eyebrow"><span className="status-dot" /> МІСЬКИЙ МОНІТОРИНГ</p>
        <h1 id="hero-title">Місто <em>під контролем</em></h1>
        <p>Камери, розумне освітлення й датчики в одній панелі. Стежте за станом пристроїв і керуйте ними в кілька кліків.</p>
      </section>
      <ControlPanel stats={stats} query={query} statusFilter={filter} onQueryChange={setQuery} onStatusChange={setFilter} onCreate={() => { setNotice(''); setForm(EMPTY_DEVICE); }} selectedCount={visible.length} />
      {notice && <p className="notice" role="status">{notice}</p>}
      <DeviceList devices={visible} onEdit={device => { setNotice(''); setForm(device); }} onDelete={device => { setNotice(''); setRemoving(device); }} />
    </main>
    <footer className="container footer"><strong>Smart City</strong><span>Навчальний дашборд IT STEP · React</span></footer>
    {form && <DeviceForm key={form.id ?? 'new'} initial={form} onSave={save} onCancel={() => setForm(null)} />}
    {removing && <Modal title="Видалити пристрій?" onClose={() => setRemoving(null)}>
      <p>Пристрій «<strong>{removing.name}</strong>» буде вилучено зі списку.</p>
      <div className="modal-actions"><button className="button secondary" type="button" onClick={() => setRemoving(null)}>Скасувати</button><button className="button danger" type="button" onClick={remove}>Видалити</button></div>
    </Modal>}
  </>;
}
