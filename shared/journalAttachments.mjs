import { splitContent, joinContent } from './bookContent.mjs';

export const MAX_JOURNAL_FILE_SIZE = 5 * 1024 * 1024;
export const MAX_JOURNAL_FILES = 5;
export const isPreviewImage = (type) => /^image\/(png|jpeg|gif|webp|avif)$/.test(type);
export function validateJournalAttachment(value) {
  if (!/^[\w-]{1,100}$/.test(String(value?.id || '')) || !String(value?.name || '').trim() || String(value.name).length > 255
    || !Number.isInteger(value.size) || value.size < 1 || value.size > MAX_JOURNAL_FILE_SIZE
    || !Number.isInteger(value.chunks) || value.chunks !== Math.ceil(Math.ceil(value.size / 3) * 4 / 180000)) {
    throw new Error('Atasamentul nu este valid sau depaseste 5 MB.');
  }
  return { id: value.id, name: value.name, size: value.size, chunks: value.chunks,
    type: /^[\w.+-]+\/[\w.+-]+$/.test(value.type || '') ? value.type : 'application/octet-stream' };
}
export function validateJournalFile(file) {
  if (!file?.size || file.size > MAX_JOURNAL_FILE_SIZE) throw new Error('Alege un fisier nevid, de cel mult 5 MB.');
}
export async function encodeJournalFile(file, id) {
  validateJournalFile(file);
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 32768) binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
  const chunks = splitContent(btoa(binary));
  const attachment = validateJournalAttachment({ id, name: file.name, type: file.type, size: bytes.length, chunks: chunks.length });
  return { attachment, chunks };
}
export function decodeJournalFile(attachment, chunks) {
  validateJournalAttachment(attachment);
  if (chunks.length !== attachment.chunks) throw new Error('Fisierul este incomplet. Incearca din nou.');
  const bytes = Uint8Array.from(atob(joinContent(chunks)), (character) => character.charCodeAt(0));
  if (bytes.length !== attachment.size) throw new Error('Fisierul este incomplet. Incearca din nou.');
  return bytes;
}
