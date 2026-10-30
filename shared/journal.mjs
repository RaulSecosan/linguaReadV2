import { MAX_JOURNAL_FILES, validateJournalAttachment } from './journalAttachments.mjs';

export function validateJournalDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) !== date) {
    throw new Error("Ziua jurnalului nu este valida.");
  }
  return date;
}

export function journalEntry(input, previous = null, now = new Date().toISOString()) {
  const text = String(input.text || "").trim();
  const time = String(input.time || "");
  const values = input.attachments === undefined ? previous?.attachments || [] : input.attachments;
  if (!Array.isArray(values) || values.length > MAX_JOURNAL_FILES) throw new Error('Poti atasa cel mult 5 fisiere la o insemnare.');
  const attachments = values.map(validateJournalAttachment);
  if (new Set(attachments.map((item) => item.id)).size !== attachments.length) throw new Error('Atasamentele sunt duplicate.');
  if (!text && !attachments.length) throw new Error("Scrie ce ai realizat sau adauga un fisier.");
  if (text.length > 10000) throw new Error("Insemnarea poate avea cel mult 10.000 de caractere.");
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error("Ora nu este valida.");
  if (!/^[\w-]{1,100}$/.test(String(input.id || ""))) throw new Error("Insemnarea nu este valida.");
  return { id: input.id, text, time, ...(attachments.length ? { attachments } : {}), createdAt: previous?.createdAt || now, updatedAt: now };
}

export function journalEntries(day = {}) {
  return Object.values(day.entries || {}).sort((a, b) =>
    (a.time || "24:00").localeCompare(b.time || "24:00") || a.createdAt.localeCompare(b.createdAt));
}
