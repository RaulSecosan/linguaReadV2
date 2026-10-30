import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeJournalFile, decodeJournalFile, MAX_JOURNAL_FILE_SIZE, validateJournalAttachment, isPreviewImage } from '../shared/journalAttachments.mjs';
import { journalEntry } from '../shared/journal.mjs';
test('binary attachments round-trip across chunks with original names and exact bytes', async () => {
 const original=Uint8Array.from({length:300001},(_,i)=>i%256);
 const {attachment,chunks}=await encodeJournalFile(new File([original],'lecție 📚.pdf',{type:'application/pdf'}),'file-1');
 assert.equal(chunks.length,3);assert.equal(attachment.name,'lecție 📚.pdf');
 const rows=chunks.map((chunk,index)=>({chunk,index,total:chunks.length})).reverse();
 assert.deepEqual(decodeJournalFile(attachment,rows),original);
 assert.throws(()=>decodeJournalFile(attachment,rows.slice(1)),/incomplet/);
 assert.throws(()=>decodeJournalFile(attachment,[rows[0],rows[0],rows[2]]));
});
test('file-only notes are valid and old edits preserve existing attachments',async()=>{
 const {attachment}=await encodeJournalFile(new File(['Hello'],'notes.txt',{type:'text/plain'}),'file-2');
 const first=journalEntry({id:'note-1',text:'',attachments:[attachment]});
 assert.equal(first.attachments[0].name,'notes.txt');
 const edited=journalEntry({id:'note-1',text:'Added a note'},first);
 assert.deepEqual(edited.attachments,[attachment]);assert.equal(edited.createdAt,first.createdAt);
 const removed=journalEntry({id:'note-1',text:'Keep text',attachments:[]},first);
 assert.equal(removed.attachments,undefined);assert.equal(first.attachments.length,1);
 assert.throws(()=>journalEntry({id:'note-1',attachments:[attachment,attachment]}),/duplicate/);
 assert.throws(()=>journalEntry({id:'note-1',attachments:Array(6).fill(attachment)}),/cel mult 5/);
});
test('oversized, empty and malformed attachments are rejected; active document types cannot become image previews',async()=>{
 await assert.rejects(encodeJournalFile({size:MAX_JOURNAL_FILE_SIZE+1},'bad'),/5 MB/);
 await assert.rejects(encodeJournalFile({size:0},'bad'),/nevid/);
 assert.throws(()=>validateJournalAttachment({id:'../main',name:'bad',size:1,chunks:1}));
 assert.equal(isPreviewImage('image/png'),true);assert.equal(isPreviewImage('image/svg+xml'),false);assert.equal(isPreviewImage('text/html'),false);
});
