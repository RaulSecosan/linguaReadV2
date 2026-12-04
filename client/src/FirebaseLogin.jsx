import React, { useEffect, useState } from 'react';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider,
  sendPasswordResetEmail, signOut, linkWithPopup, browserLocalPersistence, browserSessionPersistence, setPersistence } from 'firebase/auth';
import { LogIn, LockKeyhole, LogOut } from 'lucide-react';
import { firebaseApp } from './firebase.js';
import { SessionContext } from './sessionContext.jsx';
import { isOwnerAccount, authenticationMessage } from '../../shared/accountAccess.mjs';
import { clearReadingCache } from './readingCache.js';
import { api } from './api.js';

const auth = getAuth(firebaseApp);
auth.languageCode = 'ro';
const google = () => { const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' }); return provider; };

export default function FirebaseLogin({ children }) {
  const [user, setUser] = useState(null), [checking, setChecking] = useState(true);
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true), [busy, setBusy] = useState(''), [error, setError] = useState(''), [message, setMessage] = useState('');
  useEffect(() => { setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence).catch((error) => setError(authenticationMessage(error))); }, [remember]);
  useEffect(() => onAuthStateChanged(auth, (next) => {
    setUser(next); setChecking(false); setPassword('');
    if (!isOwnerAccount(next)) { void api.clearSessionCache().catch(() => {}); void clearReadingCache(); }
  }, (error) => { setError(authenticationMessage(error)); setChecking(false); }), []);
  async function logout() {
    setError(''); setMessage('');
    // Hide the app immediately. No cloud data or journal drafts are deleted.
    await signOut(auth);
    await api.clearSessionCache(); await clearReadingCache();
  }
  async function run(type, operation) {
    if (busy) return;
    setBusy(type); setError(''); setMessage('');
    try { await operation(); } catch (error) { setError(authenticationMessage(error)); }
    finally { setBusy(''); }
  }
  const owner = isOwnerAccount(user);
  if (checking) return <div className="auth-loading" role="status">Se verifica sesiunea...</div>;
  if (owner) return <SessionContext.Provider value={{ user, logout, linkGoogle: async () => {
    await linkWithPopup(auth.currentUser, google()); setUser({ uid: auth.currentUser.uid, email: auth.currentUser.email, providerData: [...auth.currentUser.providerData] });
  } }}>{children}</SessionContext.Provider>;
  return <main className="auth-page"><section className="auth-card" aria-label="Conectare LinguaRead">
    <div className="auth-brand"><span className="brand-mark">LR</span><strong>LinguaRead</strong></div>
    <LockKeyhole className="auth-lock" size={28} aria-hidden="true" />
    <h1>{user ? 'Acces rezervat contului Raul' : 'Conecteaza-te'}</h1>
    <p>{user ? 'Contul conectat nu are acces la biblioteca lui Raul. Alege contul autorizat.' : 'Cartile, vocabularul si jurnalul tau, intr-un singur loc.'}</p>
    {user ? <button className="primary-button" onClick={() => run('logout', logout)} disabled={Boolean(busy)}><LogOut size={17} />Schimba contul</button> : <>
      <form onSubmit={(event) => { event.preventDefault(); run('password', async () => {
        await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }); }}>
        <label>E-mail<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} disabled={Boolean(busy)} /></label>
        <label>Parola<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} disabled={Boolean(busy)} /></label>
        <label className="auth-remember"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} disabled={Boolean(busy)} />Ramai conectat pe acest dispozitiv</label>
        <button className="primary-button" disabled={Boolean(busy)}><LogIn size={17} />{busy === 'password' ? 'Se conecteaza...' : 'Conectare'}</button>
      </form>
      <button className="auth-reset" type="button" disabled={Boolean(busy)} onClick={() => {
        if (!email.trim()) { setError('Introdu adresa de e-mail pentru a primi linkul de setare a parolei.'); return; }
        run('reset', async () => { await sendPasswordResetEmail(auth, email.trim()); setMessage('Daca adresa este inregistrata, ai primit un link pentru setarea parolei. Verifica si folderul Spam.'); });
      }}>Seteaza sau reseteaza parola</button>
      <div className="auth-divider"><span>sau</span></div>
      <button className="secondary-button auth-google" type="button" disabled={Boolean(busy)} onClick={() => run('google', async () => {
        await signInWithPopup(auth, google());
      })}>{busy === 'google' ? 'Se conecteaza...' : 'Continua cu Google'}</button>
      <small className="auth-help">Prima conectare: foloseste e-mailul contului Raul si seteaza parola. Poti lega Google ulterior din Cont Raul.</small>
    </>}
    {error && <p className="quiz-error" role="alert">{error}</p>}
    {message && <p className="auth-message" role="status">{message}</p>}
  </section></main>;
}
