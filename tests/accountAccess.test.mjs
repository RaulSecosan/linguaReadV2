import test from 'node:test';
import assert from 'node:assert/strict';
import {isOwnerAccount,authenticationMessage} from '../shared/accountAccess.mjs';
test('only the reserved owner UID grants access, independent of display name, email or provider',()=>{
 assert.equal(isOwnerAccount(null),false);assert.equal(isOwnerAccount({uid:'another',displayName:'Raul',email:'raulalin_2001@yahoo.com',emailVerified:true}),false);
 assert.equal(isOwnerAccount({uid:'raul',providerData:[{providerId:'password'}]}),true);
 assert.equal(isOwnerAccount({uid:'raul',providerData:[{providerId:'google.com'}]}),true);
 assert.equal(isOwnerAccount({uid:'Raul'}),false);assert.equal(isOwnerAccount({}),false);
});
test('authentication errors avoid exposing credentials and distinguish account linking',()=>{
 assert.equal(authenticationMessage({code:'auth/invalid-credential'}),'E-mailul sau parola nu este corecta.');
 assert.match(authenticationMessage({code:'auth/account-exists-with-different-credential'}),/leaga Google/);
 assert.match(authenticationMessage({code:'auth/credential-already-in-use'}),/nu au fost modificate/);
 assert.doesNotMatch(authenticationMessage({message:'secret-value'}),/secret-value/);
});

test('existing Raul data keeps its legacy workspace and registrations receive their own workspace',async()=>{
 const {workspaceForAccount}=await import('../shared/accountAccess.mjs');
 assert.equal(workspaceForAccount('raul'),'main');assert.equal(workspaceForAccount('new-account'),'new-account');
 assert.throws(()=>workspaceForAccount(null));assert.throws(()=>workspaceForAccount('main'));assert.throws(()=>workspaceForAccount('../main'));
});
