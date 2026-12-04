import test from 'node:test';
import assert from 'node:assert/strict';
import {searchJournal,journalMatchRanges,journalSearchSnippet} from '../shared/journalSearch.mjs';
const journal={
 '2026-10-12':{entries:{old:{id:'old',text:'Am învățat expresii și am citit cartea.',time:'09:15',createdAt:'2026-10-12T09:00:00Z'}}},
 '2026-12-01':{entries:{file:{id:'file',text:'',time:'',createdAt:'2026-12-01T10:00:00Z',attachments:[{id:'p',name:'Lecție-Engleză.pdf'}]},new:{id:'new',text:'Am citit două capitole.',time:'08:00',createdAt:'2026-12-01T08:00:00Z'}}}
};
test('search spans saved dates, text, hours and filenames with Romanian diacritics ignored',()=>{
 assert.deepEqual(searchJournal(journal,'INVATAT expresii').map(r=>r.entry.id),['old']);
 assert.deepEqual(searchJournal(journal,'lectie engleza').map(r=>r.entry.id),['file']);
 assert.deepEqual(searchJournal(journal,'decembrie').map(r=>r.entry.id),['new','file']);
 assert.deepEqual(searchJournal(journal,'2026-10-12 09:15').map(r=>r.entry.id),['old']);
 assert.deepEqual(searchJournal(journal,'citit').map(r=>r.entry.id),['new','old']);
});
test('blank, missing and literal-special-character searches have predictable results without mutating saved data',()=>{
 const before=structuredClone(journal);
 assert.deepEqual(searchJournal(journal,'  '),[]);assert.deepEqual(searchJournal(journal,'nu-exista'),[]);
 assert.deepEqual(searchJournal(journal,'[.*'),[]);assert.deepEqual(searchJournal({},'test'),[]);
 assert.deepEqual(journal,before);
});
test('highlight ranges retain original diacritics, decomposed accents, emoji and overlapping matches',()=>{
 const text='📚 Învățat şi ÎNVĂȚAT.';
 assert.deepEqual(journalMatchRanges(text,'invatat').map(([a,b])=>text.slice(a,b)),['Învățat','ÎNVĂȚAT']);
 assert.deepEqual(journalMatchRanges('abc abc','ab abc'),[[0,3],[4,7]]);
 const decomposed='i\u0302nva\u0306t\u0326at';
 assert.deepEqual(journalMatchRanges(decomposed,'invatat'),[[0,decomposed.length]]);
 assert.deepEqual(journalMatchRanges(text,''),[]);
});
test('long notes show the matched text in a bounded snippet without splitting emoji',()=>{
 const note='Început '.repeat(80)+'învățat 📚'+ ' final'.repeat(80);
 const snippet=journalSearchSnippet(note,'invatat');assert.ok(snippet.includes('învățat'));assert.ok(snippet.length<175);assert.ok(snippet.startsWith('…'));
 assert.ok(!/[\uD800-\uDBFF]$/.test(snippet.replace(/…$/,'')));
});
