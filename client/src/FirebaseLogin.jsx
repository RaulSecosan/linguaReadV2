import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile,
  signInWithPopup, GoogleAuthProvider, sendPasswordResetEmail, signOut, linkWithPopup,
  browserLocalPersistence, browserSessionPersistence, setPersistence } from 'firebase/auth';
import { LogIn, LockKeyhole, UserPlus } from 'lucide-react';
import { firebaseApp } from './firebase.js';
import { SessionContext } from './sessionContext.jsx';
import { authenticationMessage } from '../../shared/accountAccess.mjs';
import { retryRead } from '../../shared/readRetry.mjs';
import { clearReadingCache } from './readingCache.js';
import { api, selectAccount } from './api.js';
const auth = getAuth(firebaseApp);
auth.languageCode = 'ro';
const google = () => { const provider = new GoogleAuthProvider(); provider.setCustomParameters({ prompt: 'select_account' }); return provider; };
const profile = (user) => ({ uid: user.uid, email: user.email, displayName: user.displayName, providerData: [...user.providerData] });

export default function FirebaseLogin({ children }) {
  const [user, setUser] = useState(null), [checking, setChecking] = useState(true), [retrySession, setRetrySession] = useState(false);
  const [mode, setMode] = useState('login'), [name, setName] = useState(''), [email, setEmail] = useState('');
  const [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState('');
  const [remember, setRemember] = useState(true), [busy, setBusy] = useState(''), [error, setError] = useState(''), [message, setMessage] = useState('');
  const generation = useRef(0);
  useEffect(() => { setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence).catch((error) => setError(authenticationMessage(error))); }, [remember]);
  const prepareSession = useCallback(async (next) => {
    const request = ++generation.current;
    setChecking(true); setRetrySession(false);
    try {
      if (next) await retryRead(() => next.getIdToken());
      if (request !== generation.current) return;
      selectAccount(next?.uid || null);
      setUser(next ? profile(next) : null); setPassword(''); setConfirmation('');
      if (!next) { void api.clearSessionCache().catch(() => {}); void clearReadingCache(); }
    } catch (error) {
      if (request !== generation.current) return;
      selectAccount(null); setUser(null); setRetrySession(Boolean(next));
      setError(error.code === 'read-timeout' ? error.message : authenticationMessage(error));
    } finally { if (request === generation.current) setChecking(false); }
  }, []);
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, prepareSession, (error) => { setError(authenticationMessage(error)); setChecking(false); });
    return () => { generation.current++; unsubscribe(); };
  }, [prepareSession]);
  async function logout() {
    setError(''); setMessage('');
    await signOut(auth); await clearReadingCache();
  }
  async function run(type, operation) {
    if (busy) return;
    setBusy(type); setError(''); setMessage('');
    try { await operation(); } catch (error) { setError(authenticationMessage(error)); }
    finally { setBusy(''); }
  }
  if (checking) return <div className="auth-loading" role="status">Se verifica sesiunea...</div>;
  if (user) return <SessionContext.Provider value={{ user, logout, linkGoogle: async () => {
    await linkWithPopup(auth.currentUser, google()); setUser(profile(auth.currentUser));
  } }}><React.Fragment key={user.uid}>{children}</React.Fragment></SessionContext.Provider>;
  const registering = mode === 'register';
  return <main className="auth-page"><section className="auth-card" aria-label="Conectare LinguaRead">
    <div className="auth-brand"><span className="brand-mark">LR</span><strong>LinguaRead</strong></div>
    <LockKeyhole className="auth-lock" size={28} aria-hidden="true" />
    <h1>{registering ? 'Creeaza un cont' : 'Conecteaza-te'}</h1>
    <p>{registering ? 'Propria biblioteca, propriul vocabular si jurnal, pastrate in contul tau.' : 'Cartile, vocabularul si jurnalul tau, intr-un singur loc.'}</p>
    <form onSubmit={(event) => {
      event.preventDefault();
      if (registering && !name.trim()) { setError('Introdu numele tau.'); return; }
      if (registering && password !== confirmation) { setError('Parolele nu coincid.'); return; }
      if (registering && password.length < 8) { setError('Alege o parola de cel putin 8 caractere.'); return; }
      run('password', async () => {
        await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
        if (registering) {
          const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
          await updateProfile(result.user, { displayName: name.trim() });
          selectAccount(result.user.uid); setUser(profile(result.user));
        } else await signInWithEmailAndPassword(auth, email.trim(), password);
      });
    }}>
      {registering && <label>Nume<input autoComplete="name" required maxLength={64} value={name} onChange={(event) => setName(event.target.value)} disabled={Boolean(busy)} /></label>}
      <label>E-mail<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} disabled={Boolean(busy)} /></label>
      <label>Parola<input type="password" autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 8 : undefined} required value={password} onChange={(event) => setPassword(event.target.value)} disabled={Boolean(busy)} /></label>
      {registering && <label>Repeta parola<input type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={Boolean(busy)} /></label>}
      <label className="auth-remember"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} disabled={Boolean(busy)} />Ramai conectat pe acest dispozitiv</label>
      <button className="primary-button" disabled={Boolean(busy)}>{registering ? <UserPlus size={17} /> : <LogIn size={17} />}{busy === 'password' ? 'Se conecteaza...' : registering ? 'Creeaza contul' : 'Conectare'}</button>
    </form>
    <button className="auth-mode-button" type="button" disabled={Boolean(busy)} onClick={() => { setMode(registering ? 'login' : 'register'); setPassword(''); setConfirmation(''); setError(''); setMessage(''); }}>{registering ? 'Ai deja cont? Conecteaza-te' : 'Nu ai cont? Inregistreaza-te'}</button>
    {!registering && <button className="auth-reset" type="button" disabled={Boolean(busy)} onClick={() => {
      if (!email.trim()) { setError('Introdu adresa de e-mail pentru a primi linkul de setare a parolei.'); return; }
      run('reset', async () => { await sendPasswordResetEmail(auth, email.trim()); setMessage('Daca adresa este inregistrata, ai primit un link pentru setarea parolei. Verifica si folderul Spam.'); });
    }}>Seteaza sau reseteaza parola</button>}
    <div className="auth-divider"><span>sau</span></div>
    <button className="secondary-button auth-google" type="button" disabled={Boolean(busy)} onClick={() => run('google', async () => { await signInWithPopup(auth, google()); })}>{busy === 'google' ? 'Se conecteaza...' : 'Continua cu Google'}</button>
    {retrySession && <button className="secondary-button" type="button" onClick={() => prepareSession(auth.currentUser)}>Reincearca verificarea sesiunii</button>}
    {error && <p className="quiz-error" role="alert">{error}</p>}
    {message && <p className="auth-message" role="status">{message}</p>}
  </section></main>;
}
