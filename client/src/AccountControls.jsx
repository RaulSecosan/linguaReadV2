import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, LogOut, X } from 'lucide-react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useSession } from './sessionContext.jsx';
import { firestoreDb } from './firebase.js';
import { authenticationMessage, workspaceForAccount } from '../../shared/accountAccess.mjs';
import { retryRead } from '../../shared/readRetry.mjs';

async function resizePhoto(file) {
  if (file.size > 10 * 1024 * 1024) throw new Error('Fotografia trebuie să aibă cel mult 10 MB.');
  if (file.type === 'image/svg+xml') throw new Error('Alege o fotografie JPG, PNG sau WebP.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(256, side);
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2,
      side, side, 0, 0, canvas.width, canvas.height);
    const photo = canvas.toDataURL('image/jpeg', 0.82);
    if (!photo.startsWith('data:image/jpeg;base64,') || photo.length > 135000) {
      throw new Error('Fotografia nu a putut fi redimensionată.');
    }
    return photo;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Avatar({ name, photo }) {
  return <span className="account-avatar" aria-hidden="true">
    {photo ? <img src={photo} alt="" /> : Array.from(name)[0]?.toLocaleUpperCase('ro-RO')}
  </span>;
}

function ProfileControls({ session }) {
  const { user } = session;
  const dialog = useRef(null);
  const [profile, setProfile] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [edits, setDraft] = useState(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const workspace = workspaceForAccount(user.uid);
  const collection = import.meta.env.VITE_FIRESTORE_COLLECTION || 'linguaread';
  const fallbackName = user.displayName?.trim() || user.email?.split('@')[0] || 'Cont';
  const name = profile?.displayName || fallbackName;
  const photo = profile?.photo || '';
  const draft = edits ?? { displayName: name.slice(0, 64), photo };
  const linked = user.providerData?.some((item) => item.providerId === 'google.com');

  useEffect(() => {
    let active = true;
    const ref = doc(firestoreDb, collection, workspace, 'profile', 'settings');
    retryRead(() => getDoc(ref)).then((snapshot) => {
      if (!active) return;
      const data = snapshot.data();
      setProfile(data || {});
    }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [collection, workspace, attempt]);

  function openProfile() {
    setDraft(null);
    setSaved(false);
    setError('');
    dialog.current.showModal();
  }

  async function run(action, operation, message) {
    setBusy(action);
    setSaved(false);
    setError('');
    try {
      await operation();
    } catch (failure) {
      setError(message || authenticationMessage(failure));
    } finally {
      setBusy('');
    }
  }

  function saveProfile(event) {
    event.preventDefault();
    const displayName = draft.displayName.trim();
    if (!displayName) {
      setError('Introdu numele pe care vrei să îl afișezi.');
      return;
    }
    run('save', async () => {
      const updated = { displayName, photo: draft.photo };
      await setDoc(doc(firestoreDb, collection, workspace, 'profile', 'settings'), updated);
      setProfile(updated);
      setDraft(null);
      setSaved(true);
    }, 'Profilul nu a putut fi salvat. Încearcă din nou.');
  }

  async function choosePhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await run('photo', async () => {
      const photo = await resizePhoto(file);
      setDraft({ ...draft, photo });
    }, file.size > 10 * 1024 * 1024
      ? 'Fotografia trebuie să aibă cel mult 10 MB.'
      : 'Fotografia nu a putut fi deschisă. Încearcă un fișier JPG, PNG sau WebP.');
  }

  return <div className="sidebar-account">
    <button className="sidebar-profile-button" type="button" onClick={openProfile} aria-label={`Profilul meu — ${name}`} aria-haspopup="dialog">
      <Avatar name={name} photo={photo} />
      <span className="sidebar-profile-text"><strong>{name}</strong><small>Profilul meu</small></span>
      <ChevronRight className="sidebar-profile-chevron" size={16} aria-hidden="true" />
    </button>
    <dialog className="profile-dialog" ref={dialog} aria-labelledby="profile-title" onCancel={(event) => {
      if (busy === 'save' || busy === 'photo') event.preventDefault();
    }}>
      <div className="profile-dialog-header">
        <h2 id="profile-title">Profilul meu</h2>
        <button className="icon-button" type="button" aria-label="Închide profilul" onClick={() => dialog.current.close()} disabled={busy === 'save' || busy === 'photo'}><X size={20} /></button>
      </div>
      <div className="profile-email">{user.email}</div>
      {loadError ? <div className="profile-feedback">
        <p role="alert">Profilul nu a putut fi încărcat.</p>
        <button className="secondary-button" type="button" onClick={() => { setLoadError(false); setAttempt((value) => value + 1); }}>Reîncearcă</button>
      </div> : !profile ? <p role="status">Se încarcă profilul…</p> :
        <form className="profile-form" onSubmit={saveProfile}>
          <div className="profile-photo-row">
            <Avatar name={draft.displayName.trim() || name} photo={draft.photo} />
            <div className="profile-photo-actions">
              <label className="secondary-button profile-photo-picker">
                <input type="file" accept="image/*" aria-label="Alege fotografia" onChange={choosePhoto} disabled={Boolean(busy)} />
                {busy === 'photo' ? 'Se pregătește fotografia…' : 'Alege fotografia'}
              </label>
              {draft.photo && <button className="profile-remove-photo" type="button" disabled={Boolean(busy)} onClick={() => { setDraft({ ...draft, photo: '' }); setSaved(false); }}>Elimină fotografia</button>}
            </div>
          </div>
          <label className="profile-name">Nume afișat
            <input autoComplete="nickname" value={draft.displayName} onChange={(event) => {
              setDraft({ ...draft, displayName: event.target.value });
              setSaved(false);
            }} required maxLength={64} disabled={Boolean(busy)} />
          </label>
          <button className="primary-button" disabled={Boolean(busy)}>{busy === 'save' ? 'Se salvează…' : 'Salvează profilul'}</button>
          {saved && <p className="profile-feedback" role="status">Profil salvat.</p>}
        </form>}
      {error && <p className="quiz-error" role="alert">{error}</p>}
      <div className="profile-session-actions">
        {linked ? <span className="account-linked">Google conectat</span> : <button className="secondary-button" type="button" disabled={Boolean(busy)} onClick={() => run('google', session.linkGoogle)}>Conectează Google</button>}
        <button className="secondary-button" type="button" disabled={Boolean(busy)} onClick={() => run('logout', session.logout)}><LogOut size={16} />Deconectare</button>
      </div>
    </dialog>
  </div>;
}

export default function AccountControls() {
  const session = useSession();
  return session ? <ProfileControls key={session.user.uid} session={session} /> : null;
}
