import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useSession } from './sessionContext.jsx';
import { authenticationMessage } from '../../shared/accountAccess.mjs';
export default function AccountControls() {
  const session = useSession();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  if (!session) return null;
  const name = session.user.displayName || session.user.email?.split('@')[0] || 'Cont';
  const linked = session.user.providerData?.some((item) => item.providerId === 'google.com');
  async function run(operation) {
    setBusy(true); setError('');
    try { await operation(); } catch (error) { setError(authenticationMessage(error)); }
    finally { setBusy(false); }
  }
  return <details className="account-menu"><summary className="account-avatar" aria-label={`Cont ${name}`} title={`Cont ${name}`}><span aria-hidden="true">{name[0].toLocaleUpperCase('ro-RO')}</span></summary>
    <div className="account-popover"><strong>{name}</strong><small>{session.user.email}</small>
      {linked ? <span className="account-linked">Google conectat</span> : <button className="secondary-button" disabled={busy} onClick={() => run(session.linkGoogle)}>Conecteaza Google</button>}
      <button className="secondary-button" disabled={busy} onClick={() => run(session.logout)}><LogOut size={16} />Deconectare</button>
      {error && <p className="quiz-error" role="alert">{error}</p>}
    </div>
  </details>;
}
