// This UID is reserved by the project administrator for Raul's existing library.
// Names and email addresses alone never grant access to the saved data.
export const OWNER_UID = 'raul';
export const isOwnerAccount = (user) => Boolean(user && user.uid === OWNER_UID);
export function workspaceForAccount(uid) {
  if (!uid) throw new Error('Conecteaza-te pentru a accesa datele.');
  // The legacy workspace belongs exclusively to Raul, regardless of account names.
  if (uid === OWNER_UID) return 'main';
  if (typeof uid !== 'string' || uid === 'main' || !/^[A-Za-z0-9_-]{1,128}$/.test(uid)) throw new Error('Contul nu poate accesa acest spatiu.');
  return uid;
}

export function authenticationMessage(error) {
  return ({
    'auth/invalid-credential': 'E-mailul sau parola nu este corecta.',
    'auth/wrong-password': 'E-mailul sau parola nu este corecta.',
    'auth/user-not-found': 'E-mailul sau parola nu este corecta.',
    'auth/invalid-email': 'Verifica adresa de e-mail.',
    'auth/email-already-in-use': 'Adresa este deja inregistrata. Conecteaza-te sau reseteaza parola.',
    'auth/weak-password': 'Alege o parola de cel putin 8 caractere.',
    'auth/too-many-requests': 'Prea multe incercari. Asteapta putin si incearca din nou.',
    'auth/network-request-failed': 'Conexiunea a fost intrerupta. Incearca din nou.',
    'auth/popup-blocked': 'Permite fereastra Google in browser, apoi incearca din nou.',
    'auth/popup-closed-by-user': 'Conectarea cu Google a fost inchisa. Poti incerca din nou.',
    'auth/cancelled-popup-request': 'Asteapta finalizarea ferestrei Google.',
    'auth/account-exists-with-different-credential': 'Conecteaza-te intai cu e-mail si parola, apoi leaga Google din meniul contului.',
    'auth/admin-restricted-operation': 'Conecteaza-te cu e-mail si parola, apoi leaga acest cont Google din meniul contului.',
    'auth/credential-already-in-use': 'Acest cont Google este deja asociat altui cont. Datele salvate nu au fost modificate.',
    'auth/provider-already-linked': 'Contul Google este deja conectat.',
    'auth/requires-recent-login': 'Conecteaza-te din nou inainte de a lega contul Google.',
    'auth/user-disabled': 'Acest cont este dezactivat.',
    'auth/operation-not-allowed': 'Metoda de conectare nu este inca activata in Firebase.',
    'auth/configuration-not-found': 'Autentificarea nu este inca activata in Firebase.',
    'auth/unauthorized-domain': 'Acest domeniu nu este autorizat pentru conectare.',
  })[error?.code] || 'Conectarea nu a reusit. Incearca din nou.';
}
