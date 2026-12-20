import React, { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import ControlPanel from './components/ControlPanel.jsx';
import DeviceList from './components/DeviceList.jsx';
import DeviceForm, { EMPTY_DEVICE, Modal } from './components/DeviceForm.jsx';
import { api } from './http.js';
import { AccountBar, AccountGate } from './components/Accounts.jsx';
import './accounts.css';

export default function App() {
  const [account, setAccount] = useState(undefined);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setError('');
    api('/api/auth/me').then(user => { if (active) setAccount(user); })
      .catch(err => { if (active) { if (err.status === 401) setAccount(null); else setError(err.message); } });
    return () => { active = false; };
  }, [retry]);
  if (account === undefined) return <main className="account-surface"><section className="account-card">
    {error ? <><p role="alert">{error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Повторити</button></> : <p role="status">Перевіряємо сесію…</p>}
  </section></main>;
  if (account === null) return <AccountGate onAccount={setAccount} />;
  return <Dashboard account={account} onLogout={() => setAccount(null)} />;
}

function Dashboard({ account, onLogout }) {
  const canWrite = account.role !== 'Viewer';
  const canDelete = account.role === 'Admin';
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
      .catch(error => { if (active) { if (error.status === 401) onLogout(); else setError(error.message); } })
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
    if (busy || !canWrite) return;
    setBusy(true); setError('');
    const { id, ...payload } = device;
    try {
      const saved = await api(id ? '/api/devices/' + id : '/api/devices', id ? 'PUT' : 'POST', payload);
      setDevices(previous => id ? previous.map(current => current.id === id ? saved : current) : [saved, ...previous]);
      setNotice(id ? 'Зміни збережено.' : 'Пристрій додано.');
      setForm(null);
    } catch (error) { if (error.status === 401) onLogout(); else setError(error.message); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!removing || busy || !canDelete) return;
    setBusy(true); setError('');
    try {
      await api('/api/devices/' + removing.id, 'DELETE');
      setDevices(previous => previous.filter(({ id }) => id !== removing.id));
      setRemoving(null);
      setNotice('Пристрій видалено.');
    } catch (error) { if (error.status === 401) onLogout(); else setError(error.message); }
    finally { setBusy(false); }
  }

  return <>
    <a className="skip" href="#main">Перейти до вмісту</a>
    <Header />
    <AccountBar account={account} onLogout={onLogout} />
    <main className="container main" id="main">
      <section className="hero" id="top" aria-labelledby="hero-title">
        <div className="hero-decoration" aria-hidden="true"><span /><span /><span /><span /></div>
        <p className="eyebrow"><span className="status-dot" /> МІСЬКИЙ МОНІТОРИНГ</p>
        <h1 id="hero-title">Місто <em>під контролем</em></h1>
        <p>Камери, розумне освітлення й датчики в одній панелі. Стежте за станом пристроїв і керуйте ними в кілька кліків.</p>
      </section>
      <ControlPanel stats={stats} query={query} statusFilter={filter} onQueryChange={setQuery} onStatusChange={setFilter} onCreate={canWrite ? () => { setNotice(''); setError(''); setForm(EMPTY_DEVICE); } : undefined} selectedCount={visible.length} />
      {loading && <p className="notice" role="status">Завантаження пристроїв із MySQL…</p>}
      {error && !form && !removing && <p className="notice" role="alert">{error} <button type="button" className="button secondary" onClick={() => setRetries(value => value + 1)}>Повторити</button></p>}
      {notice && <p className="notice" role="status">{notice}</p>}
      <DeviceList devices={visible} onEdit={canWrite ? device => { setNotice(''); setError(''); setForm(device); } : undefined} onDelete={canDelete ? device => { setNotice(''); setError(''); setRemoving(device); } : undefined} />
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
