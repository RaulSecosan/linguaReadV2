import React, { useState } from 'react';
import { Search, X, ChevronRight } from 'lucide-react';
import { journalMatchRanges, journalDateLabel, journalSearchSnippet } from '../../shared/journalSearch.mjs';

export function JournalMatch({ text = '', query = '' }) {
  const ranges = journalMatchRanges(text, query), pieces = [];
  let offset = 0;
  ranges.forEach(([start, end]) => {
    pieces.push(text.slice(offset, start), <mark className="journal-match" key={start}>{text.slice(start, end)}</mark>);
    offset = end;
  });
  return <>{pieces}{text.slice(offset)}</>;
}

export default function JournalSearch({ query, onQuery, results, loading, error, onOpen, navigationLocked, selectedDate }) {
  const [limit, setLimit] = useState(20);
  const searching = Boolean(query.trim());
  return <section className="journal-search" aria-label="Cautare in jurnal">
    <label className="journal-search-label" htmlFor="journal-search-input">Cauta in jurnal</label>
    <div className="journal-search-input">
      <Search size={17} aria-hidden="true" />
      <input id="journal-search-input" type="search" value={query} maxLength={160} placeholder="Text, data sau nume de fisier..."
        onChange={(event) => { setLimit(20); onQuery(event.target.value); }} />
      {searching && <button className="icon-button" type="button" aria-label="Sterge cautarea din jurnal" onClick={() => { onQuery(''); setLimit(20); }}><X size={15} /></button>}
    </div>
    {searching && <>
      <p className="journal-search-status" role="status">{loading ? 'Se incarca jurnalul...' : error ? 'Cautarea nu este disponibila. Reincearca incarcarea jurnalului.'
        : results.length ? `${results.length} ${results.length === 1 ? 'insemnare gasita' : 'insemnari gasite'}. Apasa pentru a deschide ziua.` : 'Nicio insemnare gasita.'}</p>
      {navigationLocked && <p className="journal-search-status">Salveaza fisierele selectate inainte de a deschide alta zi.</p>}
      {!loading && !error && <ul className="journal-search-results">
        {results.slice(0, limit).map(({ date, entry, attachmentNames }) => <li key={`${date}:${entry.id}`}>
          <button type="button" disabled={navigationLocked && date !== selectedDate} onClick={() => onOpen(date, entry.id)}>
            <span className="journal-search-copy">
              <strong><JournalMatch text={journalDateLabel(date)} query={query} />{entry.time && ` · ${entry.time}`}</strong>
              {entry.text && <span><JournalMatch text={journalSearchSnippet(entry.text, query)} query={query} /></span>}
              {attachmentNames && <small><JournalMatch text={attachmentNames} query={query} /></small>}
            </span><ChevronRight size={17} aria-hidden="true" />
          </button>
        </li>)}
      </ul>}
      {!loading && !error && results.length > limit && <button type="button" className="secondary-button" onClick={() => setLimit((value) => value + 20)}>Mai multe rezultate ({results.length - limit})</button>}
    </>}
  </section>;
}
