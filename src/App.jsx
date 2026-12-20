import React, { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import ControlPanel from './components/ControlPanel.jsx';
import DeviceList from './components/DeviceList.jsx';
import DeviceForm, { EMPTY_DEVICE, Modal } from './components/DeviceForm.jsx';
import { api } from './http.js';

export default function App() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [retries, setRetries] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api('/api/devices').then(data => { if (active) setDevices(data); })
      .catch(error => { if (active) setError(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retries]);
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

  async function save(device) {
    if (busy) return;
    setBusy(true); setError('');
    const { id, ...payload } = device;
    try {
      const saved = await api(id ? '/api/devices/' + id : '/api/devices', id ? 'PUT' : 'POST', payload);
      setDevices(previous => id ? previous.map(current => current.id === id ? saved : current) : [saved, ...previous]);
      setNotice(id ? 'Зміни збережено.' : 'Пристрій додано.');
      setForm(null);
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!removing || busy) return;
    setBusy(true); setError('');
    try {
      await api('/api/devices/' + removing.id, 'DELETE');
      setDevices(previous => previous.filter(({ id }) => id !== removing.id));
      setRemoving(null);
      setNotice('Пристрій видалено.');
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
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
      <ControlPanel stats={stats} query={query} statusFilter={filter} onQueryChange={setQuery} onStatusChange={setFilter} onCreate={() => { setNotice(''); setError(''); setForm(EMPTY_DEVICE); }} selectedCount={visible.length} />
      {loading && <p className="notice" role="status">Завантаження пристроїв із MySQL…</p>}
      {error && !form && !removing && <p className="notice" role="alert">{error} <button type="button" className="button secondary" onClick={() => setRetries(value => value + 1)}>Повторити</button></p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      <DeviceList devices={visible} onEdit={device => { setNotice(''); setError(''); setForm(device); }} onDelete={device => { setNotice(''); setError(''); setRemoving(device); }} />
    </main>
    <footer className="container footer"><strong>Smart City</strong><span>Навчальний дашборд IT STEP · React + MySQL</span></footer>
    {form && <DeviceForm key={form.id ?? 'new'} initial={form} onSave={save} busy={busy} error={error} onCancel={() => setForm(null)} />}
    {removing && <Modal title="Видалити пристрій?" onClose={() => setRemoving(null)}>
      {serverError && <p className="notice" role="alert">{serverError}</p>}
      <p>Пристрій «<strong>{removing.name}</strong>» буде вилучено зі списку.</p>
      <div className="modal-actions"><button className="button secondary" type="button" onClick={() => setRemoving(null)}>Скасувати</button><button className="button danger" type="button" disabled={busy} onClick={remove}>Видалити</button></div>
    </Modal>}
  </>;
}
