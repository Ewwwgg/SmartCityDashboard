import React, { useEffect, useState } from 'react';
import { api } from '../http.js';

const roles = ['Admin', 'Operator', 'Viewer'];
const info = { Admin: 'Усі операції та керування ролями', Operator: 'Перегляд, додавання та редагування', Viewer: 'Лише перегляд' };

export function AccountGate({ onAccount }) {
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      onAccount(await api(register ? '/api/auth/register' : '/api/auth/login', 'POST', { email: data.get('email'), password: data.get('password') }));
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  return <main className="account-surface">
    <section className="account-card">
      <span className="account-kicker">SMART CITY · ЗАХИЩЕНИЙ ДОСТУП</span>
      <h1>{register ? 'Створити обліковий запис' : 'Вхід до панелі'}</h1>
      <p>{register ? 'Нові користувачі отримують тільки роль Viewer.' : 'Увійдіть, щоб переглядати стан міських пристроїв.'}</p>
      <form onSubmit={submit}>
        <label>Електронна пошта<input name="email" type="email" autoComplete="username" maxLength="254" required /></label>
        <label>Пароль<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 12 : undefined} maxLength="128" required /></label>
        {error && <p className="account-error" role="alert">{error}</p>}
        <button type="submit" disabled={busy}>{register ? 'Зареєструватися' : 'Увійти'}</button>
      </form>
      <button type="button" className="account-secondary" disabled={busy} onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Повернутися до входу' : 'Зареєструватися як Viewer'}</button>
    </section>
  </main>;
}

export function AccountBar({ account, onLogout, onDenied }) {
  const [show, setShow] = useState(false);
  const [users, setUsers] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let current = true;
    if (show&&account.role==='Admin') {
      setUsers(null);
      api('/api/users').then(users => { if(current) setUsers(users); }).catch(error => {if(current) setError(error.message);});
    }
    return () => { current=false; };
  }, [show,account.role]);
  async function update(id,role) {
    setError('');setMessage('');setSaving(true);
    try {
      const changed = await api('/api/users/' + id + '/role','PATCH',{role});
      setUsers(users => users.map(user=>user.id===id?changed:user));
      setMessage('Роль збережено.');
    } catch (error) { setError(error.message); }
    finally { setSaving(false); }
  }
  async function logout() {
    setError('');
    try { await api('/api/auth/logout','POST'); onLogout(); }
    catch(error) { setError(error.message); }
  }
  return <section className="account-tools" aria-label="Обліковий запис">
    <div className="account-bar">
      <div><strong>{account.role}</strong> <span>{info[account.role]}</span></div>
      <div className="account-actions">
        {account.role === 'Admin' && <button type="button" onClick={()=>{setShow(!show);setError('');setMessage('');}} aria-expanded={show}>Керування ролями</button>}
        <button type="button" onClick={logout}>Вийти</button>
      </div>
    </div>
    {(error || onDenied) && <p className="account-error" role="alert">{error || onDenied}</p>}
    {show && account.role === 'Admin' && <section className="account-users" aria-label="Керування ролями">
      <h2>Керування ролями</h2>
      <p>Права перевіряються сервером. Власну роль змінити не можна.</p>
      {message && <p role="status">{message}</p>}
      {users === null ? <p>Завантаження…</p> : <ul>{users.map(user=><li key={user.id}><span>{user.email}</span><select aria-label={'Роль для '+user.email} value={user.role} disabled={saving||account.id===user.id} onChange={e=>update(user.id,e.target.value)}>{roles.map(role=><option key={role}>{role}</option>)}</select></li>)}</ul>}
    </section>}
  </section>;
}
