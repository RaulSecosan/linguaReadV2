import React, { useEffect, useRef, useState } from 'react';
import { Pencil, Plus, Check, ChevronDown, Paperclip, X } from 'lucide-react';
import { journalEntries } from '../../shared/journal.mjs';
import { DATA_PROVIDER, api } from './api.js';
import JournalAttachment from './JournalAttachment.jsx';
import { JournalMatch } from './JournalSearch.jsx';
import { useSession } from './sessionContext.jsx';
import { MAX_JOURNAL_FILES, validateJournalFile } from '../../shared/journalAttachments.mjs';

export default function DailyJournal({ date, day, onSave, loading, loadError, onRetry, searchQuery = "", searchFocus, onNavigationLockChange }) {
  const journalRef = useRef(null), entryRefs = useRef(new Map());
  const session = useSession();
  // Keep Raul's existing drafts; new accounts have isolated draft keys.
  const draftKey = `lr-journal-draft:${DATA_PROVIDER}:${session?.user?.uid && session.user.uid !== 'raul' ? `${session.user.uid}:` : ''}${date}`;
  const empty = () => ({ id: crypto.randomUUID(), text: '', time: '', attachments: [] });
  const [draft, setDraft] = useState(() => {
    try { return JSON.parse(localStorage.getItem(draftKey)) || empty(); } catch { return empty(); }
  });
  const [busy, setBusy] = useState(false), [message, setMessage] = useState(''), [error, setError] = useState('');
  const [pendingFiles, setPendingFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState('');
  const entries = journalEntries(day);
  const attachments = draft.attachments || [];
  const hasContent = Boolean(draft.text.trim() || attachments.length || pendingFiles.length);
  const editing = Boolean(day?.entries?.[draft.id]);
  useEffect(() => { onNavigationLockChange?.(busy || pendingFiles.length > 0); }, [busy, pendingFiles.length, onNavigationLockChange]);
  useEffect(() => () => onNavigationLockChange?.(false), [onNavigationLockChange]);
  useEffect(() => {
    if (loading || !searchFocus || searchFocus.date !== date) return;
    const target = entryRefs.current.get(searchFocus.entryId);
    if (!target || !journalRef.current) return;
    journalRef.current.open = true;
    const frame = requestAnimationFrame(() => {
      target.focus({ preventScroll: true });
      (target.querySelector('.journal-match') || target).scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
    return () => cancelAnimationFrame(frame);
  }, [date, searchFocus, loading]);
  function change(next) {
    setDraft(next); setMessage(''); setError('');
    try { localStorage.setItem(draftKey, JSON.stringify(next)); } catch { /* Cloud saving remains available. */ }
  }
  function chooseFiles(event) {
    const files = Array.from(event.target.files || []); event.target.value = '';
    try {
      if (attachments.length + pendingFiles.length + files.length > MAX_JOURNAL_FILES) throw new Error('Poti atasa cel mult 5 fisiere la o insemnare.');
      files.forEach(validateJournalFile);
      setPendingFiles((current) => [...current, ...files.map((file) => ({ id: crypto.randomUUID(), file }))]);
      setError(''); setMessage('');
    } catch (error) { setError(error.message); }
  }
  async function save(event) {
    event.preventDefault();
    if (busy || !hasContent) return;
    setBusy(true); setMessage(''); setError('');
    try {
      let next = draft;
      for (const pending of pendingFiles) {
        setUploadProgress(`Se incarca ${pending.file.name}...`);
        const attachment = await api.uploadJournalFile(pending.file);
        next = { ...next, attachments: [...(next.attachments || []), attachment] };
        change(next);
        setPendingFiles((current) => current.filter((item) => item.id !== pending.id));
      }
      setUploadProgress('');
      await onSave(date, next);
      try { localStorage.removeItem(draftKey); } catch { /* Optional draft storage. */ }
      setDraft(empty()); setMessage('Insemnare salvata.');
    } catch (error) { setError(`Nu s-a salvat: ${error.message} Textul ramane in ciorna.`); }
    finally { setBusy(false); setUploadProgress(''); }
  }
  const label = new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${date}T12:00:00`));
  return <details ref={journalRef} className="daily-journal" aria-label={`Jurnal ${date}`}>
    <summary className="journal-toggle"><span><span className="eyebrow">Jurnal personal</span><strong>{label}</strong><small>{entries.length ? `${entries.length} ${entries.length === 1 ? "insemnare" : "insemnari"} · Vezi sau scrie in jurnal` : 'Deschide pentru a scrie in jurnal'}</small></span><ChevronDown size={20} aria-hidden="true" /></summary>
    <div className="journal-body">
    {loading && <p role="status">Se incarca insemnarile...</p>}
    {loadError && <div className="quiz-error" role="alert">{loadError} <button type="button" className="secondary-button" onClick={onRetry}>Reincearca</button></div>}
    {!loading && !loadError && !entries.length && <p className="journal-empty">Ce ai realizat astazi? Poti nota si activitati fara ora.</p>}
    <ol className="journal-entries">
      {entries.map((entry) => <li key={entry.id} ref={(node) => { if (node) entryRefs.current.set(entry.id, node); else entryRefs.current.delete(entry.id); }}
        tabIndex={-1} data-journal-entry={entry.id} className={searchFocus?.date === date && searchFocus.entryId === entry.id ? 'journal-search-target' : ''}>
        <span className="journal-time">{entry.time || 'Fara ora'}</span>
        <div className="journal-entry-content">{entry.text && <p><JournalMatch text={entry.text} query={searchQuery} /></p>}
          {!!entry.attachments?.length && <div className="journal-file-list">{entry.attachments.map((attachment) => <JournalAttachment key={attachment.id} attachment={attachment} searchQuery={searchQuery} />)}</div>}
        </div>
        <button type="button" className="icon-button" title="Editeaza insemnarea" aria-label={`Editeaza insemnarea ${entry.time || 'fara ora'}`} disabled={busy || hasContent}
          onClick={() => change({ id: entry.id, text: entry.text, time: entry.time, attachments: entry.attachments || [] })}><Pencil size={16} /></button>
      </li>)}
    </ol>
    <form onSubmit={save}>
      <label>Ce ai realizat?<textarea aria-label="Ce ai realizat?" rows={3} maxLength={10000} value={draft.text} disabled={busy}
        placeholder="Am citit un capitol, am exersat cuvinte noi..." onChange={(event) => change({ ...draft, text: event.target.value })} /></label>
      <div className="journal-file-picker">
        <label className="journal-file-label"><span><Paperclip size={16} /> Fisiere sau poze</span><input type="file" multiple aria-label="Fisiere sau poze" disabled={busy} onChange={chooseFiles} /></label>
        <small>Cel mult 5 fisiere, maximum 5 MB fiecare.</small>
        <ul className="journal-draft-files">
          {attachments.map((attachment) => <li key={attachment.id}><span>{attachment.name}</span><button type="button" className="icon-button" aria-label={`Scoate ${attachment.name}`} disabled={busy} onClick={() => change({ ...draft, attachments: attachments.filter((item) => item.id !== attachment.id) })}><X size={14} /></button></li>)}
          {pendingFiles.map((item) => <li key={item.id}><span>{item.file.name} <small>· de incarcat</small></span><button type="button" className="icon-button" aria-label={`Scoate ${item.file.name}`} disabled={busy} onClick={() => setPendingFiles((files) => files.filter((file) => file.id !== item.id))}><X size={14} /></button></li>)}
        </ul>
      </div>
      <div className="journal-actions">
        <label>Ora (optional)<input type="time" aria-label="Ora (optional)" value={draft.time} disabled={busy} onInput={(event) => change({ ...draft, time: event.currentTarget.value })} onChange={(event) => change({ ...draft, time: event.target.value })} /></label>
        <button className="primary-button" disabled={busy || loading || Boolean(loadError) || !hasContent}>
          {editing ? <Check size={16} /> : <Plus size={16} />}{busy ? 'Se salveaza...' : editing ? 'Salveaza modificarile' : 'Adauga in jurnal'}
        </button>
        {editing && <button type="button" className="secondary-button" disabled={busy} onClick={() => { change(empty()); setPendingFiles([]); }}>Renunta la editare</button>}
      </div>
    </form>
    {uploadProgress && <p role="status">{uploadProgress}</p>}
    {error && <p className="quiz-error" role="alert">{error}</p>}
    <p className="journal-save-status" role="status">{message}</p>
    </div>
  </details>;
}
