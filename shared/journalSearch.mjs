const fold = (text) => String(text || '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('ro-RO');
const termsFor = (query) => [...new Set(fold(query).trim().split(/\s+/).filter(Boolean))];
export const journalDateLabel = (date) => new Intl.DateTimeFormat('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${date}T12:00:00`));

export function searchJournal(journal, query) {
  const terms = termsFor(query);
  if (!terms.length) return [];
  const results = [];
  for (const [date, day] of Object.entries(journal || {})) {
    for (const entry of Object.values(day.entries || {})) {
      const attachmentNames = (entry.attachments || []).map((file) => file.name).join(' · ');
      const searchable = fold([date, journalDateLabel(date), entry.time, entry.text, attachmentNames].join(' '));
      if (terms.every((term) => searchable.includes(term))) results.push({ date, entry, attachmentNames });
    }
  }
  return results.sort((a, b) => b.date.localeCompare(a.date) || (a.entry.time || '24:00').localeCompare(b.entry.time || '24:00')
    || String(a.entry.createdAt || '').localeCompare(String(b.entry.createdAt || '')));
}

// Match normalized Romanian characters while retaining original text and UTF-16 offsets.
export function journalMatchRanges(text, query) {
  const terms = termsFor(query);
  if (!terms.length) return [];
  text = String(text || '');
  const starts = [], ends = [];
  let normalized = '', offset = 0;
  for (const character of text) {
    const value = fold(character);
    normalized += value;
    for (let index = 0; index < value.length; index++) { starts.push(offset); ends.push(offset + character.length); }
    // Include a decomposed accent in the preceding highlighted character.
    if (!value && ends.length) ends[ends.length - 1] = offset + character.length;
    offset += character.length;
  }
  const ranges = [];
  for (const term of terms) {
    let index = normalized.indexOf(term);
    while (index >= 0) {
      ranges.push([starts[index], ends[index + term.length - 1]]);
      index = normalized.indexOf(term, index + Math.max(1, term.length));
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  return ranges.reduce((merged, range) => {
    const last = merged.at(-1);
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
    return merged;
  }, []);
}

export function journalSearchSnippet(text, query, length = 170) {
  text = String(text || '').replace(/\s+/g, ' ');
  const first = journalMatchRanges(text, query)[0]?.[0] || 0;
  let start = Math.max(0, first - 45), end = Math.min(text.length, start + length);
  // Never cut an emoji surrogate pair at a snippet boundary.
  if (start && /[\uDC00-\uDFFF]/.test(text[start])) start--;
  if (end < text.length && /[\uDC00-\uDFFF]/.test(text[end])) end++;
  return `${start ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}
