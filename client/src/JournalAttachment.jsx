import React, { useEffect, useRef, useState } from 'react';
import { Download, Image, Paperclip } from 'lucide-react';
import { api } from './api.js';
import { JournalMatch } from './JournalSearch.jsx';
import { isPreviewImage } from '../../shared/journalAttachments.mjs';

export default function JournalAttachment({ attachment, searchQuery = "" }) {
  const [url, setUrl] = useState(''), [preview, setPreview] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const currentUrl = useRef(''), mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; if (currentUrl.current) URL.revokeObjectURL(currentUrl.current); }; }, []);
  const image = isPreviewImage(attachment.type);
  async function load(download) {
    if (busy) return;
    setBusy(true); setError('');
    try {
      let source = currentUrl.current;
      if (!source) {
        const bytes = await api.journalFile(attachment);
        if (!mounted.current) return;
        source = URL.createObjectURL(new Blob([bytes], { type: image ? attachment.type : 'application/octet-stream' }));
        currentUrl.current = source; setUrl(source);
      }
      if (download) {
        const link = document.createElement('a'); link.href = source; link.download = attachment.name;
        document.body.appendChild(link); link.click(); link.remove();
      } else setPreview((shown) => !shown);
    } catch (error) { if (mounted.current) setError(error.message); }
    finally { if (mounted.current) setBusy(false); }
  }
  return <div className="journal-attachment">
    <div className="journal-attachment-row">
      {image ? <Image size={18} aria-hidden="true" /> : <Paperclip size={18} aria-hidden="true" />}
      <span><JournalMatch text={attachment.name} query={searchQuery} /><small>{attachment.size < 1024 * 1024 ? `${Math.max(1, Math.round(attachment.size / 1024))} KB` : `${(attachment.size / 1024 / 1024).toFixed(1)} MB`}</small></span>
      {image && <button type="button" className="secondary-button" disabled={busy} aria-expanded={preview} onClick={() => load(false)}>{preview ? 'Ascunde poza' : 'Vezi poza'}</button>}
      <button type="button" className="icon-button" disabled={busy} title={`Descarca ${attachment.name}`} aria-label={`Descarca ${attachment.name}`} onClick={() => load(true)}><Download size={16} /></button>
    </div>
    {busy && <small role="status">Se incarca fisierul...</small>}
    {error && <p className="quiz-error" role="alert">{error}</p>}
    {preview && url && <img className="journal-photo" src={url} alt={attachment.name} />}
  </div>;
}
