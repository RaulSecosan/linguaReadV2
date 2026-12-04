import test from 'node:test';import assert from 'node:assert/strict';
import {retryRead} from '../shared/readRetry.mjs';
import {readCache} from '../client/src/readingCache.js';
test('a transient first read is retried automatically without refreshing the page',async()=>{
 let calls=0;const value=await retryRead(()=>{if(++calls===1)throw Object.assign(new Error('offline'),{code:'unavailable'});return 'book';},{timeout:50,delay:0});assert.equal(value,'book');assert.equal(calls,2);
});
test('a stalled request cannot hang forever and a later attempt can succeed',async()=>{
 let calls=0;const result=await retryRead(()=>++calls===1?new Promise(()=>{}):'loaded',{timeout:10,delay:0});assert.equal(result,'loaded');
 await assert.rejects(retryRead(()=>new Promise(()=>{}),{timeout:10,attempts:2,delay:0}),e=>e.code==='read-timeout');
});
test('permission errors are never hidden by a retry',async()=>{
 let calls=0;await assert.rejects(retryRead(()=>{calls++;throw Object.assign(new Error('denied'),{code:'permission-denied'});},{timeout:10,delay:0}));assert.equal(calls,1);
});
test('a stalled mobile IndexedDB read falls back instead of blocking the reader',async()=>{
 globalThis.indexedDB={open(){const req={result:{transaction(){return {objectStore(){return {get(){return {}}}}}}}};queueMicrotask(()=>req.onsuccess());return req;}};
 const start=Date.now();assert.equal(await readCache('stalled'),null);assert.ok(Date.now()-start<1500);delete globalThis.indexedDB;
});
